import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { User } from '../src/generated/prisma/client.js';
import { WebhookDeliveryService } from '../src/modules/webhooks/webhook-delivery.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createApp, deleteUser, logIn } from './helpers.js';

/** On a public server webhooks never go inside its own network */
describe('Webhook addresses in production', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let user: User;
    let agent: ReturnType<typeof request.agent>;
    let projectId: string;

    beforeAll(async () => {
        vi.stubEnv('NODE_ENV', 'production');
        app = await createApp();
        prisma = app.get(PrismaService);
        ({ user, agent } = await logIn(app, prisma));
        ({ id: projectId } = (await agent.post('/api/projects').send({ name: 'Ticketember' }).expect(201)).body);
    });

    afterAll(async () => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
        await deleteUser(prisma, user.id);
        await app.close();
    });

    it('turns down localhost and private IPs when they are saved', async () => {
        for (const webhookUrl of ['http://localhost:3000/hook', 'http://10.0.0.5/hook', 'http://169.254.169.254/latest']) {
            const { body } = await agent.patch(`/api/projects/${projectId}`).send({ webhookUrl }).expect(400);
            expect(body.message).toContain('use a public address');
        }

        await agent.post('/api/projects').send({ name: 'Other', webhookUrl: 'http://127.0.0.1/hook' }).expect(400);
        await agent.patch(`/api/projects/${projectId}`).send({ webhookUrl: 'https://webhook.site/1' }).expect(200);
    });

    it('does not send to a name that points inside the network, and gives up at once', async () => {
        // Saved before the check existed, or a public-looking name that resolves to a private address
        await prisma.project.update({ where: { id: projectId }, data: { webhookUrl: 'http://localhost:4000/api/health' } });
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        const { body: event } = await agent.post(`/api/projects/${projectId}/webhooks/test`).expect(201);
        await app.get(WebhookDeliveryService).deliverDue();

        const saved = await prisma.webhookEvent.findUniqueOrThrow({ where: { id: event.id } });
        expect(saved).toMatchObject({ status: 'FAILED', lastError: 'The webhook URL points to a private network address' });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
