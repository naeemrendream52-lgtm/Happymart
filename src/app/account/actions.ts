"use server";
import { redirect } from "next/navigation";
import { login,logout } from "@/lib/auth";
export async function signIn(data:FormData) {
  const email=String(data.get("email")??"").slice(0,150),password=String(data.get("password")??"").slice(0,150);
  const role=await login(email,password);
  if(!role) redirect("/account?error=1");
  redirect(role==="admin"?"/admin":role==="seller"?"/seller/dashboard":"/account");
}
export async function signOut() {await logout();redirect("/account");}
