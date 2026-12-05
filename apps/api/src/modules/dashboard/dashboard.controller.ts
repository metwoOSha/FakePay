import { Body, Controller, ForbiddenException, Get, Inject, NotFoundException, Param, Post, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { isURL } from 'class-validator';
import type { Request, Response } from 'express';
import type { Merchant } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { WEBHOOK_URL_OPTIONS } from '../admin/dto/merchant.dto.js';
import { AccountService } from '../account/account.service.js';
import { EventsService } from '../events/events.service.js';
import { DELIVERY_STATUSES } from '../events/dto/list-events-query.dto.js';
import { hashKey } from '../merchants/api-keys.js';
import { toMerchantJson } from '../merchants/merchant-records.js';
import { PAYMENT_STATUSES } from '../payments/dto/list-payments-query.dto.js';
import { PaymentsService } from '../payments/payments.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { eventsPage, loginPage, paymentPage, paymentsPage, safeBack, settingsPage } from './dashboard.pages.js';
import { createSession, readCookie, SESSION_COOKIE, SESSION_TTL_SECONDS, sessionMerchantId, verifySession } from './session.js';

const PAGE_SIZE = 25;

function pickFrom<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
    return allowed.find((option) => option === value);
}

function pageNumber(value: unknown): number {
    const page = Number(value);
    return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Merchant dashboard: HTML pages behind a login with the secret key */
@ApiExcludeController()
@Controller('dashboard')
export class DashboardController {
    constructor(
        private readonly prismaService: PrismaService,
        private readonly paymentsService: PaymentsService,
        private readonly eventsService: EventsService,
        private readonly accountService: AccountService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    @Get()
    home(@Res() res: Response) {
        res.redirect(303, '/dashboard/payments');
    }

    @Get('login')
    loginForm(@Res() res: Response) {
        this.html(res, 200, loginPage());
    }

    @Post('login')
    async login(@Req() req: Request, @Body() body: Record<string, unknown>, @Res() res: Response) {
        this.checkOrigin(req);
        const key = typeof body['secretKey'] === 'string' ? body['secretKey'].trim() : '';
        const merchant = key ? await this.prismaService.merchant.findUnique({ where: { apiKeyHash: hashKey(key) } }) : null;

        if (!merchant) {
            return this.html(res, 401, loginPage('That key does not match any account.'));
        }

        res.cookie(SESSION_COOKIE, createSession(this.config.sessionSecret, merchant.id, merchant.apiKeyHash), {
            httpOnly: true,
            sameSite: 'strict',
            secure: this.config.publicUrl.startsWith('https://'),
            path: '/dashboard',
            maxAge: SESSION_TTL_SECONDS * 1000,
        });
        res.redirect(303, '/dashboard/payments');
    }

    @Post('logout')
    logout(@Req() req: Request, @Res() res: Response) {
        this.checkOrigin(req);
        res.clearCookie(SESSION_COOKIE, { path: '/dashboard' });
        res.redirect(303, '/dashboard/login');
    }

    @Get('payments')
    async payments(@Req() req: Request, @Query() q: Record<string, unknown>, @Res() res: Response) {
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        const status = pickFrom(q['status'], PAYMENT_STATUSES);
        const page = await this.paymentsService.list(merchant, { status, page: pageNumber(q['page']), limit: PAGE_SIZE });
        this.html(res, 200, paymentsPage(toMerchantJson(merchant), page, status, PAYMENT_STATUSES));
    }

    @Get('payments/:id')
    async payment(@Req() req: Request, @Param('id') id: string, @Query('done') done: unknown, @Res() res: Response) {
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        try {
            const { payment, attempts } = await this.paymentsService.findWithAttempts(merchant, id);
            const events = await this.eventsService.listForPayment(merchant, id);
            const notice =
                done === 'refunded'
                    ? 'Payment refunded. The merchant gets payment.refunded.'
                    : done === 'resent'
                      ? 'Webhook queued again.'
                      : undefined;
            this.html(res, 200, paymentPage(toMerchantJson(merchant), payment, attempts, events, notice));
        } catch (error) {
            if (error instanceof NotFoundException) return res.redirect(303, '/dashboard/payments');
            throw error;
        }
    }

    @Post('payments/:id/refund')
    async refund(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
        this.checkOrigin(req);
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        await this.paymentsService.refund(merchant, id);
        res.redirect(303, `/dashboard/payments/${encodeURIComponent(id)}?done=refunded`);
    }

    @Get('events')
    async events(@Req() req: Request, @Query() q: Record<string, unknown>, @Res() res: Response) {
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        const delivery = pickFrom(q['delivery'], DELIVERY_STATUSES);
        const page = await this.eventsService.list(merchant, { delivery, page: pageNumber(q['page']), limit: PAGE_SIZE });
        const notice =
            q['done'] === 'test'
                ? 'Test webhook queued. It goes out within a few seconds.'
                : q['done'] === 'resent'
                  ? 'Webhook queued again.'
                  : undefined;
        this.html(res, 200, eventsPage(toMerchantJson(merchant), page, delivery, notice));
    }

    @Post('events/:id/resend')
    async resend(@Req() req: Request, @Param('id') id: string, @Body() body: Record<string, unknown>, @Res() res: Response) {
        this.checkOrigin(req);
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        await this.eventsService.resend(merchant, id);
        const back = safeBack(body['back'], '/dashboard/events');
        res.redirect(303, `${back}${back.includes('?') ? '&' : '?'}done=resent`);
    }

    @Post('webhooks/test')
    async sendTest(@Req() req: Request, @Res() res: Response) {
        this.checkOrigin(req);
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        await this.eventsService.sendTest(merchant);
        res.redirect(303, '/dashboard/events?done=test');
    }

    @Get('settings')
    async settings(@Req() req: Request, @Query('done') done: unknown, @Res() res: Response) {
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        this.html(
            res,
            200,
            settingsPage(toMerchantJson(merchant), merchant.webhookSecret, { notice: done === 'saved' ? 'Saved.' : undefined })
        );
    }

    @Post('settings')
    async saveSettings(@Req() req: Request, @Body() body: Record<string, unknown>, @Res() res: Response) {
        this.checkOrigin(req);
        const merchant = await this.merchantOrLogin(req, res);
        if (!merchant) return;

        const value = typeof body['webhookUrl'] === 'string' ? body['webhookUrl'].trim() : '';

        if (value && !isURL(value, WEBHOOK_URL_OPTIONS)) {
            return this.html(
                res,
                422,
                settingsPage(toMerchantJson(merchant), merchant.webhookSecret, {
                    error: 'Enter a full URL starting with http:// or https://',
                    value,
                })
            );
        }

        await this.accountService.setWebhookUrl(merchant, value || null);
        res.redirect(303, '/dashboard/settings?done=saved');
    }

    /** The logged-in merchant, or a redirect to the login page */
    private async merchantOrLogin(req: Request, res: Response): Promise<Merchant | null> {
        const value = readCookie(req.headers.cookie, SESSION_COOKIE);
        const merchantId = sessionMerchantId(value);
        const merchant = merchantId ? await this.prismaService.merchant.findUnique({ where: { id: merchantId } }) : null;

        if (merchant && value && verifySession(this.config.sessionSecret, value, merchant.apiKeyHash)) {
            return merchant;
        }

        res.redirect(303, '/dashboard/login');
        return null;
    }

    /**
     * Forms only from FakePay's own pages. The SameSite=Strict cookie already stops other sites;
     * this is a second lock for browsers that send an Origin header.
     */
    private checkOrigin(req: Request) {
        const origin = req.headers.origin;
        if (origin && origin !== new URL(this.config.publicUrl).origin) {
            throw new ForbiddenException('Cross-site form');
        }
    }

    private html(res: Response, status: number, body: string) {
        res.status(status)
            .set({
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Frame-Options': 'DENY',
                'Referrer-Policy': 'same-origin',
            })
            .send(body);
    }
}
