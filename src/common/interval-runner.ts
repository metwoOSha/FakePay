import { Logger } from '@nestjs/common';

/**
 * Runs a job every few milliseconds, never two at once.
 * Background loops (webhook delivery, payment expiry) live in the same process as the API.
 */
export class IntervalRunner {
    private timer: NodeJS.Timeout | null = null;
    private running = false;

    constructor(
        private readonly name: string,
        private readonly everyMs: number,
        private readonly job: () => Promise<unknown>
    ) {}

    private readonly logger = new Logger(IntervalRunner.name);

    start(): void {
        if (this.timer) return;
        this.timer = setInterval(() => void this.tick(), this.everyMs);
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
    }

    private async tick(): Promise<void> {
        if (this.running) return;
        this.running = true;

        try {
            await this.job();
        } catch (error) {
            this.logger.error(`${this.name} failed: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            this.running = false;
        }
    }
}
