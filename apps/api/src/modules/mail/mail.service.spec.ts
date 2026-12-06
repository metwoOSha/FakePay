import { MailService } from './mail.service.js';

const mail = { to: 'buyer@example.com', subject: 'Reset your FakePay password', text: 'Hello' };
const from = 'FakePay <onboarding@resend.dev>';

describe('MailService', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends through the Resend API when RESEND_API_KEY is set', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response('{"id":"1"}', { status: 200 }));
        vi.stubGlobal('fetch', fetchMock);

        await new MailService({ resendApiKey: 're_test', smtpUrl: 'smtp://localhost:1025', from }).send(mail);

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.resend.com/emails');
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_test');
        expect(JSON.parse(init.body as string)).toEqual({ from, to: [mail.to], subject: mail.subject, text: mail.text });
    });

    it('fails with what Resend said when it refuses', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('domain is not verified', { status: 403 })));

        await expect(new MailService({ resendApiKey: 're_test', smtpUrl: null, from }).send(mail)).rejects.toThrow(
            'Resend answered 403: domain is not verified'
        );
    });

    it('only logs when nothing is set up', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        await new MailService({ resendApiKey: null, smtpUrl: null, from }).send(mail);

        expect(fetchMock).not.toHaveBeenCalled();
    });
});
