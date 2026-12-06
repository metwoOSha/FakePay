import {
    Body,
    ConflictException,
    Controller,
    Get,
    Header,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    UnprocessableEntityException,
    UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { toCheckoutJson } from './checkout.presenter.js';
import { CheckoutService } from './checkout.service.js';
import { PayDto } from './dto/pay.dto.js';

/** For the checkout page buyers open from checkoutUrl. Anyone with the payment id can pay it, like a link to a bill. */
@ApiExcludeController()
@UseGuards(SameOriginGuard)
@Controller('api/checkout')
export class CheckoutController {
    constructor(private readonly checkoutService: CheckoutService) {}

    @Get(':id')
    @Header('Cache-Control', 'no-store')
    async show(@Param('id') id: string) {
        return toCheckoutJson(await this.checkoutService.get(id));
    }

    @Post(':id/pay')
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    async pay(@Param('id') id: string, @Body() dto: PayDto) {
        const result = await this.checkoutService.submit(id, {
            number: dto.number,
            expiry: dto.expiry,
            cvc: dto.cvc,
            name: dto.name ?? '',
        });

        switch (result.kind) {
            case 'succeeded':
                return { status: 'succeeded', redirectUrl: result.redirectUrl };
            case 'invalid':
                throw new UnprocessableEntityException({ message: 'Check the card details', errors: result.errors });
            case 'closed':
                throw new ConflictException({
                    message: `This payment is ${result.payment.status.toLowerCase()}`,
                    checkout: toCheckoutJson(result.payment),
                });
        }
    }
}
