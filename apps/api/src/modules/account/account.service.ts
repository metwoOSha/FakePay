import { Inject, Injectable } from '@nestjs/common';
import type { Project } from '../../generated/prisma/client.js';
import { toProjectJson } from '../projects/project-records.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { assertPublicWebhookUrl } from '../webhooks/webhook-target.js';

@Injectable()
export class AccountService {
    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    get(project: Project) {
        return toProjectJson(project);
    }

    async setWebhookUrl(project: Project, webhookUrl: string | null) {
        assertPublicWebhookUrl(webhookUrl, this.config.allowPrivateWebhooks);
        const updated = await this.prismaService.project.update({ where: { id: project.id }, data: { webhookUrl } });
        return toProjectJson(updated);
    }
}
