import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PageQueryDto } from '../../../common/utils/pagination.js';

export const PAYMENT_STATUSES = ['pending', 'succeeded', 'expired', 'refunded'] as const;

export class ListPaymentsQueryDto extends PageQueryDto {
    @IsOptional()
    @IsIn(PAYMENT_STATUSES)
    status?: (typeof PAYMENT_STATUSES)[number];

    @IsOptional()
    @IsString()
    @MaxLength(100)
    orderReference?: string;
}

export class PaymentCountsQueryDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    orderReference?: string;
}
