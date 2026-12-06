import { ConfigType, registerAs } from '@nestjs/config';

export const mailConfig = registerAs('mail', () => ({
    /** smtp://localhost:1025 for Mailpit, smtps://resend:<key>@smtp.resend.com:465 for Resend. Empty: emails go to the log. */
    smtpUrl: process.env.SMTP_URL || null,
    from: process.env.MAIL_FROM || 'FakePay <no-reply@fakepay.local>',
}));

export type MailConfig = ConfigType<typeof mailConfig>;
