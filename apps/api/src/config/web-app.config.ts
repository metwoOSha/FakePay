import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

/** Paths the API answers itself; everything else is a page of the web app */
const API_PREFIXES = ['/api/', '/v1/', '/admin/', '/api-reference'];

const isApiPath = (path: string) => path === '/api' || API_PREFIXES.some((prefix) => path.startsWith(prefix));

/**
 * Serve the built web app (apps/web/dist) from the same address as the API, so the session cookie and
 * the Origin check need nothing extra. Hashed assets are cached for a year, index.html never.
 * Without a build (dev, tests) the API runs alone and Vite serves the pages.
 */
export function serveWebApp(app: NestExpressApplication): void {
    const logger = new Logger('WebApp');
    const dir = resolve(process.env['WEB_DIST_DIR'] ?? join(process.cwd(), '..', 'web', 'dist'));
    const indexHtml = join(dir, 'index.html');

    if (!existsSync(indexHtml)) {
        logger.log(`No web app build in ${dir}: serving the API only`);
        return;
    }

    app.useStaticAssets(dir, {
        index: false,
        setHeaders: (res, path) => {
            if (path.includes(`${join(dir, 'assets')}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
    });

    // Any other GET for a page (/, /login, /checkout/pay_…) gets index.html; React Router takes it from there
    app.use((req: Request, res: Response, next: NextFunction) => {
        if ((req.method !== 'GET' && req.method !== 'HEAD') || isApiPath(req.path) || !req.accepts('html')) return next();

        res.set({
            'Cache-Control': 'no-cache',
            // Checkout and dashboard pages can't be framed by other sites
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
        });
        res.sendFile(indexHtml);
    });

    logger.log(`Serving the web app from ${dir}`);
}
