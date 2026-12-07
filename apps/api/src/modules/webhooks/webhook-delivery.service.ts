import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { type AppConfig, appConfig, NodeEnv } from '../../config/index.js';
import { IntervalRunner } from '../../common/utils/interval-runner.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MAX_ATTEMPTS, nextAttemptAt } from './backoff.js';
import { SIGNATURE_HEADER, signatureHeader } from './signature.js';
import { privateWebhookTarget } from './webhook-target.js';

const POLL_EVERY_MS = 2000;
const BATCH_SIZE = 20;
const REQUEST_TIMEOUT_MS = 10_000;

/** A claimed event is not taken by anyone else for this long, in case this process dies mid-send */
const LEASE_SECONDS = 60;

/**
 * Sends saved events to the project's webhook URL. Retries with growing pauses
 * until the project answers 2xx, then gives up after the last retry.
 */
@Injectable()
export class WebhookDeliveryService implements OnApplicationBootstrap, OnApplicationShutdown {
    private readonly logger = new Logger(WebhookDeliveryService.name);
    private readonly runner = new IntervalRunner('Webhook delivery', POLL_EVERY_MS, () => this.deliverDue());

    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    onApplicationBootstrap() {
        // Tests call deliverDue() themselves, at the moment they choose
        if (this.config.nodeEnv !== NodeEnv.Test) this.runner.start();
    }

    onApplicationShutdown() {
        this.runner.stop();
    }

    /** Send every event that is due now. Returns how many were tried. */
    async deliverDue(): Promise<number> {
        // Claim due events by pushing their next try into the future. SKIP LOCKED lets
        // several FakePay instances run this loop without sending one event twice.
        // Times are stored in UTC (Prisma's default), so "now" is taken in UTC too.
        const claimed = await this.prismaService.$queryRaw<{ id: string; created_at: Date }[]>`
            UPDATE webhook_events
            SET next_attempt_at = (now() AT TIME ZONE 'UTC') + make_interval(secs => ${LEASE_SECONDS})
            WHERE id IN (
                SELECT id FROM webhook_events
                WHERE status = 'PENDING' AND next_attempt_at <= (now() AT TIME ZONE 'UTC')
                ORDER BY next_attempt_at
                LIMIT ${BATCH_SIZE}
                FOR UPDATE SKIP LOCKED
            )
            RETURNING id, created_at`;

        // Oldest first, so a project usually gets events in the order they happened
        claimed.sort((a, b) => a.created_at.getTime() - b.created_at.getTime());

        for (const { id } of claimed) {
            await this.deliver(id);
        }

        return claimed.length;
    }

    private async deliver(eventId: string): Promise<void> {
        const event = await this.prismaService.webhookEvent.findUniqueOrThrow({ where: { id: eventId }, include: { project: true } });

        if (!event.project.webhookUrl) {
            await this.prismaService.webhookEvent.update({
                where: { id: eventId },
                data: { status: 'FAILED', lastError: 'The project has no webhook URL' },
            });
            return;
        }

        const blocked = this.config.allowPrivateWebhooks ? null : await privateWebhookTarget(event.project.webhookUrl);
        if (blocked) {
            // Trying again won't change where the address points
            await this.prismaService.webhookEvent.update({
                where: { id: eventId },
                data: { status: 'FAILED', attempts: event.attempts + 1, lastStatusCode: null, lastError: blocked },
            });
            return;
        }

        const body = JSON.stringify(event.payload);
        const attempts = event.attempts + 1;
        let statusCode: number | null = null;
        let error: string | null = null;

        try {
            const response = await fetch(event.project.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'FakePay-Webhooks/1.0',
                    'FakePay-Event-Id': event.id,
                    [SIGNATURE_HEADER]: signatureHeader(event.project.webhookSecret, body),
                },
                body,
                redirect: 'manual',
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });
            statusCode = response.status;
            if (!response.ok) error = `The server answered ${response.status}`;
        } catch (cause) {
            error = cause instanceof Error ? cause.message : String(cause);
        }

        if (!error) {
            await this.prismaService.webhookEvent.update({
                where: { id: eventId },
                data: { status: 'DELIVERED', attempts, lastStatusCode: statusCode, lastError: null, deliveredAt: new Date() },
            });
            return;
        }

        const retryAt = nextAttemptAt(attempts);
        this.logger.warn(`${event.type} ${event.id}: try ${attempts}/${MAX_ATTEMPTS} failed (${error})`);

        await this.prismaService.webhookEvent.update({
            where: { id: eventId },
            data: {
                attempts,
                lastStatusCode: statusCode,
                lastError: error.slice(0, 500),
                ...(retryAt ? { nextAttemptAt: retryAt } : { status: 'FAILED' }),
            },
        });
    }
}
