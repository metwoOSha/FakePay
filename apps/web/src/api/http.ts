// Browser-side API client. FakePay's web app talks to /api/* on the same site:
// the session is an HttpOnly cookie, so there is no token to keep here.

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        public body?: unknown
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown };

/** The message Nest sends: a string, or the first of a list from validation */
function messageOf(data: unknown, fallback: string): string {
    if (typeof data !== 'object' || data === null || !('message' in data)) return fallback;
    const { message } = data as { message: unknown };
    if (Array.isArray(message)) return String(message[0] ?? fallback);
    return typeof message === 'string' ? message : fallback;
}

export async function http<T>(path: string, { body, headers, ...init }: RequestOptions = {}) {
    const finalHeaders = new Headers(headers);
    if (body !== undefined) finalHeaders.set('Content-Type', 'application/json');

    let res: Response;
    try {
        res = await fetch(`/api${path}`, {
            ...init,
            headers: finalHeaders,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError(0, "Couldn't reach FakePay. Check your connection and try again.");
    }

    const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        throw new ApiError(res.status, messageOf(data, res.statusText), data);
    }

    return data as T;
}

export const get = <T>(path: string) => http<T>(path);
export const post = <T>(path: string, body?: unknown) => http<T>(path, { method: 'POST', body });
export const patch = <T>(path: string, body?: unknown) => http<T>(path, { method: 'PATCH', body });

/** `?a=1&b=2` from the set values, or an empty string */
export function query(params: Record<string, string | number | undefined>) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') search.set(key, String(value));
    }
    const text = search.toString();
    return text ? `?${text}` : '';
}
