import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Project } from '../../generated/prisma/client.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(ProjectKeyGuard)
@Controller('v1/payments')
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) {}

    @Post()
    @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Same key, same payment: safe to retry' })
    @ApiOperation({ summary: 'Create a payment and get the checkout URL to send the buyer to' })
    create(@CurrentProject() project: Project, @Body() dto: CreatePaymentDto, @Headers('idempotency-key') idempotencyKey?: string) {
        return this.paymentsService.create(project, dto, idempotencyKey?.slice(0, 255) || undefined);
    }

    @Get()
    @ApiOperation({ summary: 'Your payments, newest first' })
    list(@CurrentProject() project: Project, @Query() query: ListPaymentsQueryDto) {
        return this.paymentsService.list(project, query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'One of your payments' })
    findOne(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.findOne(project, id);
    }

    @Post(':id/expire')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Close an unpaid payment, e.g. when the buyer cancels. The checkout link stops working.' })
    expire(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.expire(project, id);
    }

    @Post(':id/refund')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Refund a succeeded payment in full' })
    refund(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.paymentsService.refund(project, id);
    }
}
