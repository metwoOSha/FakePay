import { ApiError } from '@/api/http';

/** What to tell the person when the server said no. Validation is mostly caught before sending. */
export function authErrorText(error: Error | null) {
    if (!error) return null;
    if (error instanceof ApiError && error.status === 429) return 'Too many tries from here. Wait a minute and try again.';
    return error.message;
}
