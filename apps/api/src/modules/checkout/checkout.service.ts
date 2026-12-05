import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Merchant, Payment } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { newId } from '../../common/utils/ids.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordEvent } from '../webhooks/events.js';
import { type CardErrors, type CardInput, charge, checkCard } from './cards.js';

export type CheckoutPayment = Payment & { merchant: Merchant };

export type SubmitResult =
    | { kind: 'invalid'; payment: CheckoutPayment; errors: CardErrors }
    | { kind: 'declined'; payment: CheckoutPayment; message: string }
    | { kind: 'succeeded'; redirectUrl: string }
    | { kind: 'closed'; payment: CheckoutPayment };

/** Adds ?payment_id=… so the merchant knows which payment the buyer comes back from */
export function returnUrl(url: string, paymentId: string): string {
    const target = new URL(url);
    target.searchParams.set('payment_id', paymentId);
    return target.toString();
}

@Injectable()
export class CheckoutService {
    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    async get(id: string): Promise<CheckoutPayment> {
        const payment = await this.prismaService.payment.findUnique({ where: { id }, include: { merchant: true } });

        if (!payment) {
            throw new NotFoundException('Payment not found');
        }

        // Opened after the time ran out, before the expiry loop got to it
        if (payment.status === 'PENDING' && payment.expiresAt <= new Date()) {
            return { ...(await this.expire(id)), merchant: payment.merchant };
        }

        return payment;
    }

    /** The buyer pressed "Pay" with a card */
    async submit(id: string, input: CardInput): Promise<SubmitResult> {
        const checked = checkCard(input);

        return this.prismaService.$transaction(async (tx) => {
            // One payment, one card at a time: a double click can not charge twice
            await tx.$queryRaw`SELECT id FROM payments WHERE id = ${id} FOR UPDATE`;
            const payment = await tx.payment.findUnique({ where: { id }, include: { merchant: true } });

            if (!payment) {
                throw new NotFoundException('Payment not found');
            }

            if (payment.status !== 'PENDING') {
                return { kind: 'closed', payment };
            }

            if (payment.expiresAt <= new Date()) {
                const expired = await tx.payment.update({ where: { id }, data: { status: 'EXPIRED' } });
                await recordEvent(tx, 'payment.expired', expired, this.config.publicUrl);
                return { kind: 'closed', payment: { ...expired, merchant: payment.merchant } };
            }

            if (!checked.ok) {
                return { kind: 'invalid', payment, errors: checked.errors };
            }

            const { card } = checked;
            const outcome = charge(card);

            await tx.paymentAttempt.create({
                data: {
                    id: newId('att'),
                    paymentId: id,
                    succeeded: outcome.succeeded,
                    failureCode: outcome.succeeded ? null : outcome.code,
                    cardBrand: card.brand,
                    cardLast4: card.last4,
                },
            });

            if (!outcome.succeeded) {
                const declined = await tx.payment.update({ where: { id }, data: { failureCode: outcome.code } });
                await recordEvent(tx, 'payment.failed', declined, this.config.publicUrl);
                return { kind: 'declined', payment: { ...declined, merchant: payment.merchant }, message: outcome.message };
            }

            const paid = await tx.payment.update({
                where: { id },
                data: { status: 'SUCCEEDED', paidAt: new Date(), failureCode: null, cardBrand: card.brand, cardLast4: card.last4 },
            });
            await recordEvent(tx, 'payment.succeeded', paid, this.config.publicUrl);

            return { kind: 'succeeded', redirectUrl: returnUrl(paid.successUrl, id) };
        });
    }

    private async expire(id: string): Promise<Payment> {
        return this.prismaService.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM payments WHERE id = ${id} FOR UPDATE`;
            const payment = await tx.payment.findUniqueOrThrow({ where: { id } });

            if (payment.status !== 'PENDING') return payment;

            const expired = await tx.payment.update({ where: { id }, data: { status: 'EXPIRED' } });
            await recordEvent(tx, 'payment.expired', expired, this.config.publicUrl);
            return expired;
        });
    }
}
