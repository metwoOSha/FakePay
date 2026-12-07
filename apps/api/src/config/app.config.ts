import { ConfigType, registerAs } from '@nestjs/config';
import { NodeEnv } from './env.validation.js';

export const appConfig = registerAs('app', () => ({
    nodeEnv: (process.env.NODE_ENV ?? NodeEnv.Development) as NodeEnv,
    port: Number(process.env.PORT ?? 4000),
    /** Where people reach FakePay in the browser, without a trailing slash */
    publicUrl: (process.env.PUBLIC_URL ?? 'http://localhost:4000').replace(/\/+$/, ''),
    adminToken: process.env.ADMIN_TOKEN as string,
    authRateLimit: Number(process.env.AUTH_RATE_LIMIT ?? 10),
    trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 1),
    /** Webhooks to localhost and private networks: fine while developing, never on a public server */
    allowPrivateWebhooks: (process.env.NODE_ENV ?? NodeEnv.Development) !== NodeEnv.Production,
}));

export type AppConfig = ConfigType<typeof appConfig>;
