import { Payment, PaymentProvider, PaymentStatus } from './entities/payment.entity.js';
import { PaymentsService } from './payments.service.js';
import { NotchPayProvider } from './notchpay.provider.js';
import type { Repository } from 'typeorm';

describe('PaymentsService', () => {
  it('verifies the provider status once and ignores repeat checks after success', async () => {
    const payment = {
      id: 'payment-1',
      reference: 'PAY-1',
      provider: PaymentProvider.NOTCHPAY,
      providerTransactionId: 'notchpay-ref-1',
      status: PaymentStatus.PENDING,
    } as Payment;
    const updatePayment = vi.fn().mockResolvedValue({ affected: 1 });
    const paymentRepository = {
      findOne: vi.fn().mockResolvedValue(payment),
      findOneBy: vi.fn().mockResolvedValue(payment),
      update: updatePayment,
    } as unknown as Repository<Payment>;
    const verifyPaymentStatus = vi.fn().mockResolvedValue('SUCCESS');
    const notchPayProvider = {
      verifierStatut: verifyPaymentStatus,
    } as unknown as NotchPayProvider;
    const service = new PaymentsService(paymentRepository, notchPayProvider);

    const firstResult = await service.verifier('notchpay-ref-1');
    const duplicateResult = await service.verifier('notchpay-ref-1');

    expect(firstResult.status).toBe(PaymentStatus.SUCCESS);
    expect(duplicateResult.status).toBe(PaymentStatus.SUCCESS);
    expect(verifyPaymentStatus).toHaveBeenCalledOnce();
    expect(verifyPaymentStatus).toHaveBeenCalledWith('notchpay-ref-1');
    expect(updatePayment).toHaveBeenCalledTimes(1);
  });
});
