import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
    plugins: [tsconfigPaths()],
    test: {
        globals: true,
        root: './',
        include: ['test/**/*.e2e-spec.ts'],
        // e2e files share one database, so they run one after another
        fileParallelism: false,
        env: {
            // The test database from docker-compose.yml; TEST_DATABASE_URL points somewhere else
            DATABASE_URL: process.env['TEST_DATABASE_URL'] ?? 'postgresql://postgres:postgres@localhost:5435/fakepay_test',
            PUBLIC_URL: 'http://localhost:4000',
            ADMIN_TOKEN: 'test-admin-token-0123456789abcdef',
            SESSION_SECRET: 'test-session-secret-0123456789abcdef0123',
            // Tests log in a lot from one address; auth-limits.e2e-spec.ts checks the limit on its own
            AUTH_RATE_LIMIT: '1000',
        },
    },
});
