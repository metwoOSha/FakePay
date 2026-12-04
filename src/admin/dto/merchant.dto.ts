import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, Length, ValidateIf } from 'class-validator';

export const WEBHOOK_URL_OPTIONS = { require_tld: false, require_protocol: true, protocols: ['http', 'https'] };

export class CreateMerchantDto {
    @ApiProperty({ example: 'Ticketember' })
    @IsString()
    @Length(1, 100)
    name: string;

    @ApiPropertyOptional({ example: 'https://api.example.com/payments/webhook' })
    @IsOptional()
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl?: string;
}

export class UpdateMerchantDto {
    @ApiPropertyOptional({ example: 'Ticketember' })
    @IsOptional()
    @IsString()
    @Length(1, 100)
    name?: string;

    @ApiPropertyOptional({ example: 'https://api.example.com/payments/webhook', nullable: true, description: 'null turns webhooks off' })
    @ValidateIf((dto: UpdateMerchantDto) => dto.webhookUrl !== undefined && dto.webhookUrl !== null)
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl?: string | null;
}
