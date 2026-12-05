import { Injectable, NotFoundException } from '@nestjs/common';
import type { Merchant, Prisma, WebhookStatus } from '../../generated/prisma/client.js';
import { pageWindow, toPage } from '../../common/utils/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordTestEvent } from '../webhooks/events.js';
import type { ListEventsQueryDto } from './dto/list-events-query.dto.js';
import { toEventJson } from './event.presenter.js';

@Injectable()
export class EventsService {
    constructor(private readonly prismaService: PrismaService) {}

    async list(merchant: Merchant, query: ListEventsQueryDto) {
        const where: Prisma.WebhookEventWhereInput = {
            merchantId: merchant.id,
            type: query.type,
            status: query.delivery?.toUpperCase() as WebhookStatus | undefined,
        };

        const [events, total] = await Promise.all([
            this.prismaService.webhookEvent.findMany({ where, orderBy: { createdAt: 'desc' }, ...pageWindow(query) }),
            this.prismaService.webhookEvent.count({ where }),
        ]);

        return toPage(events.map(toEventJson), total, query);
    }

    /** Events of one payment, oldest first */
    async listForPayment(merchant: Merchant, paymentId: string) {
        const events = await this.prismaService.webhookEvent.findMany({
            where: { merchantId: merchant.id, payload: { path: ['data', 'payment', 'id'], equals: paymentId } },
            orderBy: { createdAt: 'asc' },
        });
        return events.map(toEventJson);
    }

    async findOne(merchant: Merchant, id: string) {
        return toEventJson(await this.getOwn(merchant, id));
    }

    /** Send an event again from the first try, e.g. after fixing the webhook endpoint */
    async resend(merchant: Merchant, id: string) {
        await this.getOwn(merchant, id);

        const event = await this.prismaService.webhookEvent.update({
            where: { id },
            data: { status: 'PENDING', attempts: 0, nextAttemptAt: new Date(), lastError: null, lastStatusCode: null, deliveredAt: null },
        });

        return toEventJson(event);
    }

    async sendTest(merchant: Merchant) {
        return toEventJson(await recordTestEvent(this.prismaService, merchant.id));
    }

    private async getOwn(merchant: Merchant, id: string) {
        const event = await this.prismaService.webhookEvent.findFirst({ where: { id, merchantId: merchant.id } });

        if (!event) {
            throw new NotFoundException(`Event ${id} not found`);
        }

        return event;
    }
}
