import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { type MailConfig, mailConfig } from '../../config/index.js';

export type Mail = { to: string; subject: string; text: string };

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

/** "FakePay <no-reply@fakepay.dev>" → { name: 'FakePay', email: 'no-reply@fakepay.dev' }, as Brevo wants the sender */
export function parseAddress(address: string): { name?: string; email: string } {
    const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(address);
    if (!match) return { email: address.trim() };

    const name = match[1].replace(/^"|"$/g, '');
    return name ? { name, email: match[2] } : { email: match[2] };
}

/**
 * Sends emails through Brevo's HTTP API (BREVO_API_KEY) or over SMTP (SMTP_URL, e.g. Mailpit locally).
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
        if (this.config.brevoApiKey) {
            await this.sendWithBrevo(this.config.brevoApiKey, mail);
            return;
        }

        if (!this.transporter) {
            this.logger.log(`Email to ${mail.to} not sent (no BREVO_API_KEY or SMTP_URL): ${mail.subject}\n${mail.text}`);
            return;
        }

        await this.transporter.sendMail({ from: this.config.from, ...mail });
    }

    private async sendWithBrevo(apiKey: string, mail: Mail) {
        const res = await fetch(BREVO_URL, {
            method: 'POST',
            headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                sender: parseAddress(this.config.from),
                to: [{ email: mail.to }],
                subject: mail.subject,
                textContent: mail.text,
            }),
            signal: AbortSignal.timeout(10_000),
        });

        if (!res.ok) {
            // Brevo explains what's wrong (unverified sender, bad key) in the body
            const reason = await res.text().catch(() => '');
            throw new Error(`Brevo answered ${res.status}: ${reason.slice(0, 300)}`);
        }
    }
}
