import { Body, Controller, Get, NotFoundException, Param, Post, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import type { CardInput } from './cards.js';
import { checkoutPage, notFoundPage, statusPage } from './checkout.page.js';
import { CheckoutService } from './checkout.service.js';

/** The hosted page buyers open from checkoutUrl. HTML, not part of the JSON API. */
@ApiExcludeController()
@Controller('checkout')
export class CheckoutController {
    constructor(private readonly checkoutService: CheckoutService) {}

    @Get(':id')
    async show(@Param('id') id: string, @Res() res: Response) {
        const payment = await this.find(id);
        if (!payment) return this.html(res, 404, notFoundPage());

        return this.html(res, 200, payment.status === 'PENDING' ? checkoutPage(payment) : statusPage(payment));
    }

    @Post(':id')
    async pay(@Param('id') id: string, @Body() body: Record<string, unknown>, @Res() res: Response) {
        const text = (value: unknown) => (typeof value === 'string' ? value : '');
        const input: CardInput = {
            number: text(body['number']),
            expiry: text(body['expiry']),
            cvc: text(body['cvc']),
            name: text(body['name']),
        };

        let result;
        try {
            result = await this.checkoutService.submit(id, input);
        } catch (error) {
            if (error instanceof NotFoundException) return this.html(res, 404, notFoundPage());
            throw error;
        }

        switch (result.kind) {
            case 'succeeded':
                // 303: the browser follows with a GET, so a refresh does not resend the card
                return res.redirect(303, result.redirectUrl);
            case 'invalid':
                return this.html(res, 422, checkoutPage(result.payment, { values: input, errors: result.errors }));
            case 'declined':
                return this.html(res, 402, checkoutPage(result.payment, { values: input, declined: result.message }));
            case 'closed':
                return this.html(res, 409, statusPage(result.payment));
        }
    }

    private async find(id: string) {
        try {
            return await this.checkoutService.get(id);
        } catch (error) {
            if (error instanceof NotFoundException) return null;
            throw error;
        }
    }

    private html(res: Response, status: number, body: string) {
        res.status(status)
            .set({
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Frame-Options': 'DENY',
                'Referrer-Policy': 'no-referrer',
            })
            .send(body);
    }
}
