import type { INestApplication } from '@nestjs/common';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { WebhookDeliveryService } from '../src/modules/webhooks/webhook-delivery.service.js';
import { verifySignature } from '../src/modules/webhooks/signature.js';
import { createApp, createMerchant, deleteMerchant, goodCard, paymentBody } from './helpers.js';

describe('Merchant API: lists, events, account', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let server: Server;
    let webhookUrl: string;
    let merchantId: string;
    let webhookSecret: string;
    let key: string;
    const received: { body: string; signature: string }[] = [];

    const api = () => request(app.getHttpServer());
    const auth = () => ({ Authorization: `Bearer ${key}` });

    beforeAll(async () => {
        server = createServer((req, res) => {
            let body = '';
            req.on('data', (chunk: Buffer) => (body += chunk.toString()));
            req.on('end', () => {
                received.push({ body, signature: String(req.headers['fakepay-signature']) });
                res.writeHead(200).end();
            });
        });
        await new Promise<void>((resolve) => server.listen(0, resolve));
        webhookUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hooks`;

        app = await createApp();
        prisma = app.get(PrismaService);
        const merchant = await createMerchant(prisma);
        key = merchant.secretKey;
        merchantId = merchant.merchant.id;
        webhookSecret = merchant.merchant.webhookSecret;

        // Three payments: one paid, two pending
        for (const orderReference of ['A-1', 'A-2', 'A-3']) {
            const { body } = await api()
                .post('/v1/payments')
                .set(auth())
                .send({ ...paymentBody, orderReference })
                .expect(201);
            if (orderReference === 'A-1') await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);
        }
    });

    afterAll(async () => {
        await deleteMerchant(prisma, merchantId);
        await app.close();
        await new Promise((resolve) => server.close(resolve));
    });

    it('lists payments newest first, with filters and pages', async () => {
        const { body: all } = await api().get('/v1/payments').set(auth()).expect(200);
        expect(all).toMatchObject({ object: 'list', total: 3, page: 1, hasMore: false });
        expect(all.data.map((p: { orderReference: string }) => p.orderReference)).toEqual(['A-3', 'A-2', 'A-1']);

        const { body: paid } = await api().get('/v1/payments?status=succeeded').set(auth()).expect(200);
        expect(paid.data.map((p: { orderReference: string }) => p.orderReference)).toEqual(['A-1']);

        const { body: page2 } = await api().get('/v1/payments?limit=2&page=2').set(auth()).expect(200);
        expect(page2).toMatchObject({ total: 3, hasMore: false });
        expect(page2.data).toHaveLength(1);

        const { body: byOrder } = await api().get('/v1/payments?orderReference=A-2').set(auth()).expect(200);
        expect(byOrder.total).toBe(1);

        await api().get('/v1/payments?status=nope').set(auth()).expect(400);
    });

    it('lists events with their delivery state', async () => {
        const { body } = await api().get('/v1/events?type=payment.succeeded').set(auth()).expect(200);

        expect(body.total).toBe(1);
        expect(body.data[0]).toMatchObject({ type: 'payment.succeeded', delivery: { status: 'pending', attempts: 0 } });
        expect(body.data[0].data.payment.orderReference).toBe('A-1');
    });

    it('lets the merchant set the webhook URL and see its account', async () => {
        const { body } = await api().patch('/v1/account').set(auth()).send({ webhookUrl }).expect(200);
        expect(body).toMatchObject({ id: merchantId, webhookUrl });
        expect(body).not.toHaveProperty('webhookSecret');

        await api().patch('/v1/account').set(auth()).send({ webhookUrl: 'ftp://nope' }).expect(400);
    });

    it('sends a signed test webhook', async () => {
        received.length = 0;
        const { body: event } = await api().post('/v1/webhooks/test').set(auth()).expect(201);
        expect(event.type).toBe('webhook.test');

        await app.get(WebhookDeliveryService).deliverDue();

        const test = received.find((r) => JSON.parse(r.body).id === event.id);
        expect(test).toBeDefined();
        expect(verifySignature(webhookSecret, test!.body, test!.signature)).toBe(true);
    });

    it('resends a failed event from the first try', async () => {
        const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId, type: 'payment.succeeded' } });
        await prisma.webhookEvent.update({ where: { id: event.id }, data: { status: 'FAILED', attempts: 9, lastError: 'down' } });

        const { body } = await api().post(`/v1/events/${event.id}/resend`).set(auth()).expect(200);
        expect(body.delivery).toMatchObject({ status: 'pending', attempts: 0, lastError: null });

        received.length = 0;
        await app.get(WebhookDeliveryService).deliverDue();
        expect(received.some((r) => JSON.parse(r.body).id === event.id)).toBe(true);

        const { body: after } = await api().get(`/v1/events/${event.id}`).set(auth()).expect(200);
        expect(after.delivery).toMatchObject({ status: 'delivered', attempts: 1, lastStatusCode: 200 });
    });

    it("does not show other merchants' events", async () => {
        const other = await createMerchant(prisma);
        try {
            const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId } });
            await api().get(`/v1/events/${event.id}`).set('Authorization', `Bearer ${other.secretKey}`).expect(404);
            await api().post(`/v1/events/${event.id}/resend`).set('Authorization', `Bearer ${other.secretKey}`).expect(404);
        } finally {
            await deleteMerchant(prisma, other.merchant.id);
        }
    });
});
