import Link from "next/link";
import { notFound } from "next/navigation";
import { activeDeal,productPage,productPrice } from "@/lib/catalog";
import { catalogImage } from "@/lib/presentation";
import { ProductGallery,ProductOptions } from "@/components/product-options";
export default async function Product({params}:{params:Promise<{slug:string}>}) {
  const product=await productPage((await params).slug);
  if (!product) notFound();
  const discount=activeDeal(product),image=catalogImage(product.image);
  let specs:string[]=[];
  try { const parsed:unknown=JSON.parse(product.specs);if(Array.isArray(parsed)) specs=parsed.filter((row):row is string=>typeof row==="string"); } catch {}
  return <div className="shell inner-page"><p className="crumb"><Link href="/">Home</Link> / <Link href={"/category/"+product.category.slug}>{product.category.name}</Link></p>
    <div className="panel product-detail"><ProductGallery image={image} name={product.name}/><section><p className="upper-label">{product.brand}</p><h1>{product.name}</h1><p className="muted">{product.description}</p>
    <ProductOptions item={{name:product.name,slug:product.slug,image,discount,seller:product.seller.name,sellerSlug:product.seller.slug,variants:product.variants.map(v=>({id:v.id,label:v.label,stock:v.stock,base:v.price,price:productPrice(v.price,discount)}))}}/></section></div>
    <section className="panel specifications"><h2>Specifications</h2>{specs.length?<ul>{specs.map((spec,i)=><li key={i}>{spec}</li>)}</ul>:<p>Specifications are unavailable for this item.</p>}</section>
  </div>;
}
