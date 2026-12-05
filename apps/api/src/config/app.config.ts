import { ConfigType, registerAs } from '@nestjs/config';
import { NodeEnv } from './env.validation.js';

export const appConfig = registerAs('app', () => ({
    nodeEnv: (process.env.NODE_ENV ?? NodeEnv.Development) as NodeEnv,
    port: Number(process.env.PORT ?? 4000),
    /** Where people reach FakePay in the browser, without a trailing slash */
    publicUrl: (process.env.PUBLIC_URL ?? 'http://localhost:4000').replace(/\/+$/, ''),
    adminToken: process.env.ADMIN_TOKEN as string,
    sessionSecret: process.env.SESSION_SECRET as string,
    authRateLimit: Number(process.env.AUTH_RATE_LIMIT ?? 10),
}));

export type AppConfig = ConfigType<typeof appConfig>;
