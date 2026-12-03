"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import { CartEmpty } from "@/components/cart-view";
import { lineKey, resolveCart } from "@/lib/cart-lines";
import { usePricing } from "@/components/pricing-provider";
import { displayMoney, localAmount } from "@/lib/pricing";
import type { Product } from "@/lib/catalog";

export function CheckoutView({ mode, canceled, products }: { products: Product[]; mode: "demo" | "stripe" | "configuration-error"; canceled: boolean }) {
  const { lines, ready } = useCart();
  const pricing = usePricing();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null);
  const items = resolveCart(lines, products);
  if (!ready) return <p className="mt-6" role="status">Loading your order summary…</p>;
  if (!lines.length) return <CartEmpty />;

  const subtotal = items.reduce((total, item) => total + localAmount(item.variant.price, pricing) * item.quantity, 0);
  const available = lines.length === items.length && items.every((item) => item.quantity <= item.variant.stock);
  const demo = mode === "demo";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !available || mode === "configuration-error") return;
    const email = new FormData(event.currentTarget).get("email");
    const quote = { currency: pricing.currency, subtotal };
    const fingerprint = JSON.stringify({ lines, email, quote });
    setBusy(true);
    setError("");
    try {
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
      const response = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: attempt.current.id, lines, email, quote }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") {
        setError(result.error ?? "Checkout could not start. Please try again.");
        if (response.status === 409) router.refresh();
        setBusy(false);
        return;
      }
      try { localStorage.setItem("happy-mart.checkout-draft", result.id); } catch {}
      window.location.assign(result.url);
    } catch {
      setError("Checkout could not start. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="split-layout">
      <div className="panel">
        <h2 className="summary-title">{demo ? "Demo checkout" : "Payment"}</h2>
        {canceled && <p className="notice mb-4" role="status">Payment was canceled. Your cart is ready when you are.</p>}
        {mode === "configuration-error" ? <p className="form-error" role="alert">Checkout is temporarily unavailable. Please try again later.</p> :
          <form className="form-grid" onSubmit={submit} aria-busy={busy}>
            <p className="notice">{demo ? "This is a demo order. No payment is taken and there are no card fields." : "Continue to Stripe’s hosted checkout and use a Stripe test card."}</p>
            {!demo && <div className="field">
              <label htmlFor="email">Email address</label><input className="input" id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
            </div>}
            {!available && <p className="form-error" role="alert">Some items are unavailable in the requested quantity. Update your cart to continue.</p>}
            <button className="button" disabled={busy || !available} type="submit">{busy ? "Preparing your order…" : demo ? "Place demo order" : "Continue to Stripe test checkout"}</button>
            {busy && <p role="status" className="text-sm">Connecting to checkout…</p>}
            {error && <p role="alert" className="form-error">{error}</p>}
          </form>}
        <Link className="text-link mt-4 inline-block" href="/cart">Back to cart</Link>
      </div>
      <aside className="panel" aria-labelledby="checkout-summary">
        <h2 className="summary-title" id="checkout-summary">Order summary</h2>
        <ul>{items.map((item) => <li className="summary-line" key={lineKey(item)}>
          <span>{item.product.name}<small className="checkout-summary-note block">{item.variant.name} · Qty {item.quantity}</small></span>
          <span>{displayMoney(localAmount(item.variant.price, pricing) * item.quantity, pricing.currency)}</span>
        </li>)}</ul>
        <p className="summary-line summary-total"><span>{demo ? "Demo total" : "Test total"} ({pricing.currency})</span><span>{displayMoney(subtotal, pricing.currency)}</span></p>
      </aside>
    </div>
  );
}

