"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect,useState } from "react";
import type { ProductCard } from "@/lib/product-card";
import { ProductCards } from "./product-cards";
import { clearProductHistory,removeSavedProducts,useSavedProducts,useViewedProducts } from "./product-lists";

type CardResult={key:string;items:ProductCard[];failed:boolean};

export function useProductCards(ids:readonly string[]) {
  const [result,setResult]=useState<CardResult>();
  const [attempt,setAttempt]=useState(0);
  const body=JSON.stringify(ids);
  const key=body+"#"+attempt;
  useEffect(()=>{
    if(body==="[]") return;
    const controller=new AbortController();
    async function load() {
      try {
        const response=await fetch("/api/catalog/cards",{method:"POST",headers:{"Content-Type":"application/json"},body,signal:controller.signal});
        if(!response.ok) throw new Error("Failed to load catalog products");
        const items:ProductCard[]=await response.json();
        if(!controller.signal.aborted) setResult({key,items,failed:false});
      } catch {
        if(!controller.signal.aborted) setResult({key,items:[],failed:true});
      }
    }
    void load();
    return ()=>controller.abort();
  },[body,key]);
  return {result:result?.key===key?result:undefined,retry:()=>setAttempt(value=>value+1)};
}

export function LoadFailure({retry}:{retry:()=>void}) {
  return <div className="panel stack">
    <p role="alert">Products could not be loaded.</p>
    <button type="button" className="button secondary" onClick={retry}>Try again</button>
  </div>;
}

export function Wishlist() {
  const ids=useSavedProducts();
  const {result,retry}=useProductCards(ids);
  const [error,setError]=useState("");
  if(!ids.length) return <div className="empty panel"><Heart aria-hidden="true" size={30}/><h2>Your wishlist is empty</h2>
    <p>Tap the heart on a product to save it here.</p><Link className="button primary" href="/shop">Browse products</Link>
  </div>;
  if(!result) return <p role="status">Loading saved products…</p>;
  if(result.failed) return <LoadFailure retry={retry}/>;
  const available=new Set(result.items.map(item=>item.id));
  const unavailable=ids.filter(id=>!available.has(id));
  return <div className="stack">
    {unavailable.length>0&&<div className="panel stack">
      <p>{unavailable.length} {unavailable.length===1?"saved product is":"saved products are"} no longer listed.</p>
      <button type="button" className="button secondary" onClick={()=>setError(removeSavedProducts(new Set(unavailable))?"":"Wishlist changes could not be saved in this browser.")}>Remove unavailable items</button>
      {error&&<p className="error-note" role="alert">{error}</p>}
    </div>}
    {result.items.length>0&&<ProductCards items={result.items}/>}
  </div>;
}

export function RecentlyViewed() {
  const ids=useViewedProducts();
  const {result,retry}=useProductCards(ids);
  const [error,setError]=useState("");
  if(!ids.length||(!result?.failed&&!result?.items.length)) return null;
  return <section className="section" aria-labelledby="viewed-title">
    <div className="section-head">
      <h2 id="viewed-title">Recently viewed</h2>
      <button type="button" className="text-link" onClick={()=>setError(clearProductHistory()?"":"History could not be cleared in this browser.")}>Clear history</button>
    </div>
    {error&&<p className="error-note" role="alert">{error}</p>}
    {result?.failed?<LoadFailure retry={retry}/>:result&&<ProductCards items={result.items}/>}
  </section>;
}
