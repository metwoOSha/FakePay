import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller()
export class HomeController {
    @Get()
    home() {
        return {
            name: 'FakePay',
            description: 'A fake payment provider for test payments. No real money.',
            apiReference: '/api-reference',
        };
    }
}
