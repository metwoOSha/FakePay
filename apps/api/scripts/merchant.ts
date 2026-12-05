/**
 * Manage merchants (shops that take payments through FakePay).
 *
 *   npm run merchant -- create --name Ticketember --webhook-url http://localhost:3001/payments/webhook
 *   npm run merchant -- set-webhook --id acct_… --url https://…/payments/webhook
 *   npm run merchant -- rotate-key --id acct_…
 *   npm run merchant -- list
 *
 * The same can be done over HTTP with the admin API (see README). This script works straight
 * on the database, for the first merchant or when the server is not running.
 * The secret key and webhook secret are printed once. Only a hash of the key is stored.
 */
import 'dotenv/config';
import { parseArgs } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { createMerchantRecord, rotateMerchantKey } from '../src/modules/merchants/merchant-records.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }) });

const [command, ...rest] = process.argv.slice(2);
const { values } = parseArgs({
    args: rest,
    options: { name: { type: 'string' }, 'webhook-url': { type: 'string' }, id: { type: 'string' }, url: { type: 'string' } },
});

function checkUrl(url: string | undefined): string | undefined {
    if (url === undefined) return undefined;
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('The webhook URL must start with http:// or https://');
    return url;
}

async function main() {
    switch (command) {
        case 'create': {
            if (!values.name) throw new Error('Pass --name');

            const { merchant, secretKey } = await createMerchantRecord(prisma, values.name, checkUrl(values['webhook-url']) ?? null);

            console.log(`Merchant created: ${merchant.name} (${merchant.id})\n`);
            console.log('Put these into the merchant app .env. They are shown only once:\n');
            console.log(`FAKEPAY_SECRET_KEY=${secretKey}`);
            console.log(`FAKEPAY_WEBHOOK_SECRET=${merchant.webhookSecret}`);
            console.log(`\nWebhook URL: ${merchant.webhookUrl ?? 'not set, add it with set-webhook'}`);
            return;
        }

        case 'set-webhook': {
            if (!values.id || !values.url) throw new Error('Pass --id and --url');

            const merchant = await prisma.merchant.update({ where: { id: values.id }, data: { webhookUrl: checkUrl(values.url) } });
            console.log(`Webhook URL of ${merchant.name} is now ${merchant.webhookUrl}`);
            return;
        }

        case 'rotate-key': {
            if (!values.id) throw new Error('Pass --id');

            const { merchant, secretKey } = await rotateMerchantKey(prisma, values.id);
            console.log(`New secret key for ${merchant.name}. The old one no longer works:\n`);
            console.log(`FAKEPAY_SECRET_KEY=${secretKey}`);
            return;
        }

        case 'list': {
            const merchants = await prisma.merchant.findMany({ orderBy: { createdAt: 'asc' } });
            console.table(merchants.map((m) => ({ id: m.id, name: m.name, key: m.apiKeyPrefix, webhookUrl: m.webhookUrl ?? '-' })));
            return;
        }

        default:
            throw new Error(
                'Commands: create --name <name> [--webhook-url <url>] | set-webhook --id <id> --url <url> | rotate-key --id <id> | list'
            );
    }
}

main()
    .catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
