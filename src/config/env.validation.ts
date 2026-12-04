import { plainToInstance } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsString, IsUrl, Max, Min, validateSync } from 'class-validator';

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
