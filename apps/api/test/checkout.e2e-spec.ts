import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createProject, deleteProject, goodCard, paymentBody } from './helpers.js';

describe('Checkout page', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let projectId: string;
    let key: string;

    const api = () => request(app.getHttpServer());
    const newPayment = async () =>
        (await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201)).body as { id: string };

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

    it('shows the amount, the project and the demo note', async () => {
        const { id } = await newPayment();
        const { text } = await api().get(`/checkout/${id}`).expect(200).expect('Content-Type', /html/);

        expect(text).toContain('₴450.00');
        expect(text).toContain('Pay Test Cinema');
        expect(text).toContain('Enter any 16 digits');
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

        expect(text).toContain('Card number: enter 16 digits.');
        expect((await prisma.payment.findUniqueOrThrow({ where: { id } })).status).toBe('PENDING');
    });

    it('takes any 16 digits', async () => {
        const { id } = await newPayment();

        await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ ...goodCard, number: '1111 2222 3333 4444', name: '' })
            .expect(303);

        expect(await prisma.payment.findUniqueOrThrow({ where: { id } })).toMatchObject({
            status: 'SUCCEEDED',
            cardBrand: 'card',
            cardLast4: '4444',
        });
    });

    it('takes the payment and sends the buyer back with the payment id', async () => {
        const { id } = await newPayment();

        const response = await api().post(`/checkout/${id}`).type('form').send(goodCard).expect(303);
        expect(response.headers['location']).toBe(`http://localhost:3000/orders/1?paid=1&payment_id=${id}`);

        const payment = await prisma.payment.findUniqueOrThrow({ where: { id } });
        expect(payment).toMatchObject({ status: 'SUCCEEDED', cardBrand: 'visa', cardLast4: '4242' });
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

        const succeededEvents = await prisma.webhookEvent.findMany({ where: { projectId, type: 'payment.succeeded' } });
        expect(succeededEvents.filter((event) => JSON.stringify(event.payload).includes(id))).toHaveLength(1);
    });

    it('never stores the card number or CVC, and never shows the CVC again', async () => {
        const { id } = await newPayment();
        const { text } = await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ ...goodCard, number: '4000 0000 0000 0002', expiry: '', cvc: '987' })
            .expect(422);
        expect(text).not.toContain('987');

        await api()
            .post(`/checkout/${id}`)
            .type('form')
            .send({ ...goodCard, number: '4000 0000 0000 0002', cvc: '987' })
            .expect(303);

        const stored = JSON.stringify(await prisma.payment.findUniqueOrThrow({ where: { id } }));
        expect(stored).not.toContain('4000000000000002');
        expect(stored).not.toContain('987');
    });
});
