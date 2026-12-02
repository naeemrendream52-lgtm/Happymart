import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Sprout } from "lucide-react";
import { hasAdminSession } from "@/lib/admin-auth";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: { default: "Catalog admin | Happy Mart", template: "%s | Happy Mart Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const active = await hasAdminSession();
  return (
    <div className="admin-frame">
      <header className="admin-header">
        <div className="admin-shell flex min-h-19 flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3">
          <Link href="/admin" className="admin-brand"><span><Sprout size={21} aria-hidden="true" /></span><strong>Happy Mart</strong><small>Admin</small></Link>
          <nav aria-label="Admin navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {active && <Link href="/admin">Products</Link>}
            <Link href="/" className="inline-flex items-center gap-1.5">View store <ExternalLink size={14} aria-hidden="true" /></Link>
            {active && <form action={signOut}><button className="admin-quiet" type="submit">Sign out</button></form>}
          </nav>
        </div>
      </header>
      <main className="admin-shell admin-content" tabIndex={-1} id="main">{children}</main>
    </div>
  );
}
