import { Body, Controller, ForbiddenException, Get, Inject, NotFoundException, Param, Post, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { isURL } from 'class-validator';
import type { Request, Response } from 'express';
import type { Project } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { WEBHOOK_URL_OPTIONS } from '../admin/dto/project.dto.js';
import { AccountService } from '../account/account.service.js';
import { EventsService } from '../events/events.service.js';
import { DELIVERY_STATUSES } from '../events/dto/list-events-query.dto.js';
import { hashKey } from '../projects/api-keys.js';
import { toProjectJson } from '../projects/project-records.js';
import { PAYMENT_STATUSES } from '../payments/dto/list-payments-query.dto.js';
import { PaymentsService } from '../payments/payments.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { eventsPage, loginPage, paymentPage, paymentsPage, safeBack, settingsPage } from './dashboard.pages.js';
import { createSession, readCookie, SESSION_COOKIE, SESSION_TTL_SECONDS, sessionProjectId, verifySession } from './session.js';

const PAGE_SIZE = 25;

function pickFrom<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
    return allowed.find((option) => option === value);
}

function pageNumber(value: unknown): number {
    const page = Number(value);
    return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Project dashboard: HTML pages behind a login with the secret key */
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
        const project = key ? await this.prismaService.project.findUnique({ where: { apiKeyHash: hashKey(key) } }) : null;

        if (!project) {
            return this.html(res, 401, loginPage('That key does not match any account.'));
        }

        res.cookie(SESSION_COOKIE, createSession(this.config.sessionSecret, project.id, project.apiKeyHash), {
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
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        const status = pickFrom(q['status'], PAYMENT_STATUSES);
        const page = await this.paymentsService.list(project, { status, page: pageNumber(q['page']), limit: PAGE_SIZE });
        this.html(res, 200, paymentsPage(toProjectJson(project), page, status, PAYMENT_STATUSES));
    }

    @Get('payments/:id')
    async payment(@Req() req: Request, @Param('id') id: string, @Query('done') done: unknown, @Res() res: Response) {
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        try {
            const { payment, attempts } = await this.paymentsService.findWithAttempts(project, id);
            const events = await this.eventsService.listForPayment(project, id);
            const notice =
                done === 'refunded'
                    ? 'Payment refunded. The project gets payment.refunded.'
                    : done === 'resent'
                      ? 'Webhook queued again.'
                      : undefined;
            this.html(res, 200, paymentPage(toProjectJson(project), payment, attempts, events, notice));
        } catch (error) {
            if (error instanceof NotFoundException) return res.redirect(303, '/dashboard/payments');
            throw error;
        }
    }

    @Post('payments/:id/refund')
    async refund(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
        this.checkOrigin(req);
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        await this.paymentsService.refund(project, id);
        res.redirect(303, `/dashboard/payments/${encodeURIComponent(id)}?done=refunded`);
    }

    @Get('events')
    async events(@Req() req: Request, @Query() q: Record<string, unknown>, @Res() res: Response) {
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        const delivery = pickFrom(q['delivery'], DELIVERY_STATUSES);
        const page = await this.eventsService.list(project, { delivery, page: pageNumber(q['page']), limit: PAGE_SIZE });
        const notice =
            q['done'] === 'test'
                ? 'Test webhook queued. It goes out within a few seconds.'
                : q['done'] === 'resent'
                  ? 'Webhook queued again.'
                  : undefined;
        this.html(res, 200, eventsPage(toProjectJson(project), page, delivery, notice));
    }

    @Post('events/:id/resend')
    async resend(@Req() req: Request, @Param('id') id: string, @Body() body: Record<string, unknown>, @Res() res: Response) {
        this.checkOrigin(req);
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        await this.eventsService.resend(project, id);
        const back = safeBack(body['back'], '/dashboard/events');
        res.redirect(303, `${back}${back.includes('?') ? '&' : '?'}done=resent`);
    }

    @Post('webhooks/test')
    async sendTest(@Req() req: Request, @Res() res: Response) {
        this.checkOrigin(req);
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        await this.eventsService.sendTest(project);
        res.redirect(303, '/dashboard/events?done=test');
    }

    @Get('settings')
    async settings(@Req() req: Request, @Query('done') done: unknown, @Res() res: Response) {
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        this.html(
            res,
            200,
            settingsPage(toProjectJson(project), project.webhookSecret, { notice: done === 'saved' ? 'Saved.' : undefined })
        );
    }

    @Post('settings')
    async saveSettings(@Req() req: Request, @Body() body: Record<string, unknown>, @Res() res: Response) {
        this.checkOrigin(req);
        const project = await this.projectOrLogin(req, res);
        if (!project) return;

        const value = typeof body['webhookUrl'] === 'string' ? body['webhookUrl'].trim() : '';

        if (value && !isURL(value, WEBHOOK_URL_OPTIONS)) {
            return this.html(
                res,
                422,
                settingsPage(toProjectJson(project), project.webhookSecret, {
                    error: 'Enter a full URL starting with http:// or https://',
                    value,
                })
            );
        }

        await this.accountService.setWebhookUrl(project, value || null);
        res.redirect(303, '/dashboard/settings?done=saved');
    }

    /** The logged-in project, or a redirect to the login page */
    private async projectOrLogin(req: Request, res: Response): Promise<Project | null> {
        const value = readCookie(req.headers.cookie, SESSION_COOKIE);
        const projectId = sessionProjectId(value);
        const project = projectId ? await this.prismaService.project.findUnique({ where: { id: projectId } }) : null;

        if (project && value && verifySession(this.config.sessionSecret, value, project.apiKeyHash)) {
            return project;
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
