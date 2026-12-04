import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createMerchant, deleteMerchant, goodCard, paymentBody } from './helpers.js';

const ADMIN = 'Bearer test-admin-token-0123456789abcdef';

describe('Merchant dashboard', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let merchantId: string;
    let key: string;
    let paidId: string;

    const api = () => request(app.getHttpServer());

    async function login(secretKey = key): Promise<string> {
        const response = await api().post('/dashboard/login').type('form').send({ secretKey }).expect(303);
        expect(response.headers['location']).toBe('/dashboard/payments');
        const cookie = String(response.headers['set-cookie']);
        expect(cookie).toMatch(/fp_session=.*HttpOnly.*SameSite=Strict/);
        return cookie.split(';')[0];
    }

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        const merchant = await createMerchant(prisma);
        key = merchant.secretKey;
        merchantId = merchant.merchant.id;

        const { body } = await api().post('/v1/payments').set('Authorization', `Bearer ${key}`).send(paymentBody).expect(201);
        await api().post(`/checkout/${body.id}`).type('form').send(goodCard).expect(303);
        paidId = body.id;
    });

    afterAll(async () => {
        await deleteMerchant(prisma, merchantId);
        await app.close();
    });

    it('sends visitors without a login to the login page', async () => {
        const response = await api().get('/dashboard/payments').expect(303);
        expect(response.headers['location']).toBe('/dashboard/login');

        await api().get('/dashboard/payments').set('Cookie', `fp_session=${merchantId}.9999999999.forged`).expect(303);
    });

    it('rejects a wrong key', async () => {
        const { text } = await api().post('/dashboard/login').type('form').send({ secretKey: 'sk_test_nope' }).expect(401);
        expect(text).toContain('does not match');
    });

    it('shows payments and a payment with its card attempts and webhooks', async () => {
        const cookie = await login();

        const { text: list } = await api().get('/dashboard/payments').set('Cookie', cookie).expect(200);
        expect(list).toContain(paidId);
        expect(list).toContain('₴450.00');

        const { text: page } = await api().get(`/dashboard/payments/${paidId}`).set('Cookie', cookie).expect(200);
        expect(page).toContain('visa ·· 4242');
        expect(page).toContain('payment.succeeded');
    });

    it('refunds a payment from the dashboard', async () => {
        const cookie = await login();

        const response = await api().post(`/dashboard/payments/${paidId}/refund`).set('Cookie', cookie).expect(303);
        expect(response.headers['location']).toBe(`/dashboard/payments/${paidId}?done=refunded`);
        expect((await prisma.payment.findUniqueOrThrow({ where: { id: paidId } })).status).toBe('REFUNDED');
    });

    it('sends a test webhook and resends an event', async () => {
        const cookie = await login();

        await api().post('/dashboard/webhooks/test').set('Cookie', cookie).expect(303);
        const event = await prisma.webhookEvent.findFirstOrThrow({ where: { merchantId, type: 'webhook.test' } });

        const response = await api()
            .post(`/dashboard/events/${event.id}/resend`)
            .set('Cookie', cookie)
            .type('form')
            .send({ back: 'https://evil.example.com' })
            .expect(303);
        // Only dashboard paths are accepted to come back to
        expect(response.headers['location']).toBe('/dashboard/events?done=resent');

        const { text } = await api().get('/dashboard/events').set('Cookie', cookie).expect(200);
        expect(text).toContain('webhook.test');
    });

    it('saves the webhook URL, and says what is wrong with a bad one', async () => {
        const cookie = await login();

        const { text } = await api()
            .post('/dashboard/settings')
            .set('Cookie', cookie)
            .type('form')
            .send({ webhookUrl: 'nope' })
            .expect(422);
        expect(text).toContain('Enter a full URL');

        await api()
            .post('/dashboard/settings')
            .set('Cookie', cookie)
            .type('form')
            .send({ webhookUrl: 'https://shop.example.com/hooks' })
            .expect(303);
        expect((await prisma.merchant.findUniqueOrThrow({ where: { id: merchantId } })).webhookUrl).toBe('https://shop.example.com/hooks');
    });

    it('refuses forms posted from another site', async () => {
        const cookie = await login();
        await api().post('/dashboard/webhooks/test').set('Cookie', cookie).set('Origin', 'https://evil.example.com').expect(403);
    });

    it('logs out every dashboard when the key is rotated', async () => {
        const cookie = await login();
        await api().get('/dashboard/payments').set('Cookie', cookie).expect(200);

        await api().post(`/admin/merchants/${merchantId}/rotate-key`).set('Authorization', ADMIN).expect(200);

        await api().get('/dashboard/payments').set('Cookie', cookie).expect(303);
    });
});
