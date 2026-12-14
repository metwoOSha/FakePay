import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import type { Project } from '../../generated/prisma/client.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto.js';
import { PaymentsService } from './payments.service.js';

@UseGuards(ProjectKeyGuard)
@Controller('v1/payments')
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) {}

    @Post()
    create(@CurrentProject() project: Project, @Body() dto: CreatePaymentDto, @Headers('idempotency-key') idempotencyKey?: string) {
        return this.paymentsService.create(project, dto, idempotencyKey?.slice(0, 255) || undefined);
    }

    @Get()
    list(@CurrentProject() project: Project, @Query() query: ListPaymentsQueryDto) {
        return this.paymentsService.list(project, query);
    }

    @Get(':id')
    findOne(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.findOne(project, id);
    }

    @Post(':id/expire')
    @HttpCode(HttpStatus.OK)
    expire(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.expire(project, id);
    }

    @Post(':id/refund')
    @HttpCode(HttpStatus.OK)
    refund(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.refund(project, id);
    }
}
