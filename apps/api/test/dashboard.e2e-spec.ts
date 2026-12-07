import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { User } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, deleteUser, logIn, pay, paymentBody } from './helpers.js';

describe('Dashboard API', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let user: User;
    let other: User;
    let agent: ReturnType<typeof request.agent>;
    let otherAgent: ReturnType<typeof request.agent>;
    let projectId: string;
    let secretKey: string;

    const createPayment = async (body: object = paymentBody) => {
        const { body: payment } = await request(app.getHttpServer())
            .post('/v1/payments')
            .set('Authorization', `Bearer ${secretKey}`)
            .send(body)
            .expect(201);
        return payment as { id: string };
    };

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        ({ user, agent } = await logIn(app, prisma));
        ({ user: other, agent: otherAgent } = await logIn(app, prisma));

        const { body } = await agent.post('/api/projects').send({ name: 'Ticketember' }).expect(201);
        ({ id: projectId, secretKey } = body);
    });

    afterAll(async () => {
        await deleteUser(prisma, user.id);
        await deleteUser(prisma, other.id);
        await app.close();
    });

    it('lets in only the owner', async () => {
        await request(app.getHttpServer()).get(`/api/projects/${projectId}/payments`).expect(401);
        await otherAgent.get(`/api/projects/${projectId}/payments`).expect(404);
        await otherAgent.get(`/api/projects/${projectId}/events`).expect(404);
        await otherAgent.post(`/api/projects/${projectId}/webhooks/test`).expect(404);
    });

    it('lists payments newest first, with filters and pages', async () => {
        const first = await createPayment({ ...paymentBody, orderReference: 'ORDER-1' });
        const second = await createPayment({ ...paymentBody, orderReference: 'ORDER-2' });
        await pay(app, second.id);

        const { body: all } = await agent.get(`/api/projects/${projectId}/payments`).expect(200);
        expect(all).toMatchObject({ object: 'list', total: 2, hasMore: false });
        expect(all.data.map((payment: { id: string }) => payment.id)).toEqual([second.id, first.id]);

        const { body: paid } = await agent.get(`/api/projects/${projectId}/payments?status=succeeded`).expect(200);
        expect(paid.data.map((payment: { id: string }) => payment.id)).toEqual([second.id]);

        const { body: byOrder } = await agent.get(`/api/projects/${projectId}/payments?orderReference=ORDER-1`).expect(200);
        expect(byOrder.data.map((payment: { id: string }) => payment.id)).toEqual([first.id]);

        const { body: page } = await agent.get(`/api/projects/${projectId}/payments?limit=1&page=2`).expect(200);
        expect(page).toMatchObject({ page: 2, limit: 1, total: 2, hasMore: false });

        await agent.get(`/api/projects/${projectId}/payments?status=failed`).expect(400);
    });

    it('counts payments by status in one answer', async () => {
        const { body: counts } = await agent.get(`/api/projects/${projectId}/payments/counts`).expect(200);
        expect(counts).toEqual({ all: 2, pending: 1, succeeded: 1, expired: 0, refunded: 0 });

        const { body: forOrder } = await agent.get(`/api/projects/${projectId}/payments/counts?orderReference=ORDER-2`).expect(200);
        expect(forOrder).toEqual({ all: 1, pending: 0, succeeded: 1, expired: 0, refunded: 0 });

        await otherAgent.get(`/api/projects/${projectId}/payments/counts`).expect(404);
    });

    it('shows a payment with its webhooks, and refunds it', async () => {
        const payment = await createPayment();
        await pay(app, payment.id);

        const { body: refunded } = await agent.post(`/api/projects/${projectId}/payments/${payment.id}/refund`).expect(200);
        expect(refunded.status).toBe('refunded');

        const { body } = await agent.get(`/api/projects/${projectId}/payments/${payment.id}`).expect(200);
        expect(body).toMatchObject({ id: payment.id, status: 'refunded', card: { last4: '4242' } });
        expect(body.events.map((event: { type: string }) => event.type)).toEqual(['payment.succeeded', 'payment.refunded']);
    });

    it("hides other projects' payments behind the owner's project", async () => {
        const { body: otherProject } = await otherAgent.post('/api/projects').send({ name: 'Other' }).expect(201);
        const payment = await createPayment();

        await otherAgent.get(`/api/projects/${otherProject.id}/payments/${payment.id}`).expect(404);
        await otherAgent.post(`/api/projects/${otherProject.id}/payments/${payment.id}/refund`).expect(404);
    });

    it('sends a test webhook, lists events and resends one', async () => {
        const { body: test } = await agent.post(`/api/projects/${projectId}/webhooks/test`).expect(201);
        expect(test).toMatchObject({ object: 'event', type: 'webhook.test' });

        const { body: tests } = await agent.get(`/api/projects/${projectId}/events?type=webhook.test`).expect(200);
        expect(tests.data.map((event: { id: string }) => event.id)).toEqual([test.id]);

        await prisma.webhookEvent.update({ where: { id: test.id }, data: { status: 'FAILED', attempts: 8, lastError: 'Timed out' } });

        const { body: failed } = await agent.get(`/api/projects/${projectId}/events?delivery=failed`).expect(200);
        expect(failed.data.map((event: { id: string }) => event.id)).toEqual([test.id]);

        const { body: resent } = await agent.post(`/api/projects/${projectId}/events/${test.id}/resend`).expect(200);
        expect(resent.delivery).toMatchObject({ status: 'pending', attempts: 0, lastError: null });
    });
});
