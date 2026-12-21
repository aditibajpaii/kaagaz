import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  use: { baseURL: "http://localhost:3417", channel: "chrome", viewport: { width: 1600, height: 900 } },
  webServer: { command: "pnpm dev --port 3417", url: "http://localhost:3417", reuseExistingServer: true },
});
