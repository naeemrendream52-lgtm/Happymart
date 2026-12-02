import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { getPublishedProducts } from "@/lib/catalog-db";

export const metadata: Metadata = { title: "Shopping cart" };

export default async function CartPage() {
  return <div className="shell page-space"><h1 className="page-title">Your cart</h1><CartView products={await getPublishedProducts()} /></div>;
}

