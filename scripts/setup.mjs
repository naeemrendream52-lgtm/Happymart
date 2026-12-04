import { closeSync, existsSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
if (!existsSync(".env")) {
  const example = readFileSync(".env.example", "utf8");
  writeFileSync(".env", example.replace("replace-with-a-random-secret-at-least-32-characters", randomBytes(32).toString("hex")));
}
const envFile = readFileSync(".env", "utf8");
if ((!process.env.DATABASE_URL && /^DATABASE_URL\s*=\s*"file:\.\/bazaar\.db"\s*$/m.test(envFile)) || process.env.DATABASE_URL === "file:./bazaar.db") {
  closeSync(openSync(resolve("prisma", "bazaar.db"), "a"));
}
for (const command of [["node_modules/prisma/build/index.js", "generate"], ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], ["prisma/seed.mjs"]]) {
  const [script, ...args] = command;
  const result = spawnSync(process.execPath, [resolve(script), ...args], { stdio: "inherit", env: { ...process.env, RUST_LOG: process.env.RUST_LOG ?? "info" } });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
