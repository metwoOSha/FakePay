import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PageQueryDto } from '../../../common/utils/pagination.js';

export const DELIVERY_STATUSES = ['pending', 'delivered', 'failed'] as const;

export class ListEventsQueryDto extends PageQueryDto {
    @ApiPropertyOptional({ example: 'payment.succeeded' })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    type?: string;

    @ApiPropertyOptional({ enum: DELIVERY_STATUSES })
    @IsOptional()
    @IsIn(DELIVERY_STATUSES)
    delivery?: (typeof DELIVERY_STATUSES)[number];
}
