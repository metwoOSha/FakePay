import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { Project } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { hashKey } from './api-keys.js';

export type ProjectRequest = Request & { project: Project };

/** Lets in requests with a valid secret key: `Authorization: Bearer sk_test_…` */
@Injectable()
export class ProjectKeyGuard implements CanActivate {
    constructor(private readonly prismaService: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<ProjectRequest>();
        const [scheme, key] = (request.headers.authorization ?? '').split(' ');

        if (scheme !== 'Bearer' || !key?.startsWith('sk_test_')) {
            throw new UnauthorizedException('Send your secret key: Authorization: Bearer sk_test_…');
        }

        const project = await this.prismaService.project.findUnique({ where: { apiKeyHash: hashKey(key) } });

        if (!project) {
            throw new UnauthorizedException('Invalid API key');
        }

        request.project = project;
        return true;
    }
}
