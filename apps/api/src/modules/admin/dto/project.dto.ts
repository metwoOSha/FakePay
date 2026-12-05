import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, Length, ValidateIf } from 'class-validator';

export const WEBHOOK_URL_OPTIONS = { require_tld: false, require_protocol: true, protocols: ['http', 'https'] };

export class CreateProjectDto {
    @ApiProperty({ example: 'usr_4fQa9Lx2Rm7Tz0Vb8Kc3Wd6Y', description: 'Owner of the project' })
    @IsString()
    @Length(1, 40)
    userId: string;

    @ApiProperty({ example: 'Ticketember' })
    @IsString()
    @Length(1, 100)
    name: string;

    @ApiPropertyOptional({ example: 'https://api.example.com/payments/webhook' })
    @IsOptional()
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl?: string;
}

export class UpdateProjectDto {
    @ApiPropertyOptional({ example: 'Ticketember' })
    @IsOptional()
    @IsString()
    @Length(1, 100)
    name?: string;

    @ApiPropertyOptional({ example: 'https://api.example.com/payments/webhook', nullable: true, description: 'null turns webhooks off' })
    @ValidateIf((dto: UpdateProjectDto) => dto.webhookUrl !== undefined && dto.webhookUrl !== null)
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl?: string | null;
}
