import { defineConfig,devices } from "@playwright/test";
export default defineConfig({
  testDir:"./tests",workers:1,fullyParallel:false,
  use:{...devices["Desktop Chrome"],baseURL:"http://127.0.0.1:3201",trace:"retain-on-failure"},
  webServer:[
    {command:"node scripts/mock-s3.mjs",url:"http://127.0.0.1:3202/health",timeout:30000,reuseExistingServer:false},
    {command:"node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3201",url:"http://127.0.0.1:3201",timeout:60000,reuseExistingServer:false},
  ],
});
