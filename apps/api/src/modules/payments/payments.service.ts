import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Project, Payment, PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { newId } from '../../common/utils/ids.js';
import { pageWindow, toPage } from '../../common/utils/pagination.js';
import { isUniqueViolation } from '../../common/utils/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordEvent } from '../webhooks/events.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';
import { type ListPaymentsQueryDto, PAYMENT_STATUSES } from './dto/list-payments-query.dto.js';
import { toPaymentJson } from './payment.presenter.js';

const DEFAULT_TTL_MS = 30 * 60_000;
const MAX_TTL_MS = 24 * 60 * 60_000;
const MAX_METADATA_KEYS = 20;

@Injectable()
export class PaymentsService {
    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    /**
     * Create a payment. With an Idempotency-Key, sending the same request again returns
     * the same payment instead of a second one (a retry after a timeout is safe).
     */
    async create(project: Project, dto: CreatePaymentDto, idempotencyKey?: string) {
        if (idempotencyKey) {
            const existing = await this.findByIdempotencyKey(project, idempotencyKey);
            if (existing) return this.replay(existing, dto);
        }

        const now = Date.now();
        const expiresAt = dto.expiresAt ?? new Date(now + DEFAULT_TTL_MS);

        if (expiresAt.getTime() <= now || expiresAt.getTime() > now + MAX_TTL_MS) {
            throw new BadRequestException('expiresAt must be in the future and at most 24 hours ahead');
        }

        const metadata = dto.metadata ?? {};
        if (Object.keys(metadata).length > MAX_METADATA_KEYS || Object.values(metadata).some((value) => typeof value !== 'string')) {
            throw new BadRequestException(`metadata takes at most ${MAX_METADATA_KEYS} keys with string values`);
        }

        try {
            const payment = await this.prismaService.payment.create({
                data: {
                    id: newId('pay'),
                    projectId: project.id,
                    amount: dto.amount,
                    currency: dto.currency,
                    orderReference: dto.orderReference,
                    description: dto.description,
                    successUrl: dto.successUrl,
                    cancelUrl: dto.cancelUrl,
                    metadata,
                    idempotencyKey,
                    expiresAt,
                },
            });
            return this.present(payment);
        } catch (error) {
            // Two requests with the same key at once: the second one returns the first one's payment
            if (idempotencyKey && isUniqueViolation(error)) {
                const existing = await this.findByIdempotencyKey(project, idempotencyKey);
                if (existing) return this.replay(existing, dto);
            }
            throw error;
        }
    }

    /** How many payments each status has, and all of them: one query for the dashboard's filter buttons */
    async counts(project: Project, orderReference?: string) {
        const groups = await this.prismaService.payment.groupBy({
            by: ['status'],
            where: { projectId: project.id, orderReference },
            _count: { _all: true },
        });

        const counts = Object.fromEntries(PAYMENT_STATUSES.map((status) => [status, 0])) as Record<
            (typeof PAYMENT_STATUSES)[number],
            number
        >;
        for (const group of groups) {
            counts[group.status.toLowerCase() as keyof typeof counts] = group._count._all;
        }

        return { all: groups.reduce((sum, group) => sum + group._count._all, 0), ...counts };
    }

    async list(project: Project, query: ListPaymentsQueryDto) {
        const where: Prisma.PaymentWhereInput = {
            projectId: project.id,
            status: query.status?.toUpperCase() as PaymentStatus | undefined,
            orderReference: query.orderReference,
        };

        const [payments, total] = await Promise.all([
            this.prismaService.payment.findMany({ where, orderBy: { createdAt: 'desc' }, ...pageWindow(query) }),
            this.prismaService.payment.count({ where }),
        ]);

        return toPage(
            payments.map((payment) => this.present(payment)),
            total,
            query
        );
    }

    async findOne(project: Project, id: string) {
        return this.present(await this.getOwn(project, id));
    }

    /** Give the money back. Only for succeeded payments; refunding twice returns the refunded payment. */
    async refund(project: Project, id: string) {
        await this.getOwn(project, id);

        const payment = await this.prismaService.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM payments WHERE id = ${id} FOR UPDATE`;
            const current = await tx.payment.findUniqueOrThrow({ where: { id } });

            if (current.status === 'REFUNDED') return current;

            if (current.status !== 'SUCCEEDED') {
                throw new ConflictException(`A ${current.status.toLowerCase()} payment can not be refunded`);
            }

            const refunded = await tx.payment.update({ where: { id }, data: { status: 'REFUNDED', refundedAt: new Date() } });
            await recordEvent(tx, 'payment.refunded', refunded, this.config.publicUrl);
            return refunded;
        });

        return this.present(payment);
    }

    /**
     * Close an unpaid payment, e.g. the buyer cancelled the order. The checkout link stops working.
     * Expiring twice returns the expired payment.
     */
    async expire(project: Project, id: string) {
        await this.getOwn(project, id);

        const payment = await this.prismaService.$transaction(async (tx) => {
            // Same lock as checkout: the buyer can not pay while it is being closed
            await tx.$queryRaw`SELECT id FROM payments WHERE id = ${id} FOR UPDATE`;
            const current = await tx.payment.findUniqueOrThrow({ where: { id } });

            if (current.status === 'EXPIRED') return current;

            if (current.status !== 'PENDING') {
                throw new ConflictException(`A ${current.status.toLowerCase()} payment can not be expired`);
            }

            const expired = await tx.payment.update({ where: { id }, data: { status: 'EXPIRED', expiresAt: new Date() } });
            await recordEvent(tx, 'payment.expired', expired, this.config.publicUrl);
            return expired;
        });

        return this.present(payment);
    }

    private async getOwn(project: Project, id: string): Promise<Payment> {
        const payment = await this.prismaService.payment.findFirst({ where: { id, projectId: project.id } });

        // Another project's payment looks the same as a missing one
        if (!payment) {
            throw new NotFoundException(`Payment ${id} not found`);
        }

        return payment;
    }

    private findByIdempotencyKey(project: Project, idempotencyKey: string) {
        return this.prismaService.payment.findUnique({
            where: { projectId_idempotencyKey: { projectId: project.id, idempotencyKey } },
        });
    }

    private replay(existing: Payment, dto: CreatePaymentDto) {
        const same = existing.amount === dto.amount && existing.currency === dto.currency && existing.orderReference === dto.orderReference;

        if (!same) {
            throw new ConflictException('This Idempotency-Key was already used with different parameters');
        }

        return this.present(existing);
    }

    private present(payment: Payment) {
        return toPaymentJson(payment, this.config.publicUrl);
    }
}
