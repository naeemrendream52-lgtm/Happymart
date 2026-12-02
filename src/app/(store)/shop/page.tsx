import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ProductCard } from "@/components/storefront";
import { categories, currency, startingPrice } from "@/lib/catalog";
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

function priceParam(value: string) {
  return /^\d{1,6}(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null;
}

export default async function Shop({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const query = read(params, "q").slice(0, 100);
  const category = categories.find((entry) => entry.id === read(params, "category"));
  const sort = sortOptions.find(([key]) => key === read(params, "sort"))?.[0] ?? "";
  const min = priceParam(read(params, "min"));
  const max = priceParam(read(params, "max"));
  const invalidRange = min !== null && max !== null && min > max;
  const active = !!(query || category || sort || min !== null || max !== null);

  const matches = invalidRange ? [] : (await getPublishedProducts()).filter((product) => {
    const name = categories.find((entry) => entry.id === product.category)?.name;
    const searchable = [product.name, product.description, name].join(" ").toLowerCase();
    const price = startingPrice(product);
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
      <p className="page-intro">{category?.description ?? "Find a new leafy favorite, a pot to put it in, or the tools to keep it thriving."}</p>
      <form className="filter-form panel" action="/shop" method="get" key={JSON.stringify([query, category?.id, min, max, sort])}>
        <div className="field search-field">
          <label htmlFor="search">Search products</label>
          <input className="input" id="search" name="q" type="search" defaultValue={query} placeholder="Try “pothos”" maxLength={100} />
        </div>
        <div className="field"><label htmlFor="category">Category</label><div className="select-wrap">
          <select className="input" name="category" id="category" defaultValue={category?.id ?? ""}>
            <option value="">All categories</option>
            {categories.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select><ChevronDown size={17} aria-hidden="true" />
        </div></div>
        <div className="field"><label htmlFor="min">Min ({currency})</label><input id="min" name="min" className="input" type="number" min="0" max="999999.99" step=".01" defaultValue={min === null ? "" : min / 100} /></div>
        <div className="field"><label htmlFor="max">Max ({currency})</label><input id="max" name="max" className="input" type="number" min="0" max="999999.99" step=".01" defaultValue={max === null ? "" : max / 100} /></div>
        <div className="field"><label htmlFor="sort">Sort by</label><div className="select-wrap">
          <select className="input" name="sort" id="sort" defaultValue={sort}>{sortOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <ChevronDown size={17} aria-hidden="true" />
        </div></div>
        <button className="button" type="submit">Apply filters</button>
      </form>
      <div className="results-bar"><p>{matches.length} {matches.length === 1 ? "product" : "products"}</p>{active && <Link href="/shop" className="text-link">Clear filters</Link>}</div>
      {matches.length ? <div className="product-grid">{matches.map((product) => <ProductCard key={product.id} product={product} />)}</div> :
        <div className="panel empty-state">
          <h2>{invalidRange ? "Check the price range" : "No products found"}</h2>
          <p>{invalidRange ? "The maximum price must be at least the minimum price." : "Try a different search or clear the filters."}</p>
          <Link className="button button-outline" href="/shop">See all products</Link>
        </div>}
    </div>
  );
}

