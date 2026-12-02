import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Package, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { categoryName, money, productImage, startingPrice } from "@/lib/catalog";
import { getCatalogListings } from "@/lib/catalog-db";

type FilterParams = { q?: string | string[]; visibility?: string; status?: string };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<FilterParams> }) {
  await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const visibility = params.visibility === "published" || params.visibility === "draft" ? params.visibility : "";
  const listings = await getCatalogListings();
  const published = listings.filter((listing) => listing.published).length;
  const soldOut = listings.filter((listing) => listing.product.variants.every((variant) => variant.stock === 0)).length;
  const matches = listings.filter(({ product, published }) =>
    (!visibility || published === (visibility === "published")) &&
    [product.name, categoryName(product.category)].join(" ").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <div className="admin-page-heading">
        <div><h1 className="admin-title">Product listings</h1><p className="admin-muted">Manage product details, stock, and storefront visibility.</p></div>
        <Link className="button" href="/admin/products/new"><Plus size={18} aria-hidden="true" /> Add product</Link>
      </div>
      {params.status === "saved" && <p className="notice mb-5" role="status">Product saved.</p>}
      <dl className="admin-stats">
        <div><dt>All products</dt><dd>{listings.length}</dd></div>
        <div><dt>Published</dt><dd>{published}</dd></div>
        <div><dt>Drafts</dt><dd>{listings.length - published}</dd></div>
        <div><dt>Out of stock</dt><dd>{soldOut}</dd></div>
      </dl>
      <section className="admin-panel" aria-labelledby="catalog-heading">
        <div className="admin-panel-heading"><h2 id="catalog-heading">Catalog</h2><span className="admin-muted">{matches.length} {matches.length === 1 ? "listing" : "listings"}</span></div>
        <form action="/admin" method="get" className="admin-filter" key={JSON.stringify([query, visibility])}>
          <div className="field"><label htmlFor="admin-search">Search catalog</label><input className="input" id="admin-search" type="search" name="q" defaultValue={query} placeholder="Product name or category" maxLength={100} /></div>
          <div className="field"><label htmlFor="admin-visibility">Visibility</label><div className="select-wrap">
            <select className="input" name="visibility" id="admin-visibility" defaultValue={visibility}>
              <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
            </select><ChevronDown size={16} aria-hidden="true" />
          </div></div>
          <button className="button button-outline">Filter</button>
          {(query || visibility) && <Link href="/admin" className="text-link admin-clear">Clear</Link>}
        </form>
        {matches.length ? (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-label="Product listings">
            <table className="admin-table">
              <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Price</th><th scope="col">Stock</th><th scope="col">Status</th></tr></thead>
              <tbody>{matches.map(({ product, published }) => (
                <tr key={product.id}>
                  <th scope="row"><div className="admin-table-product">
                    <Image src={productImage(product.id, "full", product)} alt="" width={48} height={48} unoptimized={Boolean(product.image)} />
                    <span><Link href={"/admin/products/" + product.id} aria-label={"Edit " + product.name}>{product.name}</Link><small>{product.variants.length} {product.variants.length === 1 ? "variant" : "variants"}</small></span>
                  </div></th>
                  <td>{categoryName(product.category)}</td>
                  <td>{product.variants.length > 1 ? "From " : ""}{money(startingPrice(product))}</td>
                  <td>{product.variants.reduce((stock, variant) => stock + variant.stock, 0)}</td>
                  <td><span className={published ? "admin-tag admin-tag-live" : "admin-tag"}>{published ? "Published" : "Draft"}</span></td>

                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="empty-state"><Package className="mx-auto mb-3" aria-hidden="true" /><h2>No matching products</h2><p>Try adjusting the catalog filters.</p><Link className="text-link" href="/admin">View all listings</Link></div>}
      </section>
    </>
  );
}
