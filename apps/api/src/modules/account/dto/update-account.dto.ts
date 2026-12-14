import { IsUrl, ValidateIf } from 'class-validator';
import { WEBHOOK_URL_OPTIONS } from '../../projects/dto/project.dto.js';

export class UpdateAccountDto {
    @ValidateIf((dto: UpdateAccountDto) => dto.webhookUrl !== null)
    @IsUrl(WEBHOOK_URL_OPTIONS)
    webhookUrl: string | null;
}
