import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from './helpers.js';

describe('Health', () => {
    let app: INestApplication;

    beforeAll(async () => {
        app = await createApp();
    });

    afterAll(async () => {
        await app.close();
    });

    it('answers ok when the database is reachable', async () => {
        const { body } = await request(app.getHttpServer()).get('/api/health').expect(200);
        expect(body).toEqual({ status: 'ok' });
    });
});
