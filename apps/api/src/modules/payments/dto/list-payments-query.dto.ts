import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PageQueryDto } from '../../../common/utils/pagination.js';

export const PAYMENT_STATUSES = ['pending', 'succeeded', 'expired', 'refunded'] as const;

export class ListPaymentsQueryDto extends PageQueryDto {
    @ApiPropertyOptional({ enum: PAYMENT_STATUSES })
    @IsOptional()
    @IsIn(PAYMENT_STATUSES)
    status?: (typeof PAYMENT_STATUSES)[number];

    @ApiPropertyOptional({ example: '5D3E0A9B', description: 'Payments for this order reference' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    orderReference?: string;
}

export class PaymentCountsQueryDto {
    @ApiPropertyOptional({ example: '5D3E0A9B', description: 'Count only the payments for this order reference' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    orderReference?: string;
}
