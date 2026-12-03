import "server-only";
import { resolveLine } from "@/lib/cart-lines";
import type { CartLine } from "@/lib/cart-lines";
import { baseCurrency, isStoreCurrency, localAmount } from "@/lib/pricing";
import type { Pricing, StoreCurrency } from "@/lib/pricing";
import { getPublishedProducts } from "@/lib/catalog-db";

export type OrderItem = CartLine & { name: string; variant: string; unitPrice: number };
export type Receipt = { id: string; items: OrderItem[]; total: number; currency: StoreCurrency };

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const sessionPattern = /^cs_test_[a-zA-Z0-9_]{10,200}$/;

export function checkoutMode() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return "demo";
  return /^(sk|rk)_test_/.test(key) && configuredOrigin() ? "stripe" : "configuration-error";
}

export function configuredOrigin() {
  try {
    const url = new URL(process.env.SITE_URL ?? "");
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return url.origin;
  } catch {}
  return null;
}

export class CartPricingError extends Error {}

export async function priceCart(input: unknown, pricing: Pricing): Promise<OrderItem[]> {
  if (!Array.isArray(input) || input.length < 1 || input.length > 25) throw new CartPricingError("Choose up to 25 different items before checking out.");
  const seen = new Set<string>();
  const products = await getPublishedProducts();

  return input.map((line) => {
    if (!line || typeof line.productId !== "string" || typeof line.variantId !== "string" ||
      !Number.isSafeInteger(line.quantity) || line.quantity < 1) throw new CartPricingError("Your cart contains an invalid quantity or item.");

    const key = line.productId + "/" + line.variantId;
    if (seen.has(key)) throw new CartPricingError("Your cart contains duplicate items.");
    seen.add(key);

    const resolved = resolveLine(line, products);
    if (!resolved || line.quantity > resolved.variant.stock) throw new CartPricingError("An item is no longer available in that quantity. Update your cart and try again.");

    return {
      productId: resolved.product.id, variantId: resolved.variant.id, name: resolved.product.name,
      variant: resolved.variant.name, unitPrice: localAmount(resolved.variant.price, pricing), quantity: resolved.quantity,
    };
  });
}

export function makeReceipt(id: string, items: OrderItem[], currency: StoreCurrency): Receipt {
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  if (!Number.isSafeInteger(total)) throw new CartPricingError("This order is too large. Reduce the quantities and try again.");
  return { id, items, total, currency };
}

type StripeSession = {
  id: string;
  url: string | null;
  livemode: boolean;
  mode: string;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  currency: string | null;
  amount_total: number | null;
  client_reference_id: string | null;
  metadata: { storefront?: string; order_currency?: string } | null;
};

type StripeLine = {
  quantity: number;
  price: {
    unit_amount: number | null;
    currency: string;
    product: { name: string; metadata: { product_id: string; variant_id: string; variant: string } };
  };
};

async function stripeFetch<T>(path: string, options: RequestInit = {}, idempotencyKey?: string): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Authorization", "Bearer " + process.env.STRIPE_SECRET_KEY?.trim());
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    ...options, headers, cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Stripe request failed with status " + response.status);
  return response.json() as Promise<T>;
}

export async function createStripeSession(receipt: Receipt, email: string) {
  const origin = configuredOrigin();
  if (!origin || checkoutMode() !== "stripe") throw new Error("Stripe checkout is unavailable.");
  const form = new URLSearchParams({
    mode: "payment",
    "payment_method_types[0]": "card",
    "adaptive_pricing[enabled]": "false",
    success_url: origin + "/order-confirmation?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: origin + "/checkout?canceled=1",
    client_reference_id: receipt.id,
    customer_email: email,
    "metadata[storefront]": "happy-mart",
    "metadata[order_currency]": receipt.currency,
  });
  receipt.items.forEach((item, index) => {
    const root = "line_items[" + index + "]";
    form.set(root + "[quantity]", String(item.quantity));
    form.set(root + "[price_data][currency]", receipt.currency.toLowerCase());
    form.set(root + "[price_data][unit_amount]", String(item.unitPrice));
    form.set(root + "[price_data][product_data][name]", item.name + " · " + item.variant);
    form.set(root + "[price_data][product_data][metadata][product_id]", item.productId);
    form.set(root + "[price_data][product_data][metadata][variant_id]", item.variantId);
    form.set(root + "[price_data][product_data][metadata][variant]", item.variant);
  });

  const session = await stripeFetch<StripeSession>("checkout/sessions", { method: "POST", body: form }, "happy-mart-" + receipt.id);
  if (session.livemode || !sessionPattern.test(session.id) || !session.url || new URL(session.url).origin !== "https://checkout.stripe.com") {
    throw new Error("Unexpected Stripe Checkout session.");
  }
  return { id: session.id, url: session.url };
}

export async function verifyStripeReceipt(sessionId: string, receiptId: string) {
  if (checkoutMode() !== "stripe" || !sessionPattern.test(sessionId) || !uuidPattern.test(receiptId)) return { status: "missing" } as const;

  const session = await stripeFetch<StripeSession>("checkout/sessions/" + sessionId);
  if (session.livemode || session.mode !== "payment" || session.client_reference_id !== receiptId ||
      session.metadata?.storefront !== "happy-mart" || session.status === "expired") return { status: "missing" } as const;
  if (session.status !== "complete" || session.payment_status !== "paid") return { status: "pending" } as const;
  const orderCurrency = session.currency?.toUpperCase();
  if (!isStoreCurrency(orderCurrency) || (session.metadata?.order_currency && session.metadata.order_currency !== orderCurrency)) {
    throw new Error("Unexpected order currency.");
  }

  const { data, has_more } = await stripeFetch<{ data: StripeLine[]; has_more: boolean }>(
    "checkout/sessions/" + sessionId + "/line_items?limit=100&expand%5B%5D=data.price.product",
  );
  if (has_more || !data.length) throw new Error("Invalid checkout line items.");
  const items = data.map(({ quantity, price }) => {
    const metadata = price.product.metadata;
    if (!price.unit_amount || price.currency !== session.currency || !quantity || !metadata.product_id || !metadata.variant_id || !metadata.variant) {
      throw new Error("Could not verify the checkout items.");
    }
    return {
      productId: metadata.product_id,
      variantId: metadata.variant_id,
      name: price.product.name.slice(0, -(" · " + metadata.variant).length),
      variant: metadata.variant,
      unitPrice: price.unit_amount,
      quantity,
    };
  });
  const receipt = makeReceipt(receiptId, items, orderCurrency);
  if (receipt.total !== session.amount_total) throw new Error("Could not verify the checkout total.");
  return { status: "paid", receipt } as const;
}

export const demoCookie = (id: string) => "hm_demo_" + id;
export const stripeCookie = (id: string) => "hm_stripe_" + id;

export function encodeDemoReceipt(receipt: Receipt) {
  return Buffer.from(JSON.stringify(receipt), "utf8").toString("base64url");
}

export function readDemoReceipt(id: string, value?: string): Receipt | null {
  if (!value || !uuidPattern.test(id) || value.length > 3800) return null;
  try {
    const receipt = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (receipt.id !== id || !Array.isArray(receipt.items) || receipt.items.length < 1 || receipt.items.length > 25 ||
      receipt.items.some((item: OrderItem) => !item || typeof item.productId !== "string" || typeof item.variantId !== "string" ||
        typeof item.name !== "string" || typeof item.variant !== "string" || !Number.isSafeInteger(item.unitPrice) ||
        item.unitPrice < 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1)) return null;
    const currency = receipt.currency === undefined ? baseCurrency : receipt.currency;
    return isStoreCurrency(currency) ? makeReceipt(id, receipt.items, currency) : null;
  } catch { return null; }
}

