import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
const cookie = "bazaar_session";
function mac(body: string) {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw new Error("Run npm run db:setup to configure SESSION_SECRET.");
  return createHmac("sha256",key).update(body).digest("base64url");
}
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x,y);
}
function sign(kind: string, id: string, expiresAt: number) {
  const body = [kind,id,expiresAt].join(".");
  return body+"."+mac(body);
}
function verify(token: string | undefined, kind: string) {
  if (typeof token!=="string" || !token || token.length > 250) return null;
  const [type,id,expires,signature,...extra] = token.split(".");
  if (extra.length || type!==kind || !id || !signature || !(Number(expires)>Date.now()/1000)) return null;
  return safeEqual(signature,mac([type,id,expires].join("."))) ? id : null;
}
const inSeconds = (seconds: number) => Math.floor(Date.now()/1000)+seconds;
export const receiptToken = (id: string,expiresAt=inSeconds(30*86400)) => sign("receipt",id,expiresAt);
export const hasReceipt = (token: string | undefined,id: string) => verify(token,"receipt")===id;
export async function currentAccount() {
  const id = verify((await cookies()).get(cookie)?.value,"account");
  return id ? db.account.findUnique({where:{id},select:{id:true,email:true,name:true,role:true,sellerId:true,seller:{select:{status:true,name:true}}}}) : null;
}
export async function login(email: string,password: string) {
  const account = await db.account.findUnique({where:{email:email.toLowerCase().trim()}});
  const [salt,hash] = account?.passwordHash.split(":") ?? ["bazaar-non-account","0".repeat(128)];
  if (!safeEqual(scryptSync(password,salt,64).toString("hex"),hash) || !account) return null;
  (await cookies()).set(cookie,sign("account",account.id,inSeconds(86400)),{
    httpOnly:true,sameSite:"lax",path:"/",secure:process.env.SITE_URL?.startsWith("https://")??false,maxAge:86400,
  });
  return account.role;
}
export async function logout() { (await cookies()).delete(cookie); }
