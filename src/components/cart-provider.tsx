"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { lineKey } from "@/lib/cart-lines";
import type { CartLine } from "@/lib/cart-lines";

const storageKey = "happy-mart.cart.v1";
const empty: CartLine[] = [];
let memory = "";
let cachedRaw: string | undefined;
let cachedLines = empty;
const changeEvent = "happy-mart:cart";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

function readCart() {
  let raw = memory;
  try { raw = localStorage.getItem(storageKey) ?? ""; } catch {}
  if (raw === cachedRaw) return cachedLines;
  cachedRaw = raw;
  cachedLines = empty;
  try {
    const stored: unknown = JSON.parse(raw);
    if (Array.isArray(stored)) {
      const entries = new Map<string, CartLine>();
      for (const line of stored) {
        if (!line || typeof line.productId !== "string" || typeof line.variantId !== "string" ||
          !Number.isSafeInteger(line.quantity) || line.quantity < 1) continue;
        entries.set(lineKey(line), { productId: line.productId, variantId: line.variantId, quantity: line.quantity });
      }
      cachedLines = [...entries.values()];
    }
  } catch {}
  return cachedLines;
}

function saveCart(lines: CartLine[]) {
  memory = JSON.stringify(lines);
  try { localStorage.setItem(storageKey, memory); } catch {}
  window.dispatchEvent(new Event(changeEvent));
}

type CartContextValue = {
  lines: CartLine[];
  ready: boolean;
  add: (productId: string, variantId: string, stock: number) => boolean;
  setQuantity: (line: CartLine, quantity: number, stock?: number) => void;
  completeOrder: (id: string, ordered: CartLine[]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const lines = useSyncExternalStore(subscribe, readCart, () => empty);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);

  const add = useCallback((productId: string, variantId: string, stock: number) => {
    const line = { productId, variantId, quantity: 1 };
    const current = readCart();
    const existing = current.find((item) => lineKey(item) === lineKey(line));
    if ((existing?.quantity ?? 0) >= stock) return false;
    saveCart(existing ? current.map((item) => lineKey(item) === lineKey(line) ? { ...item, quantity: item.quantity + 1 } : item) : [...current, line]);
    return true;
  }, []);

  const setQuantity = useCallback((line: CartLine, quantity: number, stock = 0) => {
    const next = Math.max(0, Math.min(quantity, stock));
    saveCart(readCart().flatMap((item) => {
      if (lineKey(item) !== lineKey(line)) return [item];
      return next ? [{ ...item, quantity: next }] : [];
    }));
  }, []);

  const completeOrder = useCallback((id: string, ordered: CartLine[]) => {
    const marker = "happy-mart.completed." + id;
    const draftKey = "happy-mart.checkout-draft";
    try {
      if (localStorage.getItem(draftKey) !== id || localStorage.getItem(marker)) return;
      localStorage.setItem(marker, "1");
      localStorage.removeItem(draftKey);
    } catch { return; }
    const quantities = new Map(ordered.map((line) => [lineKey(line), line.quantity]));
    saveCart(readCart().flatMap((line) => {
      const quantity = line.quantity - (quantities.get(lineKey(line)) ?? 0);
      return quantity > 0 ? [{ ...line, quantity }] : [];
    }));
  }, []);

  return <CartContext.Provider value={{ lines, ready, add, setQuantity, completeOrder }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("CartProvider is missing.");
  return cart;
}

