import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Merchant } from '../../generated/prisma/client.js';
import { CurrentMerchant } from '../merchants/current-merchant.decorator.js';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(MerchantAuthGuard)
@Controller('v1/payments')
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) {}

    @Post()
    @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Same key, same payment: safe to retry' })
    @ApiOperation({ summary: 'Create a payment and get the checkout URL to send the buyer to' })
    create(@CurrentMerchant() merchant: Merchant, @Body() dto: CreatePaymentDto, @Headers('idempotency-key') idempotencyKey?: string) {
        return this.paymentsService.create(merchant, dto, idempotencyKey?.slice(0, 255) || undefined);
    }

    @Get()
    @ApiOperation({ summary: 'Your payments, newest first' })
    list(@CurrentMerchant() merchant: Merchant, @Query() query: ListPaymentsQueryDto) {
        return this.paymentsService.list(merchant, query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'One of your payments' })
    findOne(@CurrentMerchant() merchant: Merchant, @Param('id') id: string) {
        return this.paymentsService.findOne(merchant, id);
    }

    @Post(':id/refund')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Refund a succeeded payment in full' })
    refund(@CurrentMerchant() merchant: Merchant, @Param('id') id: string) {
        return this.paymentsService.refund(merchant, id);
    }
}
