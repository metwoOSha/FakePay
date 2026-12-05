import type { INestApplication } from '@nestjs/common';
import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { MAX_ATTEMPTS } from '../src/modules/webhooks/backoff.js';
import { verifySignature } from '../src/modules/webhooks/signature.js';
import { WebhookDeliveryService } from '../src/modules/webhooks/webhook-delivery.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createMerchant, deleteMerchant, goodCard, paymentBody } from './helpers.js';

type Received = { headers: IncomingHttpHeaders; body: string };

describe('Webhooks', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let delivery: WebhookDeliveryService;
    let server: Server;
    let merchantId: string;
    let webhookSecret: string;
    let key: string;

    /** The merchant's endpoint: records every call and answers with `nextStatus` */
    const received: Received[] = [];
    let nextStatus = 200;

    const api = () => request(app.getHttpServer());

    beforeAll(async () => {
        server = createServer((req, res) => {
            let body = '';
            req.on('data', (chunk: Buffer) => (body += chunk.toString()));
            req.on('end', () => {
                received.push({ headers: req.headers, body });
                res.writeHead(nextStatus).end();
            });
        });
        await new Promise<void>((resolve) => server.listen(0, resolve));
        const { port } = server.address() as AddressInfo;

        app = await createApp();
        prisma = app.get(PrismaService);
        delivery = app.get(WebhookDeliveryService);

        const merchant = await createMerchant(prisma, `http://127.0.0.1:${port}/payments/webhook`);
        key = merchant.secretKey;
        merchantId = merchant.merchant.id;
        webhookSecret = merchant.merchant.webhookSecret;
    });

    afterAll(async () => {
        await deleteMerchant(prisma, merchantId);
        await app.close();
        await new Promise((resolve) => server.close(resolve));
    });

    beforeEach(async () => {
        received.length = 0;
        nextStatus = 200;
        // Only this file's events: other files' events have no reachable URL
        await prisma.webhookEvent.updateMany({ where: { merchantId: { not: merchantId }, status: 'PENDING' }, data: { status: 'FAILED' } });
    });

    async function paidPayment() {
        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);
        return body.id as string;
    }

    it('sends a signed payment.succeeded the merchant can verify', async () => {
        const id = await paidPayment();

        await delivery.deliverDue();

        expect(received).toHaveLength(1);
        const [{ headers, body }] = received;
        const event = JSON.parse(body);

        expect(event).toMatchObject({ object: 'event', type: 'payment.succeeded', data: { payment: { id, status: 'succeeded' } } });
        expect(headers['fakepay-event-id']).toBe(event.id);
        expect(verifySignature(webhookSecret, body, String(headers['fakepay-signature']))).toBe(true);

        const stored = await prisma.webhookEvent.findUniqueOrThrow({ where: { id: event.id } });
        expect(stored).toMatchObject({ status: 'DELIVERED', attempts: 1, lastStatusCode: 200 });
    });

    it('retries later when the merchant answers with an error', async () => {
        await paidPayment();
        nextStatus = 500;

        await delivery.deliverDue();

        const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId }, orderBy: { createdAt: 'desc' } });
        expect(event).toMatchObject({ status: 'PENDING', attempts: 1, lastStatusCode: 500 });
        expect(event.nextAttemptAt.getTime()).toBeGreaterThan(Date.now() + 5_000);

        // Not due yet: nothing is sent
        await delivery.deliverDue();
        expect(received).toHaveLength(1);

        // Time passes, the merchant is back
        nextStatus = 200;
        await prisma.webhookEvent.update({ where: { id: event.id }, data: { nextAttemptAt: new Date(Date.now() - 1000) } });
        await delivery.deliverDue();

        expect(received).toHaveLength(2);
        expect(received[0].body).toBe(received[1].body);
        expect(await prisma.webhookEvent.findUniqueOrThrow({ where: { id: event.id } })).toMatchObject({
            status: 'DELIVERED',
            attempts: 2,
        });
    });

    it('gives up after the last retry', async () => {
        await paidPayment();
        const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId }, orderBy: { createdAt: 'desc' } });
        await prisma.webhookEvent.update({ where: { id: event.id }, data: { attempts: MAX_ATTEMPTS - 1 } });
        nextStatus = 503;

        await delivery.deliverDue();

        expect(await prisma.webhookEvent.findUniqueOrThrow({ where: { id: event.id } })).toMatchObject({
            status: 'FAILED',
            attempts: MAX_ATTEMPTS,
            lastStatusCode: 503,
        });
    });

    it('sends each event once even when two delivery loops run at the same time', async () => {
        await paidPayment();
        await paidPayment();

        await Promise.all([delivery.deliverDue(), delivery.deliverDue()]);

        expect(received).toHaveLength(2);
        expect(new Set(received.map((r) => r.headers['fakepay-event-id'])).size).toBe(2);
    });

    it('marks events failed when the merchant has no webhook URL', async () => {
        const { merchant, secretKey } = await createMerchant(prisma, null);
        try {
            const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${secretKey}`).send(paymentBody).expect(201);
            await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);

            await delivery.deliverDue();

            const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId: merchant.id } });
            expect(event).toMatchObject({ status: 'FAILED', lastError: 'The merchant has no webhook URL' });
        } finally {
            await deleteMerchant(prisma, merchant.id);
        }
    });
});
