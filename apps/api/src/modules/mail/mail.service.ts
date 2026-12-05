import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { type MailConfig, mailConfig } from '../../config/index.js';

export type Mail = { to: string; subject: string; text: string };

/** Sends emails over SMTP. Without SMTP_URL (local runs, tests) it only logs them. */
@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private readonly transporter: Transporter | null;

    constructor(@Inject(mailConfig.KEY) private readonly config: MailConfig) {
        this.transporter = config.smtpUrl ? createTransport(config.smtpUrl) : null;
    }

    async send(mail: Mail): Promise<void> {
        if (!this.transporter) {
            this.logger.log(`Email to ${mail.to} not sent (no SMTP_URL): ${mail.subject}\n${mail.text}`);
            return;
        }

        await this.transporter.sendMail({ from: this.config.from, ...mail });
    }
}
