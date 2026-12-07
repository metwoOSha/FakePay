import { plainToInstance } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Max, Min, MinLength, validateSync } from 'class-validator';

export enum NodeEnv {
    Development = 'development',
    Production = 'production',
    Test = 'test',
}

export class EnvironmentVariables {
    @IsEnum(NodeEnv)
    NODE_ENV: NodeEnv = NodeEnv.Development;

    @IsInt()
    @Min(1)
    @Max(65535)
    PORT: number = 4000;

    @IsString()
    @IsNotEmpty()
    DATABASE_URL: string;

    @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
    PUBLIC_URL: string;

    /** Token for the admin API (creating projects, rotating keys). Long and random. */
    @IsString()
    @MinLength(24)
    ADMIN_TOKEN: string;

    /** Where emails go out. Empty: they are only written to the log. */
    @IsOptional()
    @IsUrl({ require_tld: false, require_protocol: true, protocols: ['smtp', 'smtps'] })
    SMTP_URL?: string;

    @IsOptional()
    @IsString()
    MAIL_FROM?: string;

    /** Brevo API key, xkeysib-… Sends over HTTPS instead of SMTP */
    @IsOptional()
    @IsString()
    BREVO_API_KEY?: string;

    /** How many sign up, log in and reset attempts one address gets per minute, per endpoint */
    @IsInt()
    @Min(1)
    AUTH_RATE_LIMIT: number = 10;

    /**
     * How many proxies stand in front of the server. 1: only the host's (Render).
     * 2: the site on Vercel forwards /api to Render, so there is one more.
     */
    @IsInt()
    @Min(0)
    TRUST_PROXY_HOPS: number = 1;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
    const validated = plainToInstance(EnvironmentVariables, config, { enableImplicitConversion: true });
    const errors = validateSync(validated, { skipMissingProperties: false });

    if (errors.length > 0) {
        const details = errors.map((error) => `  - ${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`).join('\n');
        throw new Error(`Invalid environment variables:\n${details}`);
    }

    return validated;
}
