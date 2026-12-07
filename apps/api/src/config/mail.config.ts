import { ConfigType, registerAs } from '@nestjs/config';

export const mailConfig = registerAs('mail', () => ({
    /** Brevo's HTTP API. Wins over SMTP_URL: hosts like free Render block SMTP ports, HTTPS always works. */
    brevoApiKey: process.env.BREVO_API_KEY || null,
    /** smtp://localhost:1025 for Mailpit. Without this and BREVO_API_KEY, emails go to the log. */
    smtpUrl: process.env.SMTP_URL || null,
    from: process.env.MAIL_FROM || 'FakePay <no-reply@fakepay.local>',
}));

export type MailConfig = ConfigType<typeof mailConfig>;
