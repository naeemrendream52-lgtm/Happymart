"use client";

import { useEffect } from "react";
import { useCart } from "@/components/cart-provider";
import type { CartLine } from "@/lib/cart-lines";

export function CompleteCart({ id, ordered }: { id: string; ordered: CartLine[] }) {
  const { completeOrder } = useCart();
  useEffect(() => { completeOrder(id, ordered); }, [completeOrder, id, ordered]);
  return null;
}

