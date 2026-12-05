import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createUser, deleteUser, paymentBody } from './helpers.js';

const ADMIN = 'Bearer test-admin-token-0123456789abcdef';

describe('Admin API', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let userId: string;

    const api = () => request(app.getHttpServer());

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        userId = (await createUser(prisma)).id;
    });

    afterAll(async () => {
        await deleteUser(prisma, userId);
        await app.close();
    });

    it('wants the admin token', async () => {
        await api().get('/admin/projects').expect(401);
        await api().get('/admin/projects').set('Authorization', 'Bearer wrong').expect(401);
    });

    it('creates a project whose key works right away', async () => {
        const { body } = await api()
            .post('/admin/projects')
            .set('Authorization', ADMIN)
            .send({ userId, name: 'Another Shop', webhookUrl: 'http://localhost:5000/hooks' })
            .expect(201);

        expect(body).toMatchObject({ object: 'project', name: 'Another Shop', webhookUrl: 'http://localhost:5000/hooks' });
        expect(body.secretKey).toMatch(/^sk_test_/);
        expect(body.webhookSecret).toMatch(/^whsec_/);

        await api().post('/v1/payments').set('Authorization', `Bearer ${body.secretKey}`).send(paymentBody).expect(201);

        const { body: list } = await api().get('/admin/projects').set('Authorization', ADMIN).expect(200);
        const listed = list.find((project: { id: string }) => project.id === body.id);
        expect(listed).not.toHaveProperty('secretKey');
        expect(listed).not.toHaveProperty('webhookSecret');
    });

    it('wants an existing owner', async () => {
        await api().post('/admin/projects').set('Authorization', ADMIN).send({ userId: 'usr_nope', name: 'Lost Shop' }).expect(404);
    });

    it('rotates the key: the old one stops working', async () => {
        const { body } = await api()
            .post('/admin/projects')
            .set('Authorization', ADMIN)
            .send({ userId, name: 'Rotating Shop' })
            .expect(201);

        const { body: rotated } = await api().post(`/admin/projects/${body.id}/rotate-key`).set('Authorization', ADMIN).expect(200);

        await api().get('/v1/project').set('Authorization', `Bearer ${body.secretKey}`).expect(401);
        await api().get('/v1/project').set('Authorization', `Bearer ${rotated.secretKey}`).expect(200);
    });

    it('changes the webhook URL and the webhook secret', async () => {
        const { body } = await api().post('/admin/projects').set('Authorization', ADMIN).send({ userId, name: 'Hooked Shop' }).expect(201);

        const { body: updated } = await api()
            .patch(`/admin/projects/${body.id}`)
            .set('Authorization', ADMIN)
            .send({ webhookUrl: 'https://shop.example.com/hooks' })
            .expect(200);
        expect(updated.webhookUrl).toBe('https://shop.example.com/hooks');

        const { body: rotated } = await api()
            .post(`/admin/projects/${body.id}/rotate-webhook-secret`)
            .set('Authorization', ADMIN)
            .expect(200);
        expect(rotated.webhookSecret).not.toBe(body.webhookSecret);

        await api().patch(`/admin/projects/${body.id}`).set('Authorization', ADMIN).send({ webhookUrl: 'not a url' }).expect(400);
        await api().patch('/admin/projects/proj_nope').set('Authorization', ADMIN).send({ name: 'x' }).expect(404);
    });

    it('lists users with how many projects they have', async () => {
        await api().get('/admin/users').expect(401);

        await api().post('/admin/projects').set('Authorization', ADMIN).send({ userId, name: 'Counted' }).expect(201);
        const { body } = await api().get('/admin/users').set('Authorization', ADMIN).expect(200);

        const user = body.find((item: { id: string }) => item.id === userId);
        expect(user).toMatchObject({ object: 'user', projects: expect.any(Number) });
        expect(user.projects).toBeGreaterThan(0);
        expect(user).not.toHaveProperty('passwordHash');
    });
});
