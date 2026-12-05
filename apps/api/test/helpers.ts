import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { createMerchantRecord } from '../src/modules/merchants/merchant-records.js';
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

/** A merchant with fresh keys; returns the plain secret key, as the create script prints it */
export async function createMerchant(prisma: PrismaService, webhookUrl: string | null = null) {
    return createMerchantRecord(prisma, 'Test Cinema', webhookUrl);
}

/** Remove a merchant and everything it owns */
export async function deleteMerchant(prisma: PrismaService, merchantId: string) {
    await prisma.webhookEvent.deleteMany({ where: { merchantId } });
    await prisma.payment.deleteMany({ where: { merchantId } });
    await prisma.merchant.delete({ where: { id: merchantId } });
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
