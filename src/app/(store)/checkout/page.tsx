import type { Metadata } from "next";
import { connection } from "next/server";
import { CheckoutView } from "@/components/checkout-view";
import { checkoutMode } from "@/lib/orders";
import { getPublishedProducts } from "@/lib/catalog-db";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ canceled?: string }> }) {
  await connection();
  return <div className="shell page-space"><h1 className="page-title">Checkout</h1><CheckoutView products={await getPublishedProducts()} mode={checkoutMode()} canceled={(await searchParams).canceled === "1"} /></div>;
}

