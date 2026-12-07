import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { Project, User } from '../../generated/prisma/client.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { assertPublicWebhookUrl } from '../webhooks/webhook-target.js';
import { newWebhookSecret } from './api-keys.js';
import type { CreateProjectDto, UpdateProjectDto } from './dto/project.dto.js';
import { createProjectRecord, rotateProjectKey, toProjectJson } from './project-records.js';

const MAX_PROJECTS = 20;

/** Projects of the logged-in user, for the dashboard */
@Injectable()
export class ProjectsService {
    constructor(
        private readonly prismaService: PrismaService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    async list(user: User) {
        const projects = await this.prismaService.project.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } });
        return projects.map(toProjectJson);
    }

    /** The secret key is in this answer only; the dashboard shows it once */
    async create(user: User, dto: CreateProjectDto) {
        assertPublicWebhookUrl(dto.webhookUrl, this.config.allowPrivateWebhooks);
        const count = await this.prismaService.project.count({ where: { userId: user.id } });

        if (count >= MAX_PROJECTS) {
            throw new ConflictException(`You can have at most ${MAX_PROJECTS} projects`);
        }

        const { project, secretKey } = await createProjectRecord(this.prismaService, user.id, dto.name, dto.webhookUrl ?? null);
        return { ...toProjectJson(project), secretKey, webhookSecret: project.webhookSecret };
    }

    /** The owner sees the webhook secret: they need it to check signatures */
    get(project: Project) {
        return { ...toProjectJson(project), webhookSecret: project.webhookSecret };
    }

    async update(project: Project, dto: UpdateProjectDto) {
        assertPublicWebhookUrl(dto.webhookUrl, this.config.allowPrivateWebhooks);
        const updated = await this.prismaService.project.update({
            where: { id: project.id },
            data: { name: dto.name, webhookUrl: dto.webhookUrl },
        });
        return this.get(updated);
    }

    async rotateKey(project: Project) {
        const { project: updated, secretKey } = await rotateProjectKey(this.prismaService, project.id);
        return { ...this.get(updated), secretKey };
    }

    async rotateWebhookSecret(project: Project) {
        const updated = await this.prismaService.project.update({ where: { id: project.id }, data: { webhookSecret: newWebhookSecret() } });
        return this.get(updated);
    }
}
