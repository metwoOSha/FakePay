/** Wait before each retry, in seconds: like real providers, sooner first, then rarely */
export const RETRY_DELAYS_SECONDS = [10, 30, 120, 600, 1800, 3600, 3 * 3600, 6 * 3600];

/** First try plus one retry per delay */
export const MAX_ATTEMPTS = RETRY_DELAYS_SECONDS.length + 1;

/** When to try again after `attempts` failed tries, or null to give up */
export function nextAttemptAt(attempts: number, now = new Date()): Date | null {
    const delay = RETRY_DELAYS_SECONDS[attempts - 1];
    return delay === undefined ? null : new Date(now.getTime() + delay * 1000);
}
