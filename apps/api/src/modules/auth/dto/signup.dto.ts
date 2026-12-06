import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class SignupDto {
    @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
    @IsEmail({}, { message: 'Enter a valid email' })
    @MaxLength(254)
    email: string;

    @IsString()
    @MinLength(8, { message: 'Use at least 8 characters' })
    @MaxLength(200)
    password: string;
}
