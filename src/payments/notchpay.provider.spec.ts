import { ConfigService } from '@nestjs/config';
import { NotchPayProvider } from './notchpay.provider.js';

describe('NotchPayProvider', () => {
  it('sends the public key in Authorization and the private key in X-Grant', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        transaction: { reference: 'trx_1', status: 'pending' },
        authorization_url: 'https://pay.notchpay.co/trx_1',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const config = {
      get: (name: string) =>
        ({
          NOTCHPAY_PUBLIC_KEY: 'pk_test_public',
          NOTCHPAY_PRIVATE_KEY: 'sk_test_private',
          NOTCHPAY_CALLBACK_URL: 'http://localhost:3001/callback',
        })[name],
    } as unknown as ConfigService;

    await new NotchPayProvider(config).initierPaiement({
      montant: 1000,
      devise: 'XAF',
      reference: 'PAY-1',
      emailClient: 'client@example.com',
      nomClient: 'Client PayLab',
      telephone: '237600000000',
    });

    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(request.headers).toMatchObject({
      Authorization: 'pk_test_public',
      'X-Grant': 'sk_test_private',
    });
    vi.unstubAllGlobals();
  });
});
