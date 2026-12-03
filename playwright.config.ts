import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = "http://localhost:" + port;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run start -- --hostname localhost --port " + port,
    url: baseURL,
    env: {
      STRIPE_SECRET_KEY: "",
      STORE_FX_RATES: JSON.stringify({ PKR: 280.25, CAD: 1.25, JPY: 150 }),
      STORE_DEFAULT_COUNTRY: "",
      STOREFRONT_COUNTRY_HEADER: "",
      MYSQL_URL: "",
      SITE_URL: baseURL,
      NEXT_TELEMETRY_DISABLED: "1",
      CATALOG_DB_PATH: ".next/storefront-test-" + process.pid + ".sqlite",
    },
    timeout: 45000,
  },
});

