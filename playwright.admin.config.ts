import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:3103";
export const testPassword = "happy-mart-admin-test-only";

export default defineConfig({
  testDir: "./tests",
  testMatch: "admin.e2e.ts",
  timeout: 60000,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "npm run start -- --hostname localhost --port 3103",
    url: baseURL,
    env: {
      ADMIN_PASSWORD: testPassword,
      ADMIN_SESSION_SECRET: "admin-test-session-secret-never-used-in-production",
      CATALOG_DB_PATH: ".next/admin-test-" + process.pid + ".sqlite",
      SITE_URL: baseURL,
      STRIPE_SECRET_KEY: "",
      STORE_DEFAULT_COUNTRY: "",
      MYSQL_URL: process.env.MYSQL_TEST_URL ?? "",
    },
    timeout: 45000,
  },
});
