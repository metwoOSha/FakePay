import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, deleteUser } from './helpers.js';

describe('Auth', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    const email = `auth-${Date.now()}@example.com`;
    const password = 'tickets-2026';

    const api = () => request(app.getHttpServer());

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
    });

    afterAll(async () => {
        const user = await prisma.user.findUnique({ where: { email } });
        if (user) await deleteUser(prisma, user.id);
        await app.close();
    });

    it('signs up and is logged in right away', async () => {
        const agent = request.agent(app.getHttpServer());
        const { body, headers } = await agent
            .post('/api/auth/signup')
            .send({ email: ` ${email.toUpperCase()} `, password })
            .expect(201);

        expect(body).toMatchObject({ object: 'user', email });
        expect(body).not.toHaveProperty('passwordHash');
        expect(String(headers['set-cookie'])).toMatch(/fp_session=.+; Max-Age=\d+; Path=\/; .*HttpOnly; SameSite=Lax/);

        const { body: me } = await agent.get('/api/auth/me').expect(200);
        expect(me.email).toBe(email);
    });

    it('stores a hash, not the password, and only a hash of the session token', async () => {
        const user = await prisma.user.findUniqueOrThrow({ where: { email }, include: { sessions: true } });

        expect(user.passwordHash).toMatch(/^\$argon2id\$/);
        expect(user.sessions[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('turns down a taken email and a short password', async () => {
        await api().post('/api/auth/signup').send({ email, password }).expect(409);
        await api().post('/api/auth/signup').send({ email: 'other@example.com', password: 'short' }).expect(400);
        await api().post('/api/auth/signup').send({ email: 'not an email', password }).expect(400);
    });

    it('logs in, and gives the same answer for a wrong email and a wrong password', async () => {
        await api().post('/api/auth/login').send({ email, password }).expect(200);

        const wrongPassword = await api().post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);
        const wrongEmail = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password }).expect(401);
        expect(wrongPassword.body.message).toBe(wrongEmail.body.message);
    });

    it('logs out: the old cookie stops working', async () => {
        const agent = request.agent(app.getHttpServer());
        await agent.post('/api/auth/login').send({ email, password }).expect(200);
        await agent.post('/api/auth/logout').expect(204);
        await agent.get('/api/auth/me').expect(401);
    });

    it('wants a live session', async () => {
        await api().get('/api/auth/me').expect(401);
        await api().get('/api/auth/me').set('Cookie', 'fp_session=made-up').expect(401);

        const agent = request.agent(app.getHttpServer());
        await agent.post('/api/auth/login').send({ email, password }).expect(200);
        const user = await prisma.user.findUniqueOrThrow({ where: { email } });
        await prisma.session.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
        await agent.get('/api/auth/me').expect(401);
    });

    it('tells the site who is logged in, and null for a visitor without a 401', async () => {
        const { body: visitor } = await api().get('/api/auth/session').expect(200);
        expect(visitor).toEqual({ user: null });
        await api().get('/api/auth/session').set('Cookie', 'fp_session=made-up').expect(200, { user: null });

        const agent = request.agent(app.getHttpServer());
        await agent.post('/api/auth/login').send({ email, password }).expect(200);
        const { body } = await agent.get('/api/auth/session').expect(200);
        expect(body.user).toMatchObject({ email });
        expect(body.user).not.toHaveProperty('passwordHash');
    });

    it('turns down forms from other sites', async () => {
        await api().post('/api/auth/login').set('Origin', 'https://evil.example.com').send({ email, password }).expect(403);
    });
});
