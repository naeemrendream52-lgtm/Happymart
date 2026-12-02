import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getCatalogListing } from "@/lib/catalog-db";
import { ProductEditor } from "@/components/product-editor";
import { saveProduct } from "@/app/admin/actions";

export default async function ManageProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const listing = id === "new" ? undefined : await getCatalogListing(id);
  if (id !== "new" && !listing) notFound();
  const action = saveProduct.bind(null, listing?.product.id ?? null, listing?.revision ?? null);

  return (
    <>
      <nav className="breadcrumb" aria-label="Admin breadcrumb"><Link href="/admin">Product listings</Link><span aria-hidden="true">/</span><span aria-current="page">{listing ? "Edit product" : "Add product"}</span></nav>
      <div className="admin-page-heading">
        <div><h1 className="admin-title">{listing ? "Edit product" : "Add product"}</h1><p className="admin-muted">{listing?.product.name ?? "Enter product details and choose when to publish it."}</p></div>
        {listing?.published && <Link className="button button-outline" href={"/products/" + listing.product.id}>View product</Link>}
      </div>
      <ProductEditor product={listing?.product} published={listing?.published ?? false} save={action} />
    </>
  );
}
