"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Columns3, X } from "lucide-react";
import { useState } from "react";
import { money } from "@/lib/presentation";
import { clearComparedProducts,removeComparedProducts,useComparedProducts } from "./product-lists";
import { LoadFailure,useProductCards } from "./saved-products";

export function CompareProducts() {
  const ids=useComparedProducts();
  const {result,retry}=useProductCards(ids);
  const [error,setError]=useState("");
  if(!ids.length) return <div className="empty panel">
    <Columns3 aria-hidden="true" size={30}/><h2>Choose products to compare</h2>
    <p>Select Compare on a product card or product page.</p>
    <Link href="/shop" className="button primary">Browse products</Link>
  </div>;
  if(!result) return <p role="status">Loading products to compare…</p>;
  if(result.failed) return <LoadFailure retry={retry}/>;

  const products=result.items;
  const available=new Set(products.map(item=>item.id));
  const unavailable=ids.filter(id=>!available.has(id));
  function update(success:boolean) {
    setError(success?"":"Comparison changes could not be saved in this browser.");
  }
  const rows=[
    {label:"Price",render:(p:(typeof products)[number])=><><strong>{money(p.price)}</strong>{p.discount>0&&<> <del>{money(p.base)}</del></>}</>},
    {label:"Availability",render:(p:(typeof products)[number])=>p.soldOut?"Sold out":"In stock"},
    {label:"Category",render:(p:(typeof products)[number])=>p.categoryName},
    {label:"Seller",render:(p:(typeof products)[number])=><Link className="text-link" href={"/seller/"+p.sellerSlug}>{p.sellerName}</Link>},
    {label:"Variants in stock",render:(p:(typeof products)[number])=>p.availableVariants.length?p.availableVariants.join(", "):"None available"},
    {label:"Specifications",render:(p:(typeof products)[number])=>p.specifications.length?<ul>{p.specifications.map((spec,index)=><li key={index}>{spec}</li>)}</ul>:"Unavailable"},
  ];
  return <div className="stack">
    <div className="compare-actions">
      <Link href="/shop" className="button primary">Browse more products</Link>
      <button type="button" className="button secondary" onClick={()=>update(clearComparedProducts())}>Clear comparison</button>
    </div>
    {error&&<p className="error-note" role="alert">{error}</p>}
    {unavailable.length>0&&<div className="panel stack">
      <p>{unavailable.length} {unavailable.length===1?"product is":"products are"} no longer listed.</p>
      <button type="button" className="button secondary" onClick={()=>update(removeComparedProducts(new Set(unavailable)))}>Remove unavailable products</button>
    </div>}
    {products.length>0&&<div className="compare-scroll" role="region" aria-label="Scrollable product comparison" tabIndex={0}>
      <table className="compare-table">
        <caption className="sr-only">Product details compared side by side</caption>
        <thead><tr>
          <th scope="col">Product details</th>
          {products.map(product=><th scope="col" key={product.id}>
            <Link href={"/product/"+product.slug}><img src={product.image} alt="" width={160} height={120}/><span>{product.name}</span></Link>
            <button type="button" aria-label={"Remove "+product.name+" from comparison"} onClick={()=>update(removeComparedProducts(new Set([product.id])))}>
              <X size={16} aria-hidden="true"/> Remove
            </button>
          </th>)}
        </tr></thead>
        <tbody>{rows.map(row=><tr key={row.label}>
          <th scope="row">{row.label}</th>{products.map(product=><td key={product.id}>{row.render(product)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
