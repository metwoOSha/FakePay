import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { toUserJson } from '../auth/auth.service.js';
import { newWebhookSecret } from '../projects/api-keys.js';
import { createProjectRecord, rotateProjectKey, toProjectJson } from '../projects/project-records.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { assertPublicWebhookUrl } from '../webhooks/webhook-target.js';
import type { CreateProjectForUserDto, UpdateProjectDto } from './dto/project.dto.js';

@Injectable()
export class AdminService {
    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    async list() {
        const projects = await this.prismaService.project.findMany({ orderBy: { createdAt: 'asc' } });
        return projects.map(toProjectJson);
    }

    async listUsers() {
        const users = await this.prismaService.user.findMany({
            orderBy: { createdAt: 'asc' },
            include: { _count: { select: { projects: true } } },
        });
        return users.map((user) => ({ ...toUserJson(user), projects: user._count.projects }));
    }

    /** The secret key and webhook secret are in this answer only */
    async create(dto: CreateProjectForUserDto) {
        assertPublicWebhookUrl(dto.webhookUrl, this.config.allowPrivateWebhooks);
        const user = await this.prismaService.user.findUnique({ where: { id: dto.userId } });

        if (!user) {
            throw new NotFoundException(`User ${dto.userId} not found`);
        }

        const { project, secretKey } = await createProjectRecord(this.prismaService, user.id, dto.name, dto.webhookUrl ?? null);
        return { ...toProjectJson(project), secretKey, webhookSecret: project.webhookSecret };
    }

    async update(id: string, dto: UpdateProjectDto) {
        assertPublicWebhookUrl(dto.webhookUrl, this.config.allowPrivateWebhooks);
        await this.get(id);
        const project = await this.prismaService.project.update({ where: { id }, data: { name: dto.name, webhookUrl: dto.webhookUrl } });
        return toProjectJson(project);
    }

    async rotateKey(id: string) {
        await this.get(id);
        const { project, secretKey } = await rotateProjectKey(this.prismaService, id);
        return { ...toProjectJson(project), secretKey };
    }

    /** Webhooks are signed with the new secret from now on; the project must update it on their side */
    async rotateWebhookSecret(id: string) {
        await this.get(id);
        const project = await this.prismaService.project.update({ where: { id }, data: { webhookSecret: newWebhookSecret() } });
        return { ...toProjectJson(project), webhookSecret: project.webhookSecret };
    }

    private async get(id: string) {
        const project = await this.prismaService.project.findUnique({ where: { id } });

        if (!project) {
            throw new NotFoundException(`Project ${id} not found`);
        }

        return project;
    }
}
