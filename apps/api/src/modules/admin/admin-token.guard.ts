import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { type AppConfig, appConfig } from '../../config/index.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Lets in requests with the admin token from ADMIN_TOKEN: `Authorization: Bearer <token>` */
@Injectable()
export class AdminTokenGuard implements CanActivate {
    constructor(@Inject(appConfig.KEY) private readonly config: AppConfig) {}

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
        const [scheme, token] = (request.headers.authorization ?? '').split(' ');

        // Compare digests in constant time, so the answer time does not leak the token
        if (scheme !== 'Bearer' || !token || !timingSafeEqual(digest(token), digest(this.config.adminToken))) {
            throw new UnauthorizedException('Admin token required');
        }

        return true;
    }
}
