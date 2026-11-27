import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: Number(process.env.VITE_PORT || 5173),
    proxy: { '/api': process.env.API_PROXY_TARGET || 'http://127.0.0.1:3001' },
  },
});
