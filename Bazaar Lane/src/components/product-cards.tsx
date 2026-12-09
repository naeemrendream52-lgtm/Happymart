/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ProductCard } from "@/lib/product-card";
import { money } from "@/lib/presentation";
import { SaveProduct } from "./save-product";
import { CompareButton } from "./compare-controls";

export function ProductCards({items}:{items:ProductCard[]}) {
  return <div className="product-grid">{items.map(item=><article className="product-card" key={item.id}>
    <div className="card-media">
      <Link href={"/product/"+item.slug} className="product-photo">
        <img src={item.image} alt={item.name} loading="lazy" width="370" height="370"/>
        {item.soldOut?<span className="tag stock-tag">Sold out</span>:item.discount>0&&<span className="tag">−{item.discount}%</span>}
      </Link>
      <SaveProduct id={item.id} name={item.name} compact/>
    </div>
    <div className="product-copy">
      <Link href={"/seller/"+item.sellerSlug} className="seller-label">{item.sellerName}</Link>
      <h3><Link href={"/product/"+item.slug}>{item.name}</Link></h3>
      <div className="prices"><strong>{money(item.price)}</strong>{item.discount>0&&<del>{money(item.base)}</del>}</div>
      <CompareButton id={item.id} name={item.name} compact/>
    </div>
  </article>)}</div>;
}
