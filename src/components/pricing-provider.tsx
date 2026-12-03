"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { Pricing } from "@/lib/pricing";

const PricingContext = createContext<Pricing | null>(null);

export function PricingProvider({ pricing, children }: { pricing: Pricing; children: ReactNode }) {
  return <PricingContext.Provider value={pricing}>{children}</PricingContext.Provider>;
}

export function usePricing() {
  const pricing = useContext(PricingContext);
  if (!pricing) throw new Error("PricingProvider is missing.");
  return pricing;
}
