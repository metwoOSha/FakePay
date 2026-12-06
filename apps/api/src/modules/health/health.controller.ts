import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service.js';

/** For the host's health check: the server is up and can reach the database */
@ApiExcludeController()
@Controller('api/health')
export class HealthController {
    constructor(private readonly prismaService: PrismaService) {}

    @Get()
    async check() {
        try {
            await this.prismaService.$queryRaw`SELECT 1`;
        } catch {
            throw new ServiceUnavailableException('The database is not reachable');
        }
        return { status: 'ok' };
    }
}
