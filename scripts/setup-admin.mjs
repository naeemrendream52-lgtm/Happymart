import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const file = ".env.local";
const raw = existsSync(file) ? readFileSync(file, "utf8") : "";
const configured = parseEnv(raw);
let updated = raw;

for (const [key, size, minimum] of [["ADMIN_PASSWORD", 24, 16], ["ADMIN_SESSION_SECRET", 32, 32]]) {
  const current = configured[key];
  if (current) {
    if (current.length < minimum) {
      console.error(key + " must have at least " + minimum + " characters. Update it in .env.local.");
      process.exitCode = 1;
    }
    continue;
  }
  const assignment = key + "=" + randomBytes(size).toString("base64url");
  const line = new RegExp("^[\\t ]*(?:export[\\t ]+)?" + key + "[\\t ]*=[^\\r\\n]*", "m");
  updated = line.test(updated)
    ? updated.replace(line, assignment)
    : updated + (updated && !updated.endsWith("\n") ? "\n" : "") + assignment + "\n";
}

if (!process.exitCode && updated !== raw) {
  writeFileSync(file, updated, { mode: 0o600 });
  console.log("Admin credentials were saved to .env.local.");
}
if (!process.exitCode) console.log("Use the ADMIN_PASSWORD value in .env.local to sign in at /admin. Restart Next.js after editing credentials.");
