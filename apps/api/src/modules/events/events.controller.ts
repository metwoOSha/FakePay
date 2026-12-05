import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Merchant } from '../../generated/prisma/client.js';
import { CurrentMerchant } from '../merchants/current-merchant.decorator.js';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { ListEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('events')
@ApiBearerAuth()
@UseGuards(MerchantAuthGuard)
@Controller('v1')
export class EventsController {
    constructor(private readonly eventsService: EventsService) {}

    @Get('events')
    @ApiOperation({ summary: 'Your events, newest first, with how their webhooks went' })
    list(@CurrentMerchant() merchant: Merchant, @Query() query: ListEventsQueryDto) {
        return this.eventsService.list(merchant, query);
    }

    @Get('events/:id')
    @ApiOperation({ summary: 'One event' })
    findOne(@CurrentMerchant() merchant: Merchant, @Param('id') id: string) {
        return this.eventsService.findOne(merchant, id);
    }

    @Post('events/:id/resend')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Send the webhook again, starting over the retries' })
    resend(@CurrentMerchant() merchant: Merchant, @Param('id') id: string) {
        return this.eventsService.resend(merchant, id);
    }

    @Post('webhooks/test')
    @ApiOperation({ summary: 'Send a webhook.test event to check your endpoint and signature check' })
    sendTest(@CurrentMerchant() merchant: Merchant) {
        return this.eventsService.sendTest(merchant);
    }
}
