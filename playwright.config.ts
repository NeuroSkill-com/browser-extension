import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  // tests/unit/*.test.ts are Vitest's (`npm test`).
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  retries: 0,
  use: {
    headless: false,
  },
});
