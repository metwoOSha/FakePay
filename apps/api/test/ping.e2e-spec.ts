import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from './helpers.js';

describe('Ping', () => {
    let app: INestApplication;

    beforeAll(async () => {
        app = await createApp();
    });

    afterAll(async () => {
        await app.close();
    });

    it('answers alive', async () => {
        const { body } = await request(app.getHttpServer()).get('/api/ping').expect(200);
        expect(body).toEqual({ status: 'alive' });
    });
});
