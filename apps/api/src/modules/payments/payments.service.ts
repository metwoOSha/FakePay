import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Merchant, Payment, PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { newId } from '../../common/utils/ids.js';
import { pageWindow, toPage } from '../../common/utils/pagination.js';
import { isUniqueViolation } from '../../common/utils/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordEvent } from '../webhooks/events.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';
import type { ListPaymentsQueryDto } from './dto/list-payments-query.dto.js';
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
    async create(merchant: Merchant, dto: CreatePaymentDto, idempotencyKey?: string) {
        if (idempotencyKey) {
            const existing = await this.findByIdempotencyKey(merchant, idempotencyKey);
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
                    merchantId: merchant.id,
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
                const existing = await this.findByIdempotencyKey(merchant, idempotencyKey);
                if (existing) return this.replay(existing, dto);
            }
            throw error;
        }
    }

    async list(merchant: Merchant, query: ListPaymentsQueryDto) {
        const where: Prisma.PaymentWhereInput = {
            merchantId: merchant.id,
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

    /** A payment with every card tried on it, for the dashboard */
    async findWithAttempts(merchant: Merchant, id: string) {
        const payment = await this.getOwn(merchant, id);
        const attempts = await this.prismaService.paymentAttempt.findMany({ where: { paymentId: id }, orderBy: { createdAt: 'asc' } });
        return { payment: this.present(payment), attempts };
    }

    async findOne(merchant: Merchant, id: string) {
        return this.present(await this.getOwn(merchant, id));
    }

    /** Give the money back. Only for succeeded payments; refunding twice returns the refunded payment. */
    async refund(merchant: Merchant, id: string) {
        await this.getOwn(merchant, id);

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

    private async getOwn(merchant: Merchant, id: string): Promise<Payment> {
        const payment = await this.prismaService.payment.findFirst({ where: { id, merchantId: merchant.id } });

        // Another merchant's payment looks the same as a missing one
        if (!payment) {
            throw new NotFoundException(`Payment ${id} not found`);
        }

        return payment;
    }

    private findByIdempotencyKey(merchant: Merchant, idempotencyKey: string) {
        return this.prismaService.payment.findUnique({
            where: { merchantId_idempotencyKey: { merchantId: merchant.id, idempotencyKey } },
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
