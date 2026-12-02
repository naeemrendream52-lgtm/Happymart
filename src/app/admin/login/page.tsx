import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { adminConfigured, hasAdminSession } from "@/lib/admin-auth";
import { AdminSignIn } from "@/components/admin-sign-in";

export default async function AdminLogin() {
  if (await hasAdminSession()) redirect("/admin");
  return (
    <section className="admin-login admin-panel" aria-labelledby="login-heading">
      <div className="admin-login-icon"><LockKeyhole size={23} aria-hidden="true" /></div>
      <h1 id="login-heading" className="admin-title">Admin sign-in</h1>
      <p className="admin-muted">Sign in to manage the Happy Mart product catalog.</p>
      {adminConfigured() ? <AdminSignIn /> :
        <p className="notice mt-5">Admin access is awaiting configuration. Set up credentials on the server to get started.</p>}
    </section>
  );
}
