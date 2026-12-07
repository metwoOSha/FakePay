import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/** Wakes the server up and keeps it awake. Does not touch the database, so Neon can sleep */
@ApiExcludeController()
@Controller('api/ping')
export class PingController {
    @Get()
    ping() {
        return { status: 'alive' };
    }
}
