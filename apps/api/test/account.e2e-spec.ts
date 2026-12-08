import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { User } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createUser, deleteUser, logIn } from './helpers.js';

const PASSWORD = 'tickets-2026';

describe('Account', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let user: User;
    let agent: ReturnType<typeof request.agent>;
    const others: string[] = [];

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        ({ user, agent } = await logIn(app, prisma));
    });

    afterAll(async () => {
        await deleteUser(prisma, user.id);
        for (const id of others) await deleteUser(prisma, id);
        await app.close();
    });

    it('sets and clears the name', async () => {
        const { body } = await agent.patch('/api/auth/profile').send({ name: '  Dmytro  ' }).expect(200);
        expect(body).toMatchObject({ email: user.email, name: 'Dmytro' });
        expect((await agent.get('/api/auth/me').expect(200)).body.name).toBe('Dmytro');

        const { body: cleared } = await agent.patch('/api/auth/profile').send({ name: '' }).expect(200);
        expect(cleared.name).toBeNull();

        await agent
            .patch('/api/auth/profile')
            .send({ name: 'x'.repeat(81) })
            .expect(400);
        await request(app.getHttpServer()).patch('/api/auth/profile').send({ name: 'Nobody' }).expect(401);
    });

    it('changes the email only with the current password, and never to a taken one', async () => {
        const { body: wrong } = await agent.patch('/api/auth/email').send({ email: 'new@example.com', password: 'not-it-1' }).expect(400);
        expect(wrong.message).toBe('The current password is wrong');

        const taken = await createUser(prisma);
        others.push(taken.id);
        const { body: conflict } = await agent.patch('/api/auth/email').send({ email: taken.email, password: PASSWORD }).expect(409);
        expect(conflict.message).toBe('This email already has an account');

        const email = `moved-${Date.now()}@example.com`;
        const { body } = await agent
            .patch('/api/auth/email')
            .send({ email: `  ${email.toUpperCase()} `, password: PASSWORD })
            .expect(200);
        expect(body.email).toBe(email);

        await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
    });

    it('changes the password and logs out every other browser, this one stays in', async () => {
        const { email } = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        const other = request.agent(app.getHttpServer());
        await other.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);

        await agent.patch('/api/auth/password').send({ currentPassword: 'not-it-1', newPassword: 'new-password-1' }).expect(400);
        await agent.patch('/api/auth/password').send({ currentPassword: PASSWORD, newPassword: 'short' }).expect(400);
        await agent.patch('/api/auth/password').send({ currentPassword: PASSWORD, newPassword: 'new-password-1' }).expect(204);

        await agent.get('/api/auth/me').expect(200);
        await other.get('/api/auth/me').expect(401);
        await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'new-password-1' }).expect(200);
        await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: PASSWORD }).expect(401);
    });
});
