import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { docsMdx } from './mdx.config';

// The API runs on :4000. In dev the browser talks only to Vite, which forwards the API paths,
// so the session cookie and the Origin check work as in production (set PUBLIC_URL=http://localhost:5173).
const API = 'http://localhost:4000';

export default defineConfig({
    plugins: [docsMdx(), react({ include: /\.(mdx|tsx?)$/ })],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
        port: 5173,
        proxy: { '/api': API, '/v1': API, '/admin': API, '/api-reference': API },
    },
});
