import { Inject, Injectable, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { type AppConfig, appConfig, NodeEnv } from '../../config/index.js';
import { IntervalRunner } from '../../common/utils/interval-runner.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordEvent } from '../webhooks/events.js';

const CHECK_EVERY_MS = 15_000;
const BATCH_SIZE = 100;

/** Unpaid payments past their expiresAt become expired, and the merchant gets payment.expired */
@Injectable()
export class PaymentExpiryService implements OnApplicationBootstrap, OnApplicationShutdown {
    private readonly runner = new IntervalRunner('Payment expiry', CHECK_EVERY_MS, () => this.expireDue());

    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    onApplicationBootstrap() {
        if (this.config.nodeEnv !== NodeEnv.Test) this.runner.start();
    }

    onApplicationShutdown() {
        this.runner.stop();
    }

    /** Expire every pending payment that ran out of time. Returns how many. */
    async expireDue(): Promise<number> {
        return this.prismaService.$transaction(async (tx) => {
            // Times are stored in UTC (Prisma's default), so "now" is taken in UTC too
            const expired = await tx.$queryRaw<{ id: string }[]>`
                UPDATE payments SET status = 'EXPIRED', updated_at = (now() AT TIME ZONE 'UTC')
                WHERE id IN (
                    SELECT id FROM payments
                    WHERE status = 'PENDING' AND expires_at <= (now() AT TIME ZONE 'UTC')
                    LIMIT ${BATCH_SIZE}
                    FOR UPDATE SKIP LOCKED
                )
                RETURNING id`;

            for (const { id } of expired) {
                const payment = await tx.payment.findUniqueOrThrow({ where: { id } });
                await recordEvent(tx, 'payment.expired', payment, this.config.publicUrl);
            }

            return expired.length;
        });
    }
}
