import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { In, Repository } from 'typeorm';

import { Payment, PaymentProvider, PaymentStatus } from './entities/payment.entity.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { NotchPayProvider } from './notchpay.provider.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly notchPayProvider: NotchPayProvider,
  ) {}

  async create(dto: CreatePaymentDto) {
    const payment = this.paymentRepository.create({
      reference: `PAY-${randomUUID()}`,
      amount: dto.amount.toFixed(2),
      currency: dto.currency,
      customerEmail: dto.customerEmail,
      status: PaymentStatus.PENDING,
      provider: PaymentProvider.NOTCHPAY,
      customerPhone: dto.phone,
    });

    const savedPayment = await this.paymentRepository.save(payment);
    const initiation = await this.notchPayProvider.initierPaiement({
      montant: dto.amount,
      devise: dto.currency,
      telephone: dto.phone,
      nomClient: dto.customerName,
      emailClient: dto.customerEmail,
      reference: savedPayment.reference,
    });

    savedPayment.providerTransactionId = initiation.paiementId;
    if (initiation.urlPaiement) savedPayment.checkoutUrl = initiation.urlPaiement;
    await this.paymentRepository.save(savedPayment);

    return {
      id: savedPayment.id,
      reference: savedPayment.reference,
      amount: savedPayment.amount,
      currency: savedPayment.currency,
      status: savedPayment.status,
      customerEmail: savedPayment.customerEmail,
      checkoutUrl: savedPayment.checkoutUrl,
      createdAt: savedPayment.createdAt,
    };
  }

  async verifier(reference: string) {
    const payment = await this.paymentRepository.findOne({
      where: [
        { reference, provider: PaymentProvider.NOTCHPAY },
        { providerTransactionId: reference, provider: PaymentProvider.NOTCHPAY },
      ],
    });
    if (!payment) throw new NotFoundException('Paiement introuvable.');

    if (
      payment.status !== PaymentStatus.PENDING &&
      payment.status !== PaymentStatus.PROCESSING
    ) {
      return { id: payment.id, reference: payment.reference, status: payment.status };
    }

    const verifiedStatus = await this.notchPayProvider.verifierStatut(
      payment.providerTransactionId ?? reference,
    );
    if (verifiedStatus === 'PENDING') {
      return { id: payment.id, reference: payment.reference, status: payment.status };
    }

    const nextStatus = verifiedStatus as PaymentStatus;
    const update = await this.paymentRepository.update(
      {
        id: payment.id,
        status: In([PaymentStatus.PENDING, PaymentStatus.PROCESSING]),
      },
      { status: nextStatus },
    );

    if (update.affected) {
      this.logger.log(
        `Payment ${payment.reference} status changed from ${payment.status} to ${nextStatus}`,
      );
      payment.status = nextStatus;
    } else {
      const currentPayment = await this.paymentRepository.findOneBy({ id: payment.id });
      if (currentPayment) payment.status = currentPayment.status;
    }

    return { id: payment.id, reference: payment.reference, status: payment.status };
  }
}