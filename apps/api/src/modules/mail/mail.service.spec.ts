import { MailService, parseAddress } from './mail.service.js';

const mail = { to: 'buyer@example.com', subject: 'Reset your FakePay password', text: 'Hello' };
const from = 'FakePay <fakepay.service@gmail.com>';

describe('MailService', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends through the Brevo API when BREVO_API_KEY is set', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response('{"messageId":"1"}', { status: 201 }));
        vi.stubGlobal('fetch', fetchMock);

        await new MailService({ brevoApiKey: 'xkeysib-test', smtpUrl: 'smtp://localhost:1025', from }).send(mail);

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.brevo.com/v3/smtp/email');
        expect((init.headers as Record<string, string>)['api-key']).toBe('xkeysib-test');
        expect(JSON.parse(init.body as string)).toEqual({
            sender: { name: 'FakePay', email: 'fakepay.service@gmail.com' },
            to: [{ email: mail.to }],
            subject: mail.subject,
            textContent: mail.text,
        });
    });

    it('fails with what Brevo said when it refuses', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('sender is not valid', { status: 400 })));

        await expect(new MailService({ brevoApiKey: 'xkeysib-test', smtpUrl: null, from }).send(mail)).rejects.toThrow(
            'Brevo answered 400: sender is not valid'
        );
    });

    it('only logs when nothing is set up', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        await new MailService({ brevoApiKey: null, smtpUrl: null, from }).send(mail);

        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe('parseAddress', () => {
    it('splits a name and an email', () => {
        expect(parseAddress('FakePay <no-reply@fakepay.dev>')).toEqual({ name: 'FakePay', email: 'no-reply@fakepay.dev' });
    });

    it('takes a bare email as it is', () => {
        expect(parseAddress('no-reply@fakepay.dev')).toEqual({ email: 'no-reply@fakepay.dev' });
    });

    it('drops quotes around the name', () => {
        expect(parseAddress('"FakePay" <no-reply@fakepay.dev>')).toEqual({ name: 'FakePay', email: 'no-reply@fakepay.dev' });
    });
});
