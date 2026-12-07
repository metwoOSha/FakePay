import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MailService } from '../src/modules/mail/mail.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, createUser, deleteUser } from './helpers.js';

describe('Password reset', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let user: Awaited<ReturnType<typeof createUser>>;
    let send: ReturnType<typeof vi.spyOn>;

    const api = () => request(app.getHttpServer());

    /** Ask for a reset link and take the token out of the email */
    async function askForLink() {
        send.mockClear();
        await api().post('/api/auth/forgot-password').send({ email: user.email }).expect(204);

        const [mail] = send.mock.calls[0] as [{ to: string; text: string }];
        const token = /reset-password\?token=([\w-]+)/.exec(mail.text)?.[1];
        expect(mail.to).toBe(user.email);
        expect(token).toBeDefined();
        return token as string;
    }

    beforeAll(async () => {
        app = await createApp();
        prisma = app.get(PrismaService);
        send = vi.spyOn(app.get(MailService), 'send').mockResolvedValue();
        user = await createUser(prisma);
    });

    afterAll(async () => {
        await deleteUser(prisma, user.id);
        await app.close();
    });

    it('answers the same for an unknown email and sends nothing', async () => {
        send.mockClear();
        await api().post('/api/auth/forgot-password').send({ email: 'nobody@example.com' }).expect(204);
        expect(send).not.toHaveBeenCalled();
    });

    it('stores only a hash of the token, for 30 minutes', async () => {
        const token = await askForLink();
        const reset = await prisma.passwordReset.findFirstOrThrow({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });

        expect(reset.tokenHash).not.toContain(token);
        expect(reset.expiresAt.getTime() - Date.now()).toBeGreaterThan(29 * 60_000);
        expect(reset.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(30 * 60_000);
    });

    it('sets a new password, logs out other devices and keeps this browser logged in', async () => {
        const other = request.agent(app.getHttpServer());
        await other.post('/api/auth/login').send({ email: user.email, password: 'tickets-2026' }).expect(200);

        const token = await askForLink();
        const agent = request.agent(app.getHttpServer());
        await agent.post('/api/auth/reset-password').send({ token, password: 'new-password-1' }).expect(200);

        await agent.get('/api/auth/me').expect(200);
        await other.get('/api/auth/me').expect(401);
        await api().post('/api/auth/login').send({ email: user.email, password: 'tickets-2026' }).expect(401);
        await api().post('/api/auth/login').send({ email: user.email, password: 'new-password-1' }).expect(200);
    });

    it('works only once', async () => {
        const token = await askForLink();
        await api().post('/api/auth/reset-password').send({ token, password: 'new-password-2' }).expect(200);

        const { body } = await api().post('/api/auth/reset-password').send({ token, password: 'new-password-3' }).expect(400);
        expect(body.message).toMatch(/invalid or has expired/);
    });

    it('stops older links once the password is reset', async () => {
        const older = await askForLink();
        const newer = await askForLink();
        await api().post('/api/auth/reset-password').send({ token: newer, password: 'new-password-4' }).expect(200);

        const { body } = await api().post('/api/auth/reset-password').send({ token: older, password: 'new-password-5' }).expect(400);
        expect(body.message).toMatch(/invalid or has expired/);
    });

    it('says plainly when the email could not be sent', async () => {
        send.mockRejectedValueOnce(new Error('Brevo answered 500'));

        const { body } = await api().post('/api/auth/forgot-password').send({ email: user.email }).expect(503);
        expect(body.message).toBe("Couldn't send the email right now. Try again in a minute.");
    });

    it('turns down an expired link, an unknown token and a short password', async () => {
        const token = await askForLink();
        await prisma.passwordReset.updateMany({
            where: { userId: user.id, usedAt: null },
            data: { expiresAt: new Date(Date.now() - 1000) },
        });

        await api().post('/api/auth/reset-password').send({ token, password: 'new-password-4' }).expect(400);
        await api()
            .post('/api/auth/reset-password')
            .send({ token: 'x'.repeat(43), password: 'new-password-4' })
            .expect(400);

        const fresh = await askForLink();
        await api().post('/api/auth/reset-password').send({ token: fresh, password: 'short' }).expect(400);
    });
});
