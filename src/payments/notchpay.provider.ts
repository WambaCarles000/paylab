import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InitiatePaymentInput,
  InitiatePaymentResult,
  PaymentProvider,
  PaymentProviderStatus,
} from './payment-provider.js';

const API_URL = 'https://api.notchpay.co';

@Injectable()
export class NotchPayProvider implements PaymentProvider {
  constructor(private readonly configService: ConfigService) {}

  async initierPaiement(
    input: InitiatePaymentInput,
  ): Promise<InitiatePaymentResult> {
    if (input.devise !== 'XAF' || !/^237\d{9}$/.test(input.telephone)) {
      throw new BadRequestException(
        'Attention : Notch Pay attend un montant en XAF et un numéro camerounais international sans +.',
      );
    }

    const response = await fetch(`${API_URL}/payments`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        amount: input.montant,
        currency: input.devise,
        description: `Paiement PayLab ${input.reference}`,
        reference: input.reference,
        customer: {
          email: input.emailClient,
          name: input.nomClient,
          phone: input.telephone,
        },
        callback: this.getCredential('NOTCHPAY_CALLBACK_URL'),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const result: unknown = await response.json().catch(() => undefined);
    const record = this.asRecord(result);
    const data = this.asRecord(record?.data);
    const transaction =
      this.asRecord(record?.transaction) ??
      this.asRecord(data?.transaction) ??
      data ??
      record;
      const paymentUrl =
      transaction?.authorization_url ??
      transaction?.checkout_url ??
      transaction?.payment_url ??
      record?.authorization_url ??
      record?.checkout_url ??
      record?.payment_url;
    const reference = transaction?.reference ?? record?.reference;

    if (!response.ok) {
      throw new BadGatewayException(
        `Notch Pay a refusé la demande (HTTP ${response.status}) : ${this.responseMessage(record)}`,
      );
    }

    if (typeof paymentUrl !== 'string' || typeof reference !== 'string') {
      const fields = record ? Object.keys(record).join(', ') : 'réponse non JSON';
      throw new BadGatewayException(
        `Réponse Notch Pay incomplète (HTTP ${response.status}, champs reçus : ${fields}).`,
      );
    }

    return { paiementId: reference, urlPaiement: paymentUrl };
  }

  async verifierStatut(reference: string): Promise<PaymentProviderStatus> {
    const response = await fetch(
      `${API_URL}/payments/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: this.headers(),
        signal: AbortSignal.timeout(10_000),
      },
    );
    const result: unknown = await response.json().catch(() => undefined);
    const record = this.asRecord(result);
    const data = this.asRecord(record?.data);
    const transaction =
      this.asRecord(record?.transaction) ??
      this.asRecord(data?.transaction) ??
      data ??
      record;

    if (!response.ok) {
      throw new BadGatewayException(
        `Notch Pay a refusé la vérification (HTTP ${response.status}) : ${this.responseMessage(record)}`,
      );
    }

    if (transaction?.status === undefined) {
      throw new BadGatewayException(
        'Impossible de vérifier le statut du paiement auprès de Notch Pay.',
      );
    }

    return this.mapStatus(transaction.status);
  }

  private headers(): Record<string, string> {
    return {
      Authorization: this.getCredential('NOTCHPAY_PUBLIC_KEY'),
      'X-Grant': this.getCredential('NOTCHPAY_PRIVATE_KEY'),
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
  }

  private getCredential(name: string): string {
    const value = this.configService.get<string>(name);
    if (!value) throw new BadGatewayException(`Variable ${name} non configurée.`);
    return value;
  }

  private responseMessage(record: Record<string, unknown> | undefined): string {
    const error = this.asRecord(record?.error);
    const message = record?.message ?? error?.message ?? record?.error;
    return typeof message === 'string' && message.length > 0
      ? message.slice(0, 240)
      : 'aucun détail fourni';
  }

  private mapStatus(value: unknown): PaymentProviderStatus {
    switch (String(value).toLowerCase()) {
      case 'complete':
      case 'completed':
      case 'success':
      case 'successful':
        return 'SUCCESS';
      case 'failed':
      case 'rejected':
      case 'error':
        return 'FAILED';
      case 'expired':
        return 'EXPIRED';
      case 'cancelled':
      case 'canceled':
        return 'CANCELLED';
      default:
        return 'PENDING';
    }
  }

  private asRecord(value: unknown): Record<string, unknown> | undefined {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return undefined;
    }
    return value as Record<string, unknown>;
  }
}