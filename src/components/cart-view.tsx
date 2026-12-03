"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { lineKey, resolveCart } from "@/lib/cart-lines";
import { productImage } from "@/lib/catalog";
import { usePricing } from "@/components/pricing-provider";
import { displayMoney, localAmount, localMoney } from "@/lib/pricing";
import type { Product } from "@/lib/catalog";

export function CartEmpty() {
  return <div className="panel empty-state mt-6">
    <ShoppingBag className="mx-auto mb-3" size={30} aria-hidden="true" />
    <h2>Your cart is empty</h2><p>Browse the collection and add your size to get started.</p>
    <Link className="button" href="/shop">Browse the shop</Link>
  </div>;
}

export function CartView({ products }: { products: Product[] }) {
  const { lines, ready, setQuantity } = useCart();
  const pricing = usePricing();
  const items = resolveCart(lines, products);
  const resolvedKeys = new Set(items.map(lineKey));
  const missing = lines.filter((line) => !resolvedKeys.has(lineKey(line)));
  if (!ready) return <p role="status" className="mt-6">Loading your cart…</p>;
  if (!lines.length) return <CartEmpty />;

  const subtotal = items.reduce((total, item) => total + localAmount(item.variant.price, pricing) * item.quantity, 0);
  const hasUnavailable = missing.length > 0 || items.some((item) => item.quantity > item.variant.stock);
  return (
    <div className="split-layout">
      <ul className="cart-list" aria-label="Cart items">
        {items.map((item) => (
          <li className="cart-row" key={lineKey(item)}>
            <Link href={"/products/" + item.productId} className="cart-photo" tabIndex={-1} aria-hidden="true"><Image src={productImage(item.productId, "full", item.product)} unoptimized={Boolean(item.product.image)} alt="" fill sizes="100px" className="object-cover" /></Link>
            <div>
              <h2><Link href={"/products/" + item.productId}>{item.product.name}</Link></h2>
              <p>{item.variant.name} · {localMoney(item.variant.price, pricing)} each</p>
              {item.quantity > item.variant.stock && <p className="form-error" role="status">{item.variant.stock ? "Only " + item.variant.stock + " available" : "Out of stock"}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="qty-control" role="group" aria-label={"Quantity for " + item.product.name + ", " + item.variant.name}>
                  <button type="button" disabled={item.quantity <= 1} aria-label={"Decrease quantity of " + item.product.name} onClick={() => setQuantity(item, item.quantity - 1, item.variant.stock)}><Minus size={15} aria-hidden="true" /></button>
                  <span aria-live="polite">{item.quantity}</span>
                  <button type="button" disabled={item.quantity >= item.variant.stock} aria-label={"Increase quantity of " + item.product.name} onClick={() => setQuantity(item, item.quantity + 1, item.variant.stock)}><Plus size={15} aria-hidden="true" /></button>
                </div>
                <button className="text-link min-h-11" type="button" aria-label={"Remove " + item.product.name + ", " + item.variant.name} onClick={() => setQuantity(item, 0)}>Remove</button>
              </div>
            </div>
            <strong className="text-sm whitespace-nowrap">{displayMoney(localAmount(item.variant.price, pricing) * item.quantity, pricing.currency)}</strong>
          </li>
        ))}
        {missing.map((line) => <li key={lineKey(line)} className="panel flex flex-wrap items-center justify-between gap-x-4">
          <div><h2 className="font-semibold">Unavailable item</h2><p className="form-error text-sm">This product or option has been removed from the shop.</p></div>
          <button className="text-link min-h-11" type="button" onClick={() => setQuantity(line, 0)}>Remove unavailable item</button>
        </li>)}
      </ul>
      <aside className="panel" aria-labelledby="cart-summary">
        <h2 id="cart-summary" className="summary-title">Order summary</h2>
        <div className="summary-line summary-total" aria-live="polite"><span>Subtotal</span><span>{displayMoney(subtotal, pricing.currency)}</span></div>
        {hasUnavailable ? <p className="form-error mt-3" role="status">Update or remove unavailable items to continue.</p> : <Link href="/checkout" className="button mt-3 w-full">Checkout</Link>}
        <Link href="/shop" className="text-link mt-4 inline-block">Continue shopping</Link>
      </aside>
    </div>
  );
}

