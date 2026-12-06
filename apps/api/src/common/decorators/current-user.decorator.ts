import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserRequest } from '../guards/session.guard.js';

/** The logged-in user, put on the request by SessionGuard */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
    return context.switchToHttp().getRequest<UserRequest>().user;
});
