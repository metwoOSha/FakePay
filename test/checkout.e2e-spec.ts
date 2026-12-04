import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createMerchant, deleteMerchant, goodCard, paymentBody } from './helpers.js';

describe('Checkout page', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let merchantId: string;
    let key: string;

    const api = () => request(app.getHttpServer());
    const newPayment = async () =>
        (await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201)).body as { id: string };

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        const merchant = await createMerchant(prisma);
        key = merchant.secretKey;
        merchantId = merchant.merchant.id;
    });

    afterAll(async () => {
        await deleteMerchant(prisma, merchantId);
        await app.close();
    });

    it('shows the amount, the merchant and the test cards', async () => {
        const { id } = await newPayment();
        const { text } = await api().get(`/checkout/${id}`).expect(200).expect('Content-Type', /html/);

        expect(text).toContain('₴450.00');
        expect(text).toContain('Pay Test Cinema');
        expect(text).toContain('4242 4242 4242 4242');
    });

    it('answers 404 for an unknown payment', async () => {
        await api().get('/checkout/pay_nope').expect(404);
    });

    it('names wrong fields without charging', async () => {
        const { id } = await newPayment();
        const { text } = await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ number: '1234', expiry: '', cvc: '', name: '' })
            .expect(422);

        expect(text).toContain('Enter a valid card number.');
        expect(await prisma.paymentAttempt.count({ where: { paymentId: id } })).toBe(0);
    });

    it('declines a test card, tells the merchant, and lets the buyer try another card', async () => {
        const { id } = await newPayment();

        const { text } = await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ ...goodCard, number: '4000 0000 0000 9995' })
            .expect(402);
        expect(text).toContain('insufficient funds');

        const payment = await prisma.payment.findUniqueOrThrow({ where: { id } });
        expect(payment).toMatchObject({ status: 'PENDING', failureCode: 'insufficient_funds' });
        expect(await prisma.webhookEvent.count({ where: { merchantId, type: 'payment.failed' } })).toBeGreaterThan(0);

        await api().post(`/checkout/${id}`).type('form').send(goodCard).expect(303);
    });

    it('takes the payment and sends the buyer back with the payment id', async () => {
        const { id } = await newPayment();

        const response = await api().post(`/checkout/${id}`).type('form').send(goodCard).expect(303);
        expect(response.headers['location']).toBe(`http://localhost:3000/orders/1?paid=1&payment_id=${id}`);

        const payment = await prisma.payment.findUniqueOrThrow({ where: { id } });
        expect(payment).toMatchObject({ status: 'SUCCEEDED', cardBrand: 'visa', cardLast4: '4242', failureCode: null });
        expect(payment.paidAt).not.toBeNull();

        const { text } = await api().get(`/checkout/${id}`).expect(200);
        expect(text).toContain('Payment complete');
    });

    it('charges once when Pay is clicked twice at the same time', async () => {
        const { id } = await newPayment();

        const results = await Promise.all([
            api().post(`/checkout/${id}`).type('form').send(goodCard),
            api().post(`/checkout/${id}`).type('form').send(goodCard),
        ]);

        expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([303, 409]);
        expect(await prisma.paymentAttempt.count({ where: { paymentId: id } })).toBe(1);

        const succeededEvents = await prisma.webhookEvent.findMany({ where: { merchantId, type: 'payment.succeeded' } });
        expect(succeededEvents.filter((event) => JSON.stringify(event.payload).includes(id))).toHaveLength(1);
    });

    it('never stores the card number or CVC, and never shows the CVC again', async () => {
        const { id } = await newPayment();
        const { text } = await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ ...goodCard, number: '4000 0000 0000 0002', cvc: '987' })
            .expect(402);

        expect(text).not.toContain('987');
        const stored = JSON.stringify(await prisma.payment.findUniqueOrThrow({ where: { id }, include: { attempts: true } }));
        expect(stored).not.toContain('4000000000000002');
        expect(stored).not.toContain('987');
    });
});
