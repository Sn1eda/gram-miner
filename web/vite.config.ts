import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // Lets Telegram open the dev server through an HTTPS tunnel (cloudflared or localhost.run).
    allowedHosts: ['.trycloudflare.com', '.lhr.life'],
    // With VITE_API_URL=/api the Mini App and the API share one origin, so a single tunnel is enough.
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/]\.pnpm[\\/](react|react-dom|scheduler)@/, priority: 3 },
            { name: 'tonconnect', test: /node_modules[\\/]\.pnpm[\\/]@tonconnect/, priority: 2 },
            { name: 'vendor', test: /node_modules/, priority: 1 },
          ],
        },
      },
    },
  },
});
