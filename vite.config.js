import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Standalone UI-only build (uses in-browser localStorage mock cache store, no backend DB required)
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5174,
        open: false,
        host: true,
    },
});
