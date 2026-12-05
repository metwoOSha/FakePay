import { IsOptional, IsString, MaxLength } from 'class-validator';

/** What the buyer typed. Only types and lengths here: checkCard says what is wrong, field by field. */
export class PayDto {
    @IsString()
    @MaxLength(40)
    number: string;

    @IsString()
    @MaxLength(20)
    expiry: string;

    @IsString()
    @MaxLength(10)
    cvc: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    name?: string;
}
