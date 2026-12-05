import type { Project, PrismaClient } from '../../generated/prisma/client.js';
import { newId } from '../../common/utils/ids.js';
import { hashKey, keyPrefix, newSecretKey, newWebhookSecret } from './api-keys.js';

/** Shared by the dashboard, the admin API and the CLI script, so all make projects the same way */
export async function createProjectRecord(prisma: PrismaClient, userId: string, name: string, webhookUrl: string | null = null) {
    const secretKey = newSecretKey();
    const project = await prisma.project.create({
        data: {
            id: newId('proj'),
            userId,
            name,
            apiKeyHash: hashKey(secretKey),
            apiKeyPrefix: keyPrefix(secretKey),
            webhookUrl,
            webhookSecret: newWebhookSecret(),
        },
    });

    return { project, secretKey };
}

/** A new secret key; the old one stops working at once */
export async function rotateProjectKey(prisma: PrismaClient, id: string) {
    const secretKey = newSecretKey();
    const project = await prisma.project.update({
        where: { id },
        data: { apiKeyHash: hashKey(secretKey), apiKeyPrefix: keyPrefix(secretKey) },
    });

    return { project, secretKey };
}

/** What can be shown about a project: never the key hash or the webhook secret */
export function toProjectJson(project: Project) {
    return {
        id: project.id,
        object: 'project' as const,
        name: project.name,
        apiKeyPrefix: project.apiKeyPrefix,
        webhookUrl: project.webhookUrl,
        createdAt: project.createdAt.toISOString(),
    };
}
