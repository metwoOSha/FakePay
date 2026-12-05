import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PaymentExpiryService } from '../src/modules/payments/payment-expiry.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createProject, deleteProject, goodCard, paymentBody } from './helpers.js';

describe('Payments API', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let projectId: string;
    let otherProjectId: string;
    let key: string;
    let otherKey: string;

    const api = () => request(app.getHttpServer());

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);

        const project = await createProject(prisma);
        const other = await createProject(prisma);
        ({ secretKey: key } = project);
        ({ secretKey: otherKey } = other);
        projectId = project.project.id;
        otherProjectId = other.project.id;
    });

    afterAll(async () => {
        await deleteProject(prisma, projectId);
        await deleteProject(prisma, otherProjectId);
        await app.close();
    });

    it('wants a valid secret key', async () => {
        await api().post('/v1/payments').send(paymentBody).expect(401);
        await api().post('/v1/payments').set('Authorization', 'Bearer sk_test_nope').send(paymentBody).expect(401);
    });

    it('creates a payment with a checkout URL', async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);

        expect(body).toMatchObject({ object: 'payment', status: 'pending', amount: 45000, currency: 'UAH', card: null });
        expect(body.id).toMatch(/^pay_/);
        expect(body.checkoutUrl).toBe(`http://localhost:4000/checkout/${body.id}`);
    });

    it('rejects bad input', async () => {
        const { body } = await api()
            .post('/v1/payments')
            .set('Authorization', `Bearer ${key}`)
            .send({ ...paymentBody, amount: -1, currency: 'XXX', successUrl: 'not a url' })
            .expect(400);

        expect(body.message).toEqual(expect.arrayContaining([expect.stringContaining('amount'), expect.stringContaining('currency')]));

        await api()
            .post('/v1/payments')
            .set('Authorization', `Bearer ${key}`)
            .send({ ...paymentBody, expiresAt: new Date(Date.now() - 1000).toISOString() })
            .expect(400);
    });

    it('returns the same payment for the same Idempotency-Key, and 409 if the parameters differ', async () => {
        const send = (body: object) =>
            api().post('/v1/payments').set('Authorization', `Bearer ${key}`).set('Idempotency-Key', 'order-42').send(body);

        const [first, second] = await Promise.all([send(paymentBody), send(paymentBody)]);
        expect(first.body.id).toBe(second.body.id);
        expect(await prisma.payment.count({ where: { projectId, idempotencyKey: 'order-42' } })).toBe(1);

        await send({ ...paymentBody, amount: 1 }).expect(409);
    });

    it("hides other projects' payments", async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);

        await api().get(`/v1/payments/${body.id}`).set('Authorization', `Bearer ${key}`).expect(200);
        await api().get(`/v1/payments/${body.id}`).set('Authorization', `Bearer ${otherKey}`).expect(404);
        await api().post(`/v1/payments/${body.id}/refund`).set('Authorization', `Bearer ${otherKey}`).expect(404);
    });

    it('refunds only a succeeded payment, once', async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        const refund = () => api().post(`/v1/payments/${body.id}/refund`).set('Authorization', `Bearer ${key}`);

        await refund().expect(409);

        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);

        const first = await refund().expect(200);
        const second = await refund().expect(200);

        expect(first.body.status).toBe('refunded');
        expect(second.body.refundedAt).toBe(first.body.refundedAt);
        expect(await prisma.webhookEvent.count({ where: { projectId, type: 'payment.refunded' } })).toBe(1);
    });

    it('expires unpaid payments that ran out of time', async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        await prisma.payment.update({ where: { id: body.id }, data: { expiresAt: new Date(Date.now() - 1000) } });

        await app.get(PaymentExpiryService).expireDue();

        const { body: expired } = await api().get(`/v1/payments/${body.id}`).set('Authorization', `Bearer ${key}`).expect(200);
        expect(expired.status).toBe('expired');
        expect(await prisma.webhookEvent.count({ where: { projectId, type: 'payment.expired' } })).toBe(1);

        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(409);
    });

    it('expires an unpaid payment when the project asks, once', async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        const expire = (secretKey = key) => api().post(`/v1/payments/${body.id}/expire`).set('Authorization', `Bearer ${secretKey}`);

        await expire(otherKey).expect(404);

        const first = await expire().expect(200);
        const second = await expire().expect(200);

        expect(first.body.status).toBe('expired');
        expect(second.body.expiresAt).toBe(first.body.expiresAt);
        expect(
            await prisma.webhookEvent.count({
                where: { projectId, type: 'payment.expired', payload: { path: ['data', 'payment', 'id'], equals: body.id } },
            })
        ).toBe(1);

        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(409);
    });

    it('does not expire a paid payment', async () => {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);

        const { body: error } = await api().post(`/v1/payments/${body.id}/expire`).set('Authorization', `Bearer ${key}`).expect(409);
        expect(error.message).toBe('A succeeded payment can not be expired');
    });
});
