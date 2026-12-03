import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { baseCurrency, currencyForCountry, isStoreCurrency, supportedCurrencies } from "@/lib/pricing";
import type { Pricing, StoreCurrency } from "@/lib/pricing";

export const currencyCookie = "hm_currency";
export const basePricing: Pricing = { currency: baseCurrency, rate: 1 };

const sixHours = 6 * 60 * 60 * 1000;
const oneDay = 24 * 60 * 60 * 1000;
const ratesUrl = "https://api.frankfurter.dev/v2/rates?base=USD&quotes=" + supportedCurrencies.filter((code) => code !== baseCurrency).join(",");
type Rates = Partial<Record<StoreCurrency, number>>;
let rates: { values: Rates; timestamp: number } | undefined;
let pending: Promise<void> | undefined;
let retryAfter = 0;

const configuredRates = cache((): Rates => {
  const raw = process.env.STORE_FX_RATES?.trim();
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([code, rate]) =>
      isStoreCurrency(code) && validRate(rate),
    ));
  } catch {
    return {};
  }
});

function validRate(rate: unknown): rate is number {
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0 && rate <= 1_000_000;
}

async function loadRates() {
  try {
    const response = await fetch(ratesUrl, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error("Exchange rates are unavailable.");
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid exchange-rate response.");

    const values: Rates = {};
    for (const row of rows as unknown[]) {
      if (!row || typeof row !== "object") continue;
      const { base, quote, rate } = row as { base?: unknown; quote?: unknown; rate?: unknown };
      if (base === baseCurrency && isStoreCurrency(quote) && validRate(rate)) values[quote] = rate;
    }
    if (!Object.keys(values).length) throw new Error("No usable exchange rates were returned.");
    rates = { values, timestamp: Date.now() };
  } catch {
    retryAfter = Date.now() + 60000;
  }
}

export const pricingForCurrency = cache(async (currency: StoreCurrency): Promise<Pricing | undefined> => {
  if (currency === baseCurrency) return basePricing;
  const fixedRate = configuredRates()[currency];
  if (fixedRate) return { currency, rate: fixedRate };
  const now = Date.now();
  if ((!rates || now - rates.timestamp >= sixHours) && now >= retryAfter) {
    pending ??= loadRates().finally(() => { pending = undefined; });
    await pending;
  }
  const rate = rates && Date.now() - rates.timestamp < oneDay ? rates.values[currency] : undefined;
  return rate ? { currency, rate } : undefined;
});

function browserCurrency(acceptLanguage: string | null) {
  const preferences = (acceptLanguage ?? "").slice(0, 800).split(",")
    .map((entry) => {
      const [tag, quality] = entry.trim().split(";");
      return { tag, weight: quality?.trim().startsWith("q=") ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter(({ weight }) => weight > 0 && weight <= 1)
    .sort((a, b) => b.weight - a.weight);

  for (const { tag } of preferences) {
    try {
      const currency = currencyForCountry(new Intl.Locale(tag).region);
      if (currency) return currency;
    } catch {}
  }
}

export const getStoreMarket = cache(async () => {
  const [requestHeaders, jar] = await Promise.all([headers(), cookies()]);
  const geo = [
    process.env.STOREFRONT_COUNTRY_HEADER?.trim(),
    "x-vercel-ip-country",
    "cf-ipcountry",
    "cloudfront-viewer-country",
  ].filter((name): name is string => Boolean(name && /^[a-zA-Z0-9-]+$/.test(name)));

  const country = geo.map((name) => requestHeaders.get(name)?.toUpperCase())
    .find((value) => value && /^[A-Z]{2}$/.test(value) && !["XX", "T1"].includes(value));

  const detected = country
    ? currencyForCountry(country) ?? baseCurrency
    : browserCurrency(requestHeaders.get("accept-language")) ?? currencyForCountry(process.env.STORE_DEFAULT_COUNTRY) ?? baseCurrency;

  const saved = jar.get(currencyCookie)?.value;
  const preference = isStoreCurrency(saved) ? saved : "auto";
  const desired = preference === "auto" ? detected : preference;
  const available = await pricingForCurrency(desired);
  return { preference, detected, pricing: available ?? basePricing, fallback: available ? undefined : desired };
});

export type StoreMarket = Awaited<ReturnType<typeof getStoreMarket>>;
