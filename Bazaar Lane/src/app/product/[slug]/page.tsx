import Link from "next/link";
import { notFound } from "next/navigation";
import { activeDeal,productPage,productPrice,productSpecifications,relatedProducts } from "@/lib/catalog";
import { catalogImage } from "@/lib/presentation";
import { ProductGallery,ProductOptions } from "@/components/product-options";
import { RecordProductView,SaveProduct } from "@/components/save-product";
import { CompareButton } from "@/components/compare-controls";
import { ProductCards } from "@/components/product-cards";
import { ShareProduct } from "@/components/share-product";
import { ProductReviews,Rating } from "@/components/product-reviews";
import { publicReviews } from "@/lib/reviews";
export default async function Product({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{reviews?:string}>}) {
  const [{slug},query]=await Promise.all([params,searchParams]);
  const product=await productPage(slug);
  if (!product) notFound();
  const discount=activeDeal(product),image=catalogImage(product.image);
  const specs=productSpecifications(product.specs);
  const requested=typeof query.reviews==="string"?Number(query.reviews):1;
  const reviewPage=Number.isSafeInteger(requested)?Math.max(1,Math.min(10000,requested)):1;
  const [related,reviews]=await Promise.all([relatedProducts(product),publicReviews(product.id,reviewPage)]);
  return <div className="shell inner-page"><RecordProductView id={product.id}/><p className="crumb"><Link href="/">Home</Link> / <Link href={"/category/"+product.category.slug}>{product.category.name}</Link></p>
    <div className="panel product-detail"><ProductGallery image={image} name={product.name}/><section><p className="upper-label">{product.brand}</p><h1>{product.name}</h1>{reviews.average!==null&&<Link className="product-review-link" href="#reviews"><Rating value={reviews.average} precision={1}/><span>{reviews.count} {reviews.count===1?"review":"reviews"}</span></Link>}<p className="muted">{product.description}</p>
    <div className="product-actions">
      <SaveProduct id={product.id} name={product.name}/>
      <CompareButton id={product.id} name={product.name}/>
      <ShareProduct slug={product.slug} name={product.name}/>
    </div>
    <ProductOptions item={{name:product.name,slug:product.slug,image,discount,seller:product.seller.name,sellerSlug:product.seller.slug,variants:product.variants.map(v=>({id:v.id,label:v.label,stock:v.stock,base:v.price,price:productPrice(v.price,discount)}))}}/></section></div>
    <section className="panel specifications"><h2>Specifications</h2>{specs.length?<ul>{specs.map((spec,i)=><li key={i}>{spec}</li>)}</ul>:<p>Specifications are unavailable for this item.</p>}</section>
    <ProductReviews summary={reviews} slug={product.slug} page={reviewPage}/>
    {related.length>0&&<section className="section" aria-labelledby="related-title">
      <div className="section-head"><h2 id="related-title">Related products</h2><Link className="text-link" href={"/category/"+product.category.slug}>Shop {product.category.name}</Link></div>
      <ProductCards items={related}/>
    </section>}
  </div>;
}
