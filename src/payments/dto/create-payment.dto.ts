import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, Length, Max, Min } from 'class-validator';

export const CURRENCIES = ['UAH', 'USD', 'EUR'] as const;

const URL_OPTIONS = { require_tld: false, require_protocol: true, protocols: ['http', 'https'] };

export class CreatePaymentDto {
    @ApiProperty({ example: 45000, description: 'In minor units: 45000 is 450.00' })
    @IsInt()
    @Min(1)
    @Max(100_000_000)
    amount: number;

    @ApiProperty({ enum: CURRENCIES, example: 'UAH' })
    @IsIn(CURRENCIES)
    currency: (typeof CURRENCIES)[number];

    @ApiProperty({ example: '5D3E0A9B', description: 'Your id for what is paid, e.g. an order code' })
    @IsString()
    @Length(1, 100)
    orderReference: string;

    @ApiPropertyOptional({ example: 'Arrival, 2 tickets', description: 'Shown to the buyer on the checkout page' })
    @IsOptional()
    @IsString()
    @Length(1, 200)
    description?: string;

    @ApiProperty({ example: 'http://localhost:3000/orders/123?paid=1', description: 'Where the buyer goes after paying' })
    @IsUrl(URL_OPTIONS)
    successUrl: string;

    @ApiProperty({ example: 'http://localhost:3000/orders/123', description: 'Where the buyer goes if they leave the checkout' })
    @IsUrl(URL_OPTIONS)
    cancelUrl: string;

    @ApiPropertyOptional({ example: '2026-12-04T12:15:00.000Z', description: 'Default: in 30 minutes. At most 24 hours ahead.' })
    @IsOptional()
    @Type(() => Date)
    @IsDate()
    expiresAt?: Date;

    @ApiPropertyOptional({
        example: { orderId: '3f2b8c1e-7a4d-4e9b-9c11-5d0a2f6e8b47' },
        description: 'Your own data, sent back in webhooks',
    })
    @IsOptional()
    @IsObject()
    metadata?: Record<string, string>;
}
