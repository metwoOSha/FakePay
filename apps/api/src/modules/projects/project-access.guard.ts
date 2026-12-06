import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import type { UserRequest } from '../../common/guards/session.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ProjectRequest } from './project-key.guard.js';

/**
 * Lets the logged-in user into their own project from the :projectId in the path.
 * Goes after SessionGuard. Someone else's project looks the same as a missing one.
 */
@Injectable()
export class ProjectAccessGuard implements CanActivate {
    constructor(private readonly prismaService: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<UserRequest & ProjectRequest>();
        const projectId = request.params['projectId'];

        const project =
            typeof projectId === 'string'
                ? await this.prismaService.project.findFirst({ where: { id: projectId, userId: request.user.id } })
                : null;

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        request.project = project;
        return true;
    }
}
