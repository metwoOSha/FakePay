import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../../generated/prisma/client.js';
import { AuthService } from '../../modules/auth/auth.service.js';
import { SESSION_COOKIE } from '../../modules/auth/session-cookie.js';
import { readCookie } from '../utils/cookies.js';

export type UserRequest = Request & { user: User };

/** Lets in a logged-in browser: the fp_session cookie points to a live session */
@Injectable()
export class SessionGuard implements CanActivate {
    constructor(private readonly authService: AuthService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<UserRequest>();
        const token = readCookie(request.headers.cookie, SESSION_COOKIE);
        const user = token ? await this.authService.findUserBySession(token) : null;

        if (!user) {
            throw new UnauthorizedException('Log in first');
        }

        request.user = user;
        return true;
    }
}
