import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { newId } from '../src/common/utils/ids.js';
import { createProjectRecord } from '../src/modules/projects/project-records.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** The whole app, as main.ts sets it up, on the test database */
export async function createApp(): Promise<INestApplication> {
    if (!process.env['DATABASE_URL']?.includes('_test')) {
        throw new Error('Refusing to run: DATABASE_URL is not a test database');
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    return app;
}

/** A user with an unused email, made straight in the database */
export async function createUser(prisma: PrismaService, password = 'tickets-2026') {
    return prisma.user.create({
        data: { id: newId('usr'), email: `user-${randomUUID()}@example.com`, passwordHash: await argon2.hash(password) },
    });
}

/** A fresh user, logged in: the agent keeps the session cookie like a browser */
export async function logIn(app: INestApplication, prisma: PrismaService) {
    const user = await createUser(prisma);
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ email: user.email, password: 'tickets-2026' }).expect(200);
    return { user, agent };
}

/** A project of a fresh user, with fresh keys; returns the plain secret key, as the create script prints it */
export async function createProject(prisma: PrismaService, webhookUrl: string | null = null) {
    const user = await createUser(prisma);
    return { ...(await createProjectRecord(prisma, user.id, 'Test Cinema', webhookUrl)), user };
}

/** Remove a project, everything it owns and its user */
export async function deleteProject(prisma: PrismaService, projectId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return;

    await prisma.webhookEvent.deleteMany({ where: { projectId } });
    await prisma.payment.deleteMany({ where: { projectId } });
    await prisma.project.delete({ where: { id: projectId } });
    await deleteUser(prisma, project.userId);
}

/** Remove a user with their projects, sessions and reset links */
export async function deleteUser(prisma: PrismaService, userId: string) {
    const projects = await prisma.project.findMany({ where: { userId }, select: { id: true } });
    const projectId = { in: projects.map((project) => project.id) };

    await prisma.webhookEvent.deleteMany({ where: { projectId } });
    await prisma.payment.deleteMany({ where: { projectId } });
    await prisma.project.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
}

export const paymentBody = {
    amount: 45000,
    currency: 'UAH',
    orderReference: '5D3E0A9B',
    description: 'Arrival, 2 tickets',
    successUrl: 'http://localhost:3000/orders/1?paid=1',
    cancelUrl: 'http://localhost:3000/orders/1',
};

export const goodCard = { number: '4242 4242 4242 4242', expiry: '12 / 34', cvc: '123', name: 'Dmytro D' };

/** The buyer pays a payment with a good card on the checkout page */
export async function pay(app: INestApplication, paymentId: string) {
    await request(app.getHttpServer()).post(`/checkout/${paymentId}`).type('form').send(goodCard).expect(303);
}
