import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { AppConfig, serveWebApp, setupSwagger } from './config/index.js';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    // Behind the host's proxy: the visitor's address comes from X-Forwarded-For, for rate limits
    app.set('trust proxy', 1);

    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    // Stop the webhook and expiry loops cleanly on deploys
    app.enableShutdownHooks();
    setupSwagger(app);
    serveWebApp(app);

    const config = app.get(ConfigService);
    await app.listen(config.getOrThrow<AppConfig['port']>('app.port'));
}
await bootstrap();
