import { IsOptional, IsString, IsUrl, Length, ValidateIf } from 'class-validator';

export const WEBHOOK_URL_OPTIONS = { require_tld: false, require_protocol: true, protocols: ['http', 'https'] };

export class CreateProjectDto {
    @IsString()
    @Length(1, 100, { message: 'Name: 1 to 100 characters' })
    name: string;

    @IsOptional()
    @IsUrl(WEBHOOK_URL_OPTIONS, { message: 'Webhook URL: enter a full http(s) address' })
    webhookUrl?: string;
}

export class UpdateProjectDto {
    @IsOptional()
    @IsString()
    @Length(1, 100, { message: 'Name: 1 to 100 characters' })
    name?: string;

    @ValidateIf((dto: UpdateProjectDto) => dto.webhookUrl !== undefined && dto.webhookUrl !== null)
    @IsUrl(WEBHOOK_URL_OPTIONS, { message: 'Webhook URL: enter a full http(s) address' })
    webhookUrl?: string | null;
}
