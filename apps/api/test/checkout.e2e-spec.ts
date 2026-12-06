import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createProject, deleteProject, goodCard, paymentBody } from './helpers.js';

describe('Checkout API', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let projectId: string;
    let key: string;

    const api = () => request(app.getHttpServer());
    const newPayment = async () =>
        (await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201)).body as { id: string };
    const pay = (id: string, card: object = goodCard) => api().post(`/api/checkout/${id}/pay`).send(card);

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        const project = await createProject(prisma);
        key = project.secretKey;
        projectId = project.project.id;
    });

    afterAll(async () => {
        await deleteProject(prisma, projectId);
        await app.close();
    });

    it('shows the buyer what they pay for, and nothing private', async () => {
        const { id } = await newPayment();
        const { body, headers } = await api().get(`/api/checkout/${id}`).expect(200);

        expect(body).toEqual({
            id,
            object: 'checkout',
            status: 'pending',
            amount: 45000,
            currency: 'UAH',
            description: 'Arrival, 2 tickets',
            orderReference: '5D3E0A9B',
            project: { name: 'Test Cinema' },
            card: null,
            expiresAt: expect.any(String),
            cancelUrl: `http://localhost:3000/orders/1?payment_id=${id}`,
            successUrl: null,
        });
        expect(headers['cache-control']).toBe('no-store');
    });

    it('answers 404 for an unknown payment', async () => {
        await api().get('/api/checkout/pay_nope').expect(404);
        await pay('pay_nope').expect(404);
    });

    it('names wrong fields without charging', async () => {
        const { id } = await newPayment();
        const { body } = await pay(id, { number: '1234', expiry: '13 / 30', cvc: '', name: '' }).expect(422);

        expect(body.errors).toEqual({
            number: 'Card number: enter 16 digits.',
            expiry: 'Expiry: enter it as MM / YY.',
            cvc: 'CVC: enter 3 digits.',
        });
        expect((await prisma.payment.findUniqueOrThrow({ where: { id } })).status).toBe('PENDING');

        await pay(id, { number: 42 }).expect(400);
    });

    it('takes any 16 digits, with or without a name', async () => {
        const { id } = await newPayment();
        await pay(id, { number: '1111 2222 3333 4444', expiry: goodCard.expiry, cvc: '123' }).expect(200);

        expect(await prisma.payment.findUniqueOrThrow({ where: { id } })).toMatchObject({
            status: 'SUCCEEDED',
            cardBrand: 'card',
            cardLast4: '4444',
        });
    });

    it('takes the payment and sends the buyer back with the payment id', async () => {
        const { id } = await newPayment();

        const { body } = await pay(id).expect(200);
        expect(body).toEqual({ status: 'succeeded', redirectUrl: `http://localhost:3000/orders/1?paid=1&payment_id=${id}` });

        const { body: checkout } = await api().get(`/api/checkout/${id}`).expect(200);
        expect(checkout).toMatchObject({ status: 'succeeded', card: { brand: 'visa', last4: '4242' }, successUrl: body.redirectUrl });

        const { body: again } = await pay(id).expect(409);
        expect(again.message).toBe('This payment is succeeded');
        expect(again.checkout.status).toBe('succeeded');
    });

    it('expires a payment opened after its time ran out', async () => {
        const { id } = await newPayment();
        await prisma.payment.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });

        const { body } = await api().get(`/api/checkout/${id}`).expect(200);
        expect(body.status).toBe('expired');
        await pay(id).expect(409);
    });

    it('charges once when Pay is clicked twice at the same time', async () => {
        const { id } = await newPayment();

        const results = await Promise.all([pay(id), pay(id)]);
        expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([200, 409]);

        const succeeded = await prisma.webhookEvent.count({
            where: { projectId, type: 'payment.succeeded', payload: { path: ['data', 'payment', 'id'], equals: id } },
        });
        expect(succeeded).toBe(1);
    });

    it('never stores the card number or CVC, and never sends the CVC back', async () => {
        const { id } = await newPayment();
        const card = { ...goodCard, number: '4000 0000 0000 0002', cvc: '987' };

        const { text } = await pay(id, { ...card, expiry: '' }).expect(422);
        expect(text).not.toContain('987');

        await pay(id, card).expect(200);

        const stored = JSON.stringify(await prisma.payment.findUniqueOrThrow({ where: { id } }));
        expect(stored).not.toContain('4000000000000002');
        expect(stored).not.toContain('987');
    });

    it('refuses a payment sent from another site', async () => {
        const { id } = await newPayment();
        await pay(id).set('Origin', 'https://evil.example').expect(403);
    });
});
