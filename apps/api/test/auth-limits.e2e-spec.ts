import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from './helpers.js';

describe('Auth limits', () => {
    let app: INestApplication;

    const api = () => request(app.getHttpServer());
    const wrongLogin = { email: 'nobody@example.com', password: 'wrong-password' };

    beforeAll(async () => {
        vi.stubEnv('AUTH_RATE_LIMIT', '3');
        app = await createApp();
    });

    afterAll(async () => {
        vi.unstubAllEnvs();
        await app.close();
    });

    it('stops log in attempts after the limit', async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
            await api().post('/api/auth/login').send(wrongLogin).expect(401);
        }

        const { headers } = await api().post('/api/auth/login').send(wrongLogin).expect(429);
        expect(Number(headers['retry-after-auth'])).toBeGreaterThan(0);
    });

    it('counts each endpoint on its own and never limits checking the login', async () => {
        await api().post('/api/auth/forgot-password').send({ email: wrongLogin.email }).expect(204);

        for (let attempt = 0; attempt < 5; attempt++) {
            await api().get('/api/auth/me').expect(401);
        }
    });
});
