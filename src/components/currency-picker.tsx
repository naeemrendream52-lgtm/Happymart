"use client";

import { Globe, ChevronDown } from "lucide-react";
import { useFormStatus } from "react-dom";
import { saveCurrencyPreference } from "@/app/(store)/currency-actions";
import { supportedCurrencies } from "@/lib/pricing";
import type { StoreMarket } from "@/lib/store-market";

const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });

function ApplyCurrency() {
  const { pending } = useFormStatus();
  return <button className="button" disabled={pending}>{pending ? "Updating…" : "Apply currency"}</button>;
}

export function CurrencyPicker({ market }: { market: StoreMarket }) {
  return (
    <details className="currency-picker" key={market.preference}>
      <summary className="icon-button currency-trigger" aria-label={"Currency settings, currently " + market.pricing.currency}>
        <Globe size={17} aria-hidden="true" /><span>{market.pricing.currency}</span><ChevronDown size={13} aria-hidden="true" />
      </summary>
      <form action={saveCurrencyPreference} className="currency-form">
        <div className="field">
          <label htmlFor="store-currency">Shopping currency</label>
          <select name="currency" id="store-currency" className="input" defaultValue={market.preference}>
            <option value="auto">Automatic ({market.detected})</option>
            {supportedCurrencies.map((code) => <option key={code} value={code}>{code} · {currencyNames.of(code)}</option>)}
          </select>
        </div>
        <ApplyCurrency />
      </form>
    </details>
  );
}
