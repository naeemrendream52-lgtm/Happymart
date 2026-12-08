import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { supportedImageTypes } from "@/lib/product-media";
import { s3Enabled } from "@/lib/s3";
export default async function ManageProduct({params}:{params:Promise<{id:string}>}) {
  const [{id},account]=await Promise.all([params,currentAccount()]);
  if(!account) redirect("/account");
  if(account.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") return <AdminDenied title="Seller access" message="An approved seller account is required."/>;
  const create=id==="new";
  const [menu,product]=await Promise.all([db.category.findMany({where:{active:true},orderBy:{name:"asc"}}),create?null:db.product.findFirst({where:{id,sellerId:account.sellerId},include:{variants:true}})]);
  if(!create&&!product) notFound();
  return <div className="shell inner-page"><p className="crumb"><Link href="/seller/dashboard">← Back to seller dashboard</Link></p><div className="page-intro"><h1>{product?product.name:"Add product"}</h1></div><div className="dashboard-grid"><section className="panel stack"><h2>Product information</h2><ManageForm endpoint="seller" action={product?"product":"create"} id={product?.id} label={product?"Save product":"Create product"} editOnCreate={create}>
    <label>Product name<input name="name" required defaultValue={product?.name}/></label><label>Brand<input name="brand" required defaultValue={product?.brand??account.seller.name}/></label><label>Category<select name="categoryId" defaultValue={product?.categoryId} required>{menu.map(cat=><option key={cat.id} value={cat.id}>{cat.name}</option>)}</select></label><label>Description<textarea name="description" required defaultValue={product?.description}/></label><label>Specifications, one per line<textarea name="specs" defaultValue={product?JSON.parse(product.specs).join("\n"):""}/></label><label>Image URL<input name="image" placeholder="https://example.com/product.webp" defaultValue={product?.image==="/product-placeholder.svg"?"":product?.image}/></label>
    {s3Enabled()&&<label>Upload product photo<input name="imageFile" type="file" accept={supportedImageTypes} aria-describedby="photo-help"/><small className="muted" id="photo-help">JPEG, PNG, or WebP, up to 5 MB. A selected file replaces the image URL when you save.</small></label>}
    <label className="choice"><input type="checkbox" name="active" defaultChecked={product?.active??true}/> List product in the storefront</label>
    {create&&<><label>First variant name<input name="label" required placeholder="Standard"/></label><div className="two-fields"><label>Price in PKR<input name="price" type="number" min="1" required/></label><label>Stock<input name="stock" type="number" min="0" required/></label></div></>}
  </ManageForm></section>{product&&<section className="panel stack"><h2>Variants and stock</h2>{product.variants.map(variant=><article className="manage-shipment" key={variant.id}><h3>{variant.label}</h3><ManageForm endpoint="seller" action="stock" id={variant.id} label={"Save "+variant.label+" stock"}><div className="two-fields"><label>Price in PKR<input name="price" type="number" min="1" defaultValue={variant.price} required/></label><label>Stock<input name="stock" type="number" min="0" defaultValue={variant.stock} required/></label></div></ManageForm></article>)}<article className="manage-shipment"><h3>New variant</h3><ManageForm endpoint="seller" action="variant" id={product.id} label="Add variant"><label>Variant name<input name="label" required/></label><div className="two-fields"><label>Price in PKR<input name="price" type="number" min="1" required/></label><label>Stock<input name="stock" type="number" min="0" required/></label></div></ManageForm></article></section>}</div></div>;
}
