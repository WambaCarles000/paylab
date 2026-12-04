export type PaymentProviderStatus =
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface InitiatePaymentInput {
  montant: number;
  devise: 'XAF';
  telephone: string;
  nomClient: string;
  emailClient: string;
  reference: string;
}

export interface InitiatePaymentResult {
  paiementId: string;
  urlPaiement?: string;
}

export interface PaymentProvider {
  initierPaiement(input: InitiatePaymentInput): Promise<InitiatePaymentResult>;
  verifierStatut(paiementId: string): Promise<PaymentProviderStatus>;
}