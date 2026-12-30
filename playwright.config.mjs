import { defineConfig } from "@playwright/test";
const engine = process.env.BROWSER_ENGINE || "chromium";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.mjs",
  timeout: 120000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    browserName: engine,
    channel:
      engine === "chromium"
        ? process.env.BROWSER_CHANNEL || "msedge"
        : undefined,
    acceptDownloads: true,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
