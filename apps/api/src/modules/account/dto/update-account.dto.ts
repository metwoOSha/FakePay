import { ApiProperty } from '@nestjs/swagger';
import { IsUrl, ValidateIf } from 'class-validator';
import { WEBHOOK_URL_OPTIONS } from '../../projects/dto/project.dto.js';

export class UpdateAccountDto {
    @ApiProperty({ example: 'https://api.example.com/payments/webhook', nullable: true, description: 'null turns webhooks off' })
    @ValidateIf((dto: UpdateAccountDto) => dto.webhookUrl !== null)
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl: string | null;
}
