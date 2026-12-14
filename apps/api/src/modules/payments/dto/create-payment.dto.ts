import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, Length, Max, Min } from 'class-validator';

export const CURRENCIES = ['UAH', 'USD', 'EUR'] as const;

const URL_OPTIONS = { require_tld: false, require_protocol: true, protocols: ['http', 'https'] };

export class CreatePaymentDto {
    @IsInt()
    @Min(1)
    @Max(100_000_000)
    amount: number;

    @IsIn(CURRENCIES)
    currency: (typeof CURRENCIES)[number];

    @IsString()
    @Length(1, 100)
    orderReference: string;

    @IsOptional()
    @IsString()
    @Length(1, 200)
    description?: string;

    @IsUrl(URL_OPTIONS)
    successUrl: string;

    @IsUrl(URL_OPTIONS)
    cancelUrl: string;

    @IsOptional()
    @Type(() => Date)
    @IsDate()
    expiresAt?: Date;

    @IsOptional()
    @IsObject()
    metadata?: Record<string, string>;
}
