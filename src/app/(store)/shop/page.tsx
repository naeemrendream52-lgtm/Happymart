import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ProductCard } from "@/components/storefront";
import { categories, startingPrice } from "@/lib/catalog";
import { baseCurrency, isStoreCurrency, localAmount, minorUnits } from "@/lib/pricing";
import { getStoreMarket, pricingForCurrency } from "@/lib/store-market";
import { getPublishedProducts } from "@/lib/catalog-db";

export const metadata: Metadata = { title: "Shop all" };

const sortOptions = [
  ["", "Featured"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["name", "Name: A to Z"],
];

type Query = Record<string, string | string[] | undefined>;

function read(params: Query, key: string) {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function priceParam(value: string, scale: number) {
  const pattern = scale === 1 ? /^\d{1,9}$/ : /^\d{1,9}(?:\.\d{1,2})?$/;
  return pattern.test(value) ? Math.round(Number(value) * scale) : null;
}

export default async function Shop({ searchParams }: { searchParams: Promise<Query> }) {
  const [params, { pricing }] = await Promise.all([searchParams, getStoreMarket()]);
  const query = read(params, "q").slice(0, 100);
  const category = categories.find((entry) => entry.id === read(params, "category"));
  const sort = sortOptions.find(([key]) => key === read(params, "sort"))?.[0] ?? "";
  const rawMin = read(params, "min");
  const rawMax = read(params, "max");
  const rangeCurrency = read(params, "priceCurrency");
  const currency = rawMin || rawMax
    ? (isStoreCurrency(rangeCurrency) ? rangeCurrency : baseCurrency)
    : pricing.currency;
  const scale = minorUnits(currency);
  const maxValue = scale === 1 ? "999999999" : "999999999.99";
  const step = scale === 1 ? "1" : ".01";
  const min = priceParam(rawMin, scale);
  const max = priceParam(rawMax, scale);
  const hasPriceFilter = min !== null || max !== null;
  const filterPricing = hasPriceFilter && currency !== pricing.currency ? await pricingForCurrency(currency) : pricing;
  const unavailableRange = hasPriceFilter && !filterPricing;
  const invalidRange = min !== null && max !== null && min > max;
  const active = !!(query || category || sort || min !== null || max !== null);

  const matches = invalidRange || !filterPricing ? [] : (await getPublishedProducts()).filter((product) => {
    const name = categories.find((entry) => entry.id === product.category)?.name;
    const searchable = [product.name, product.description, name].join(" ").toLowerCase();
    const price = localAmount(startingPrice(product), filterPricing);
    return (!category || category.id === product.category) &&
      query.toLowerCase().split(/\s+/).every((term) => searchable.includes(term)) &&
      (min === null || price >= min) && (max === null || price <= max);
  });
  if (sort === "price-asc") matches.sort((a, b) => startingPrice(a) - startingPrice(b));
  if (sort === "price-desc") matches.sort((a, b) => startingPrice(b) - startingPrice(a));
  if (sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="shell page-space">
      <h1 className="page-title">{category?.name ?? "Shop all"}</h1>
      <p className="page-intro">{category?.description ?? "Browse everyday shirts, denim, activewear, tailoring, and outerwear."}</p>
      <form className="filter-form panel" action="/shop" method="get" key={JSON.stringify([query, category?.id, min, max, sort, currency])}>
        <div className="field search-field">
          <label htmlFor="search">Search products</label>
          <input className="input" id="search" name="q" type="search" defaultValue={query} placeholder="Try “Oxford”" maxLength={100} />
        </div>
        <div className="field"><label htmlFor="category">Category</label><div className="select-wrap">
          <select className="input" name="category" id="category" defaultValue={category?.id ?? ""}>
            <option value="">All categories</option>
            {categories.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select><ChevronDown size={17} aria-hidden="true" />
        </div></div>
        <div className="field"><label htmlFor="min">Min ({currency})</label><input id="min" name="min" className="input" type="number" min="0" max={maxValue} step={step} defaultValue={min === null ? "" : min / scale} /></div>
        <div className="field"><label htmlFor="max">Max ({currency})</label><input id="max" name="max" className="input" type="number" min="0" max={maxValue} step={step} defaultValue={max === null ? "" : max / scale} /></div>
        <div className="field"><label htmlFor="sort">Sort by</label><div className="select-wrap">
          <select className="input" name="sort" id="sort" defaultValue={sort}>{sortOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <ChevronDown size={17} aria-hidden="true" />
        </div></div>
        <input type="hidden" name="priceCurrency" value={currency} />
        <button className="button" type="submit">Apply filters</button>
      </form>
      <div className="results-bar"><p>{matches.length} {matches.length === 1 ? "product" : "products"}</p>{active && <Link href="/shop" className="text-link">Clear filters</Link>}</div>
      {matches.length ? <div className="product-grid">{matches.map((product) => <ProductCard key={product.id} product={product} pricing={pricing} />)}</div> :
        <div className="panel empty-state">
          <h2>{invalidRange ? "Check the price range" : unavailableRange ? "Price filter unavailable" : "No products found"}</h2>
          <p>{invalidRange ? "The maximum price must be at least the minimum price." : unavailableRange ? "Exchange rates for this price range are temporarily unavailable. Clear the filters or try again later." : "Try a different search or clear the filters."}</p>
          <Link className="button button-outline" href="/shop">See all products</Link>
        </div>}
    </div>
  );
}

