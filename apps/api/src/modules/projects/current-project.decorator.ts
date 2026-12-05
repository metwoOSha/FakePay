import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { ProjectRequest } from './project-key.guard.js';

/** The project whose API key made the request */
export const CurrentProject = createParamDecorator((_data: unknown, context: ExecutionContext) => {
    return context.switchToHttp().getRequest<ProjectRequest>().project;
});
