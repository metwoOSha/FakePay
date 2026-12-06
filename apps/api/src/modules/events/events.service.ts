import { Injectable, NotFoundException } from '@nestjs/common';
import type { Project, Prisma, WebhookStatus } from '../../generated/prisma/client.js';
import { pageWindow, toPage } from '../../common/utils/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordTestEvent } from '../webhooks/events.js';
import type { ListEventsQueryDto } from './dto/list-events-query.dto.js';
import { toEventJson } from './event.presenter.js';

@Injectable()
export class EventsService {
    constructor(private readonly prismaService: PrismaService) {}

    async list(project: Project, query: ListEventsQueryDto) {
        const where: Prisma.WebhookEventWhereInput = {
            projectId: project.id,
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
    async listForPayment(project: Project, paymentId: string) {
        const events = await this.prismaService.webhookEvent.findMany({
            where: { projectId: project.id, payload: { path: ['data', 'payment', 'id'], equals: paymentId } },
            orderBy: { createdAt: 'asc' },
        });
        return events.map(toEventJson);
    }

    async findOne(project: Project, id: string) {
        return toEventJson(await this.getOwn(project, id));
    }

    /** Send an event again from the first try, e.g. after fixing the webhook endpoint */
    async resend(project: Project, id: string) {
        await this.getOwn(project, id);

        const event = await this.prismaService.webhookEvent.update({
            where: { id },
            data: { status: 'PENDING', attempts: 0, nextAttemptAt: new Date(), lastError: null, lastStatusCode: null, deliveredAt: null },
        });

        return toEventJson(event);
    }

    async sendTest(project: Project) {
        return toEventJson(await recordTestEvent(this.prismaService, project.id));
    }

    private async getOwn(project: Project, id: string) {
        const event = await this.prismaService.webhookEvent.findFirst({ where: { id, projectId: project.id } });

        if (!event) {
            throw new NotFoundException(`Event ${id} not found`);
        }

        return event;
    }
}
