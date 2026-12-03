export const baseCurrency = "USD";

const markets = {
  USD: ["US", "AS", "EC", "GU", "MH", "MP", "PA", "PR", "SV", "TC", "UM", "VI"],
  AED: ["AE"],
  AUD: ["AU", "CX", "CC", "KI", "NR", "NF", "TV"],
  BDT: ["BD"],
  BRL: ["BR"],
  CAD: ["CA"],
  CHF: ["CH", "LI"],
  CLP: ["CL"],
  CNY: ["CN"],
  COP: ["CO"],
  CZK: ["CZ"],
  DKK: ["DK", "FO", "GL"],
  EGP: ["EG"],
  EUR: ["AD", "AT", "AX", "BE", "BG", "CY", "DE", "EE", "ES", "FI", "FR", "GF", "GP", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MC", "ME", "MF", "MQ", "MT", "NL", "PM", "PT", "RE", "SI", "SK", "SM", "VA", "XK", "YT"],
  GBP: ["GB", "GG", "IM", "JE"],
  HKD: ["HK"],
  HUF: ["HU"],
  IDR: ["ID"],
  ILS: ["IL"],
  INR: ["IN"],
  JPY: ["JP"],
  KES: ["KE"],
  KRW: ["KR"],
  LKR: ["LK"],
  MAD: ["MA"],
  MXN: ["MX"],
  MYR: ["MY"],
  NGN: ["NG"],
  NOK: ["NO", "SJ"],
  NPR: ["NP"],
  NZD: ["NZ", "CK", "NU", "PN", "TK"],
  PEN: ["PE"],
  PHP: ["PH"],
  PKR: ["PK"],
  PLN: ["PL"],
  QAR: ["QA"],
  RON: ["RO"],
  SAR: ["SA"],
  SEK: ["SE"],
  SGD: ["SG"],
  THB: ["TH"],
  TRY: ["TR"],
  TWD: ["TW"],
  VND: ["VN"],
  ZAR: ["ZA"],
} satisfies Record<string, string[]>;

export type StoreCurrency = keyof typeof markets;
export type Pricing = { currency: StoreCurrency; rate: number };

export const supportedCurrencies = (Object.keys(markets) as StoreCurrency[]).sort();
const currencyByCountry = new Map(supportedCurrencies.flatMap((code) =>
  markets[code].map((country) => [country, code] as const),
));
const zeroDecimal: ReadonlySet<StoreCurrency> = new Set(["CLP", "JPY", "KRW", "VND"]);
const formatters = new Map<StoreCurrency, Intl.NumberFormat>();

export function isStoreCurrency(value: unknown): value is StoreCurrency {
  return typeof value === "string" && Object.hasOwn(markets, value);
}

export function currencyForCountry(country: string | undefined) {
  return country ? currencyByCountry.get(country.trim().toUpperCase()) : undefined;
}

export function minorUnits(currency: StoreCurrency) {
  return zeroDecimal.has(currency) ? 1 : 100;
}

export function displayMoney(amount: number, currency: StoreCurrency) {
  let formatter = formatters.get(currency);
  if (!formatter) {
    const digits = minorUnits(currency) === 1 ? 0 : 2;
    formatter = new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(currency, formatter);
  }
  return formatter.format(amount / minorUnits(currency));
}

export function localAmount(usdCents: number, pricing: Pricing) {
  return usdCents === 0 ? 0 : Math.max(1, Math.round(usdCents * pricing.rate * minorUnits(pricing.currency) / 100));
}

export function localMoney(usdCents: number, pricing: Pricing) {
  return displayMoney(localAmount(usdCents, pricing), pricing.currency);
}
