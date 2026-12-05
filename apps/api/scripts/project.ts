/**
 * Manage projects (apps that take payments through FakePay).
 *
 *   npm run project -- create --email you@example.com --name Ticketember --webhook-url http://localhost:3001/payments/webhook
 *   npm run project -- set-webhook --id proj_… --url https://…/payments/webhook
 *   npm run project -- rotate-key --id proj_…
 *   npm run project -- list
 *
 * The same can be done over HTTP with the admin API (see README). This script works straight
 * on the database, for the first project or when the server is not running. The account (--email)
 * must exist: sign up first.
 * The secret key and webhook secret are printed once. Only a hash of the key is stored.
 */
import 'dotenv/config';
import { parseArgs } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { createProjectRecord, rotateProjectKey } from '../src/modules/projects/project-records.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }) });

const [command, ...rest] = process.argv.slice(2);
const { values } = parseArgs({
    args: rest,
    options: {
        email: { type: 'string' },
        name: { type: 'string' },
        'webhook-url': { type: 'string' },
        id: { type: 'string' },
        url: { type: 'string' },
    },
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
            if (!values.email || !values.name) throw new Error('Pass --email and --name');

            const user = await prisma.user.findUnique({ where: { email: values.email.trim().toLowerCase() } });
            if (!user) throw new Error(`No account with ${values.email}. Sign up first.`);

            const { project, secretKey } = await createProjectRecord(prisma, user.id, values.name, checkUrl(values['webhook-url']) ?? null);

            console.log(`Project created: ${project.name} (${project.id})\n`);
            console.log('Put these into the project app .env. They are shown only once:\n');
            console.log(`FAKEPAY_SECRET_KEY=${secretKey}`);
            console.log(`FAKEPAY_WEBHOOK_SECRET=${project.webhookSecret}`);
            console.log(`\nWebhook URL: ${project.webhookUrl ?? 'not set, add it with set-webhook'}`);
            return;
        }

        case 'set-webhook': {
            if (!values.id || !values.url) throw new Error('Pass --id and --url');

            const project = await prisma.project.update({ where: { id: values.id }, data: { webhookUrl: checkUrl(values.url) } });
            console.log(`Webhook URL of ${project.name} is now ${project.webhookUrl}`);
            return;
        }

        case 'rotate-key': {
            if (!values.id) throw new Error('Pass --id');

            const { project, secretKey } = await rotateProjectKey(prisma, values.id);
            console.log(`New secret key for ${project.name}. The old one no longer works:\n`);
            console.log(`FAKEPAY_SECRET_KEY=${secretKey}`);
            return;
        }

        case 'list': {
            const projects = await prisma.project.findMany({ orderBy: { createdAt: 'asc' } });
            console.table(projects.map((m) => ({ id: m.id, name: m.name, key: m.apiKeyPrefix, webhookUrl: m.webhookUrl ?? '-' })));
            return;
        }

        default:
            throw new Error(
                'Commands: create --email <email> --name <name> [--webhook-url <url>] | set-webhook --id <id> --url <url> | rotate-key --id <id> | list'
            );
    }
}

main()
    .catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
