import { Controller, Get } from '@nestjs/common';

/** Wakes the server up and keeps it awake. Does not touch the database, so Neon can sleep */
@Controller('api/ping')
export class PingController {
    @Get()
    ping() {
        return { status: 'alive' };
    }
}
