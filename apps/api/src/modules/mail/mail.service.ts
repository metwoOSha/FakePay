import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { type MailConfig, mailConfig } from '../../config/index.js';

export type Mail = { to: string; subject: string; text: string };

const RESEND_URL = 'https://api.resend.com/emails';

/**
 * Sends emails through Resend's HTTP API (RESEND_API_KEY) or over SMTP (SMTP_URL, e.g. Mailpit locally).
 * With neither (tests) it only logs them.
 */
@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private readonly transporter: Transporter | null;

    constructor(@Inject(mailConfig.KEY) private readonly config: MailConfig) {
        this.transporter = config.smtpUrl ? createTransport(config.smtpUrl) : null;
    }

    async send(mail: Mail): Promise<void> {
        if (this.config.resendApiKey) {
            await this.sendWithResend(this.config.resendApiKey, mail);
            return;
        }

        if (!this.transporter) {
            this.logger.log(`Email to ${mail.to} not sent (no RESEND_API_KEY or SMTP_URL): ${mail.subject}\n${mail.text}`);
            return;
        }

        await this.transporter.sendMail({ from: this.config.from, ...mail });
    }

    private async sendWithResend(apiKey: string, mail: Mail) {
        const res = await fetch(RESEND_URL, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: this.config.from, to: [mail.to], subject: mail.subject, text: mail.text }),
            signal: AbortSignal.timeout(10_000),
        });

        if (!res.ok) {
            // Resend explains what's wrong (unverified sender, bad key) in the body
            const reason = await res.text().catch(() => '');
            throw new Error(`Resend answered ${res.status}: ${reason.slice(0, 300)}`);
        }
    }
}
