import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/storefront";
import { PricingProvider } from "@/components/pricing-provider";
import { getStoreMarket } from "@/lib/store-market";
import { StoreReveal } from "@/components/store-motion";
import "./storefront-motion.css";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const market = await getStoreMarket();
  return (
    <PricingProvider pricing={market.pricing}>
      <CartProvider>
        <div className="storefront">
          <Header market={market} />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer currency={market.pricing.currency} />
          <StoreReveal />
        </div>
      </CartProvider>
    </PricingProvider>
  );
}
