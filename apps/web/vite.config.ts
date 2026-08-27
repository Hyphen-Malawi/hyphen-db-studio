import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Deployments that live under a shared host at ip/project-name (rather than their own
// port/domain) need every asset and API/WS call built with that path prefix baked in.
// Local dev and default docker-compose builds leave this unset and serve from '/'.
const basePath = process.env.VITE_BASE_PATH || '/';

export default defineConfig({
  base: basePath,
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/ws': { target: 'ws://localhost:3000', ws: true },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
