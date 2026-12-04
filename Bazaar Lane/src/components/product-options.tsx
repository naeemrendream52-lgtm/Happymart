"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, ShoppingBag, Store, Zap } from "lucide-react";
import { useState,useSyncExternalStore } from "react";
import { addLine,buyKey,cityKey } from "./cart-state";
import { cities,isCity,money } from "@/lib/presentation";
const noop=()=>()=>{};
export function ProductGallery({image,name}:{image:string;name:string}) {
  const [zoom,setZoom]=useState(false);
  return <div className="gallery"><div className={"gallery-main"+(zoom?" zoom":"")}><img src={image} width="500" height="500" alt={zoom?name+" close-up":name}/></div><div className="thumbnails"><button aria-label="Product overview" aria-pressed={!zoom} onClick={()=>setZoom(false)}><img alt="" src={image}/></button><button aria-label="Product close-up" aria-pressed={zoom} className="thumb-zoom" onClick={()=>setZoom(true)}><img alt="" src={image}/></button></div></div>;
}
export function ProductOptions({item}:{item:{name:string;slug:string;seller:string;sellerSlug:string;image:string;discount:number;variants:{id:string;label:string;price:number;base:number;stock:number}[]}}) {
  const [variant,setVariant]=useState(item.variants.find(v=>v.stock>0)??item.variants[0]);
  const [quantity,setQuantity]=useState(1),[added,setAdded]=useState(false);
  const savedCity=useSyncExternalStore(noop,()=>localStorage.getItem(cityKey)??"Karachi",()=>"Karachi");
  const [choice,setChoice]=useState("");
  const currentCity=choice||savedCity;
  const city=isCity(currentCity)?currentCity:"Karachi";
  const router=useRouter();
  function buy(instant:boolean) {
    if (!variant||variant.stock<quantity||quantity<1) return;
    const line={id:variant.id,variant:variant.label,price:variant.price,stock:variant.stock,quantity,selected:true,name:item.name,slug:item.slug,image:item.image,seller:item.seller};
    if (instant) {sessionStorage.setItem(buyKey,JSON.stringify(line));router.push("/checkout?buy=1");}
    else {addLine(line);setAdded(true);}
  }
  return <div className="stack product-options">{variant&&<div className="detail-price">{money(variant.price)}{variant.price<variant.base&&<><del>{money(variant.base)}</del><span><Zap size={14}/> Flash deal</span></>}</div>}
    <fieldset><legend>Choose variant</legend><div className="variant-buttons">{item.variants.map(v=><label key={v.id} className={v.stock?"":"unavailable"}><input type="radio" name="variant" checked={v.id===variant?.id} onChange={()=>{setVariant(v);setQuantity(1);setAdded(false)}}/>{v.label}{!v.stock&&" · sold out"}</label>)}</div></fieldset>
    <p className={variant?.stock?"available":"unavailable"} role="status">{variant?.stock?variant.stock+" in stock":"This variant is sold out"}</p>
    <label className="quantity-label">Quantity<input type="number" min="1" max={Math.min(20,variant?.stock??1)} value={quantity} disabled={!variant?.stock} onChange={e=>setQuantity(Number(e.target.value))} onBlur={()=>setQuantity(Math.max(1,Math.min(quantity||1,20,variant?.stock||1)))}/></label>
    <div className="purchase-buttons"><button className="button secondary" disabled={!variant?.stock||quantity<1||quantity>Math.min(20,variant.stock)} onClick={()=>buy(false)}><ShoppingBag size={17}/> Add to cart</button><button className="button primary" disabled={!variant?.stock||quantity<1||quantity>Math.min(20,variant.stock)} onClick={()=>buy(true)}>Buy now</button></div>
    <div aria-live="polite">{added&&<p className="notice">Added to your cart. <Link href="/cart">View cart</Link></p>}</div>
    <div className="delivery-box stack"><div><MapPin size={18}/> <strong>Delivery estimate</strong></div><label><span id="product-city-label">Delivery city</span><select aria-labelledby="product-city-label" value={city} onChange={e=>{setChoice(e.target.value);localStorage.setItem(cityKey,e.target.value)}}>{Object.keys(cities).map(c=><option key={c}>{c}</option>)}</select></label><p>{cities[city].eta} · {money(cities[city].fee)} per seller shipment</p></div>
    <Link className="seller-row" href={"/seller/"+item.sellerSlug}><Store size={19}/> Shop {item.seller} <span aria-hidden="true">→</span></Link>
  </div>;
}
