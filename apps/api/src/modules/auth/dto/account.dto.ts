import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProfileDto {
    /** Empty clears it */
    @Transform(trim)
    @IsString()
    @MaxLength(80, { message: 'Keep the name under 80 characters' })
    name: string;
}

export class ChangeEmailDto {
    @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
    @IsEmail({}, { message: 'Enter a valid email' })
    @MaxLength(254)
    email: string;

    /** The current password: whoever finds an open laptop can't take the account over */
    @IsString()
    @MaxLength(200)
    password: string;
}

export class ChangePasswordDto {
    @IsString()
    @MaxLength(200)
    currentPassword: string;

    @IsString()
    @MinLength(8, { message: 'Use at least 8 characters' })
    @MaxLength(200)
    newPassword: string;
}
