import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { type AppConfig, appConfig } from '../../config/index.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Changes only from FakePay's own pages. The SameSite cookie already stops other sites;
 * this is a second lock for browsers that send an Origin header.
 */
@Injectable()
export class SameOriginGuard implements CanActivate {
    constructor(@Inject(appConfig.KEY) private readonly config: AppConfig) {}

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
        const origin = request.headers.origin;

        if (!SAFE_METHODS.has(request.method) && origin && origin !== new URL(this.config.publicUrl).origin) {
            throw new ForbiddenException('Requests from other sites are not allowed');
        }

        return true;
    }
}
