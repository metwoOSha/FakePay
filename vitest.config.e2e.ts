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
            DATABASE_URL: 'postgresql://postgres:postgres@localhost:5433/fakepay_test',
            PUBLIC_URL: 'http://localhost:4000',
        },
    },
});
