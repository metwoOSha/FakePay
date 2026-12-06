import { Injectable } from '@nestjs/common';
import type { Project } from '../../generated/prisma/client.js';
import { toProjectJson } from '../projects/project-records.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AccountService {
    constructor(private readonly prismaService: PrismaService) {}

    get(project: Project) {
        return toProjectJson(project);
    }

    async setWebhookUrl(project: Project, webhookUrl: string | null) {
        const updated = await this.prismaService.project.update({ where: { id: project.id }, data: { webhookUrl } });
        return toProjectJson(updated);
    }
}
