import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Project } from '../../generated/prisma/client.js';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { SessionGuard } from '../../common/guards/session.guard.js';
import { ListEventsQueryDto } from '../events/dto/list-events-query.dto.js';
import { EventsService } from '../events/events.service.js';
import { ListPaymentsQueryDto, PaymentCountsQueryDto } from '../payments/dto/list-payments-query.dto.js';
import { PaymentsService } from '../payments/payments.service.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectAccessGuard } from '../projects/project-access.guard.js';

/** Payments and webhooks of one project, for its owner in the dashboard */
@ApiExcludeController()
@UseGuards(SameOriginGuard, SessionGuard, ProjectAccessGuard)
@Controller('api/projects/:projectId')
export class DashboardController {
    constructor(
        private readonly paymentsService: PaymentsService,
        private readonly eventsService: EventsService
    ) {}

    @Get('payments')
    payments(@CurrentProject() project: Project, @Query() query: ListPaymentsQueryDto) {
        return this.paymentsService.list(project, query);
    }

    /** A payment with its webhooks, oldest first */
    /** For the filter buttons: how many payments each status has */
    @Get('payments/counts')
    counts(@CurrentProject() project: Project, @Query() query: PaymentCountsQueryDto) {
        return this.paymentsService.counts(project, query.orderReference);
    }

    @Get('payments/:paymentId')
    async payment(@CurrentProject() project: Project, @Param('paymentId') paymentId: string) {
        const payment = await this.paymentsService.findOne(project, paymentId);
        return { ...payment, events: await this.eventsService.listForPayment(project, paymentId) };
    }

    @Post('payments/:paymentId/refund')
    @HttpCode(HttpStatus.OK)
    refund(@CurrentProject() project: Project, @Param('paymentId') paymentId: string) {
        return this.paymentsService.refund(project, paymentId);
    }

    @Get('events')
    events(@CurrentProject() project: Project, @Query() query: ListEventsQueryDto) {
        return this.eventsService.list(project, query);
    }

    @Post('events/:eventId/resend')
    @HttpCode(HttpStatus.OK)
    resend(@CurrentProject() project: Project, @Param('eventId') eventId: string) {
        return this.eventsService.resend(project, eventId);
    }

    @Post('webhooks/test')
    sendTest(@CurrentProject() project: Project) {
        return this.eventsService.sendTest(project);
    }
}
