import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { MerchantRequest } from './merchant-auth.guard.js';

/** The merchant whose API key made the request */
export const CurrentMerchant = createParamDecorator((_data: unknown, context: ExecutionContext) => {
    return context.switchToHttp().getRequest<MerchantRequest>().merchant;
});
