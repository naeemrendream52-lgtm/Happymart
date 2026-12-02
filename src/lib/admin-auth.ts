import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const sessionName = "hm_admin";
const duration = 60 * 60 * 8;

function credentials() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  return password && password.length >= 16 && secret && secret.length >= 32 ? { password, secret } : null;
}

export const adminConfigured = () => credentials() !== null;

function secureEqual(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

function sign(payload: string, config: NonNullable<ReturnType<typeof credentials>>) {
  const key = createHmac("sha256", config.secret).update(config.password).digest();
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export async function hasAdminSession() {
  const config = credentials();
  if (!config) return false;
  const token = (await cookies()).get(sessionName)?.value;
  const match = token?.match(/^([0-9]{10}\.[a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/);
  if (!match) return false;
  const expires = Number(match[1].split(".")[0]);
  return expires > Math.floor(Date.now() / 1000) && secureEqual(match[2], sign(match[1], config));
}

export async function requireAdmin() {
  if (!(await hasAdminSession())) redirect("/admin/login");
}

async function sessionOptions() {
  const host = (await headers()).get("host") ?? "";
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  return { httpOnly: true, secure: !loopback, sameSite: "strict" as const, path: "/" };
}

export async function startAdminSession(value: FormDataEntryValue | null) {
  const config = credentials();
  if (!config || typeof value !== "string" || value.length > 512 || !secureEqual(value, config.password)) return false;
  const payload = Math.floor(Date.now() / 1000 + duration) + "." + randomBytes(16).toString("hex");
  (await cookies()).set(sessionName, payload + "." + sign(payload, config), { ...await sessionOptions(), maxAge: duration });
  return true;
}

export async function endAdminSession() {
  (await cookies()).set(sessionName, "", { ...await sessionOptions(), maxAge: 0 });
}
