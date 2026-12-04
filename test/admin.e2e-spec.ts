import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, deleteMerchant, paymentBody } from './helpers.js';

const ADMIN = 'Bearer test-admin-token-0123456789abcdef';

describe('Admin API', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    const created: string[] = [];

    const api = () => request(app.getHttpServer());

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
    });

    afterAll(async () => {
        for (const id of created) await deleteMerchant(prisma, id);
        await app.close();
    });

    it('wants the admin token', async () => {
        await api().get('/admin/merchants').expect(401);
        await api().get('/admin/merchants').set('Authorization', 'Bearer wrong').expect(401);
    });

    it('creates a merchant whose key works right away', async () => {
        const { body } = await api()
            .post('/admin/merchants')
            .set('Authorization', ADMIN)
            .send({ name: 'Another Shop', webhookUrl: 'http://localhost:5000/hooks' })
            .expect(201);
        created.push(body.id);

        expect(body).toMatchObject({ object: 'merchant', name: 'Another Shop', webhookUrl: 'http://localhost:5000/hooks' });
        expect(body.secretKey).toMatch(/^sk_test_/);
        expect(body.webhookSecret).toMatch(/^whsec_/);

        await api().post('/v1/payments').set('Authorization', `Bearer ${body.secretKey}`).send(paymentBody).expect(201);

        const { body: list } = await api().get('/admin/merchants').set('Authorization', ADMIN).expect(200);
        const listed = list.find((merchant: { id: string }) => merchant.id === body.id);
        expect(listed).not.toHaveProperty('secretKey');
        expect(listed).not.toHaveProperty('webhookSecret');
    });

    it('rotates the key: the old one stops working', async () => {
        const { body } = await api().post('/admin/merchants').set('Authorization', ADMIN).send({ name: 'Rotating Shop' }).expect(201);
        created.push(body.id);

        const { body: rotated } = await api().post(`/admin/merchants/${body.id}/rotate-key`).set('Authorization', ADMIN).expect(200);

        await api().get('/v1/account').set('Authorization', `Bearer ${body.secretKey}`).expect(401);
        await api().get('/v1/account').set('Authorization', `Bearer ${rotated.secretKey}`).expect(200);
    });

    it('changes the webhook URL and the webhook secret', async () => {
        const { body } = await api().post('/admin/merchants').set('Authorization', ADMIN).send({ name: 'Hooked Shop' }).expect(201);
        created.push(body.id);

        const { body: updated } = await api()
            .patch(`/admin/merchants/${body.id}`)
            .set('Authorization', ADMIN)
            .send({ webhookUrl: 'https://shop.example.com/hooks' })
            .expect(200);
        expect(updated.webhookUrl).toBe('https://shop.example.com/hooks');

        const { body: rotated } = await api()
            .post(`/admin/merchants/${body.id}/rotate-webhook-secret`)
            .set('Authorization', ADMIN)
            .expect(200);
        expect(rotated.webhookSecret).not.toBe(body.webhookSecret);

        await api().patch(`/admin/merchants/${body.id}`).set('Authorization', ADMIN).send({ webhookUrl: 'not a url' }).expect(400);
        await api().patch('/admin/merchants/acct_nope').set('Authorization', ADMIN).send({ name: 'x' }).expect(404);
    });
});
