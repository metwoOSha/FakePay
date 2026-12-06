import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
    /** The token from the link in the email */
    @IsString()
    @MinLength(20)
    @MaxLength(200)
    token: string;

    @IsString()
    @MinLength(8, { message: 'Use at least 8 characters' })
    @MaxLength(200)
    password: string;
}
