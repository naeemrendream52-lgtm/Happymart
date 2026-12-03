"use server";

import { cookies, headers } from "next/headers";
import { currencyCookie } from "@/lib/store-market";
import { isStoreCurrency } from "@/lib/pricing";

export async function saveCurrencyPreference(form: FormData) {
  const currency = form.get("currency");
  const jar = await cookies();
  if (currency === "auto") {
    jar.delete(currencyCookie);
    return;
  }
  if (!isStoreCurrency(currency)) return;

  const host = (await headers()).get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  jar.set(currencyCookie, currency, {
    path: "/", maxAge: 60 * 60 * 24 * 365, httpOnly: true, sameSite: "lax", secure: !local,
  });
}
