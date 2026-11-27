import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    browserName: 'chromium',
    channel: 'msedge',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node ../backend/server.js',
      url: 'http://127.0.0.1:3011/api/health',
      env: { PORT: '3011', CORS_ORIGIN: 'http://127.0.0.1:5174' },
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: 'npm run dev',
      url: 'http://127.0.0.1:5174',
      env: { VITE_PORT: '5174', API_PROXY_TARGET: 'http://127.0.0.1:3011' },
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
