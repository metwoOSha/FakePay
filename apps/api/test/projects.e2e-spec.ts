import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { User } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, deleteUser, logIn, paymentBody } from './helpers.js';

describe('Projects (dashboard)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let user: User;
    let other: User;
    let agent: ReturnType<typeof request.agent>;
    let otherAgent: ReturnType<typeof request.agent>;

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        ({ user, agent } = await logIn(app, prisma));
        ({ user: other, agent: otherAgent } = await logIn(app, prisma));
    });

    afterAll(async () => {
        await deleteUser(prisma, user.id);
        await deleteUser(prisma, other.id);
        await app.close();
    });

    it('wants a login', async () => {
        await request(app.getHttpServer()).get('/api/projects').expect(401);
    });

    it('starts with no projects', async () => {
        const { body } = await agent.get('/api/projects').expect(200);
        expect(body).toEqual([]);
    });

    it('creates a project and shows its secret key once', async () => {
        const { body } = await agent.post('/api/projects').send({ name: 'Ticketember' }).expect(201);

        expect(body).toMatchObject({ object: 'project', name: 'Ticketember', webhookUrl: null });
        expect(body.secretKey).toMatch(/^sk_test_/);
        expect(body.webhookSecret).toMatch(/^whsec_/);

        // The key works with the API, and is never shown again
        await request(app.getHttpServer()).get('/v1/payments').set('Authorization', `Bearer ${body.secretKey}`).expect(200);

        const { body: list } = await agent.get('/api/projects').expect(200);
        expect(list).toHaveLength(1);
        expect(list[0]).not.toHaveProperty('secretKey');
        expect(list[0]).not.toHaveProperty('webhookSecret');

        const { body: one } = await agent.get(`/api/projects/${body.id}`).expect(200);
        expect(one).not.toHaveProperty('secretKey');
        expect(one.webhookSecret).toBe(body.webhookSecret);
    });

    it('turns down a missing name and a bad webhook URL', async () => {
        const { body } = await agent.post('/api/projects').send({ name: '' }).expect(400);
        expect(body.message).toContain('Name: 1 to 100 characters');

        await agent.post('/api/projects').send({ name: 'Shop', webhookUrl: 'not a url' }).expect(400);
    });

    it('renames, sets and turns off the webhook URL', async () => {
        const { body: project } = await agent.post('/api/projects').send({ name: 'WarmHeart' }).expect(201);

        const { body: renamed } = await agent
            .patch(`/api/projects/${project.id}`)
            .send({ name: 'Warm Heart', webhookUrl: 'https://api.example.com/webhook' })
            .expect(200);
        expect(renamed).toMatchObject({ name: 'Warm Heart', webhookUrl: 'https://api.example.com/webhook' });

        const { body: off } = await agent.patch(`/api/projects/${project.id}`).send({ webhookUrl: null }).expect(200);
        expect(off).toMatchObject({ name: 'Warm Heart', webhookUrl: null });
    });

    it('rotates the key: the old one stops working at once', async () => {
        const { body: project } = await agent.post('/api/projects').send({ name: 'Rotate' }).expect(201);
        const { body: rotated } = await agent.post(`/api/projects/${project.id}/rotate-key`).expect(200);

        expect(rotated.secretKey).not.toBe(project.secretKey);
        await request(app.getHttpServer())
            .post('/v1/payments')
            .set('Authorization', `Bearer ${project.secretKey}`)
            .send(paymentBody)
            .expect(401);
        await request(app.getHttpServer())
            .post('/v1/payments')
            .set('Authorization', `Bearer ${rotated.secretKey}`)
            .send(paymentBody)
            .expect(201);

        const { body: secret } = await agent.post(`/api/projects/${project.id}/rotate-webhook-secret`).expect(200);
        expect(secret.webhookSecret).not.toBe(project.webhookSecret);
    });

    it("hides other users' projects", async () => {
        const { body: project } = await agent.post('/api/projects').send({ name: 'Mine' }).expect(201);

        await otherAgent.get(`/api/projects/${project.id}`).expect(404);
        await otherAgent.patch(`/api/projects/${project.id}`).send({ name: 'Theirs' }).expect(404);
        await otherAgent.post(`/api/projects/${project.id}/rotate-key`).expect(404);

        const { body: list } = await otherAgent.get('/api/projects').expect(200);
        expect(list).toEqual([]);
    });
});
