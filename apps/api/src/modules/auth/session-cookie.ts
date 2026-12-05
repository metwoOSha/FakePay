import type { CookieOptions } from 'express';

export const SESSION_COOKIE = 'fp_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;

/**
 * The login cookie. HttpOnly: page scripts can not read it. SameSite=Lax: other sites
 * can not send it with their forms. Secure when FakePay runs on https.
 */
export function sessionCookieOptions(publicUrl: string): CookieOptions {
    return { httpOnly: true, sameSite: 'lax', secure: publicUrl.startsWith('https://'), path: '/', maxAge: SESSION_TTL_MS };
}
