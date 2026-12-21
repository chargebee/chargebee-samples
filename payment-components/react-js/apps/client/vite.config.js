import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 8081,
        strictPort: true,
        // Forward requests made to /api/* to your API server (apps/server), so the
        // checkout page doesn't need the server's URL. For example, /api/submit goes to
        // http://localhost:8082/submit.
        proxy: {
            '/api': {
                target: 'http://localhost:8082',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ''),
            },
        },
    },
});
