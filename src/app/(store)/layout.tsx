import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/storefront";

export const dynamic = "force-dynamic";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </CartProvider>
  );
}
