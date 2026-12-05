import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3100",
    ...devices["Desktop Chrome"],
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  },
  webServer: {
    command: "npm run build && npx next start -p 3100",
    env: { BETTER_AUTH_SECRET: "solo-para-pruebas-locales-no-es-real-0123456789" },
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
