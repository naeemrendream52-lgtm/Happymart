import { NextRequest, NextResponse } from "next/server";
import { CartPricingError, checkoutMode, configuredOrigin, createStripeSession, demoCookie, encodeDemoReceipt, makeReceipt, priceCart, stripeCookie, uuidPattern } from "@/lib/orders";

import { isStoreCurrency } from "@/lib/pricing";
import { getStoreMarket } from "@/lib/store-market";

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const mode = checkoutMode();
  if (mode === "configuration-error") return failure("Checkout is temporarily unavailable.", 503);

  const origin = configuredOrigin() ?? request.nextUrl.origin;
  if (request.headers.get("origin") !== origin) return failure("Checkout must be started from the store.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return failure("Expected a JSON request.", 415);

  let input: { id?: unknown; lines?: unknown; email?: unknown; quote?: { currency?: unknown; subtotal?: unknown } };
  try {
    const body = await request.text();
    if (body.length > 10000) return failure("Your order is too large.", 413);
    input = JSON.parse(body);
  } catch {
    return failure("Your checkout request could not be read.", 400);
  }
  if (!input || typeof input.id !== "string" || !uuidPattern.test(input.id)) return failure("Please restart checkout and try again.", 400);

  let receipt;
  try {
    const { pricing } = await getStoreMarket();
    receipt = makeReceipt(input.id, await priceCart(input.lines, pricing), pricing.currency);
  } catch (error) {
    if (error instanceof CartPricingError) return failure(error.message, 400);
    console.error("Checkout catalog lookup failed", error);
    return failure("The catalog is temporarily unavailable. Try again in a moment.", 503);
  }

  if (input.quote !== undefined) {
    if (!input.quote || !isStoreCurrency(input.quote.currency) || !Number.isSafeInteger(input.quote.subtotal)) {
      return failure("Please refresh checkout and review your order.", 400);
    }
    if (input.quote.currency !== receipt.currency || input.quote.subtotal !== receipt.total) {
      return failure("Your prices have changed. Review the updated total and try again.", 409);
    }
  }

  const cookieOptions = {
    httpOnly: true,
    secure: origin?.startsWith("https:") ?? false,
    sameSite: "lax" as const,
    path: "/order-confirmation",
    maxAge: 60 * 60 * 24 * 7,
  };
  const headers = { "Cache-Control": "no-store" };

  if (mode === "demo") {
    const encoded = encodeDemoReceipt(receipt);
    if (encoded.length > 3800) return failure("Your demo order is too large. Remove an item and try again.", 400);
    const response = NextResponse.json({ id: receipt.id, url: "/order-confirmation?demo=" + receipt.id }, { headers });
    response.cookies.set(demoCookie(receipt.id), encoded, cookieOptions);
    return response;
  }

  if (typeof input.email !== "string" || input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    return failure("Enter a valid email address.", 400);
  }

  try {
    const session = await createStripeSession(receipt, input.email);
    const response = NextResponse.json({ id: receipt.id, url: session.url }, { headers });
    response.cookies.set(stripeCookie(session.id), receipt.id, cookieOptions);
    return response;
  } catch (error) {
    console.error("Stripe checkout creation failed", error);
    return failure("Stripe checkout could not start. Try again in a moment.", 502);
  }
}

