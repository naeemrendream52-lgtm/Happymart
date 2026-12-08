"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect,useState,useSyncExternalStore } from "react";
import { ArrowRight, ChevronLeft, Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
import { buyKey,changeCart,cityKey,useCart,voucherKey,type Line } from "./cart-state";
import { cities,isCity,money } from "@/lib/presentation";
const noSubscription=()=>()=>{};
const empty:Line[]=[];
let cachedBuy:string|null=null;
let buySnapshot:Line[]=empty;
function buyLines() {
  const raw=sessionStorage.getItem(buyKey);
  if (raw!==cachedBuy) {
    cachedBuy=raw;
    try {buySnapshot=raw?[JSON.parse(raw)]:empty;} catch {buySnapshot=empty;}
  }
  return buySnapshot;
}
type Quote={subtotal:number;discount:number;delivery:number;total:number;voucherError:string;groups:string[];priced:{id:string;unitPrice:number}[]};
type QuoteState={quote?:Quote;error?:string;key:string};
function useQuote(lines:Line[],voucher:string,city:string,refresh=0) {
  const payload=JSON.stringify({lines:lines.map(({id,quantity})=>({id,quantity})),voucher,city});
  const key=payload+"|"+refresh;
  const [state,setState]=useState<QuoteState>();
  const hasItems=lines.length>0;
  useEffect(()=>{
    if (!hasItems) return;
    const controller=new AbortController();
    fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:payload,signal:controller.signal})
      .then(async res=>{const data=await res.json();if(!controller.signal.aborted)setState(res.ok?{key,quote:data}:{key,error:data.error});})
      .catch(()=>{if(!controller.signal.aborted)setState({key,error:"We could not update the quote. Try again."});});
    return ()=>controller.abort();
  },[payload,hasItems,key]);
  return hasItems&&state?.key===key?state:{key};
}
function Totals({state,selected}:{state:QuoteState;selected:boolean}) {
  const quote=state.quote;
  return <><dl className="totals" aria-live="polite"><div><dt>Subtotal</dt><dd>{quote?money(quote.subtotal):"—"}</dd></div><div><dt>Voucher savings</dt><dd>{quote?(quote.discount?"−"+money(quote.discount):money(0)):"—"}</dd></div><div><dt>Delivery fees {quote&&<small>({quote.groups.length} {quote.groups.length===1?"shipment":"shipments"})</small>}</dt><dd>{quote?money(quote.delivery):"—"}</dd></div><div className="total"><dt>Total</dt><dd>{quote?money(quote.total):"—"}</dd></div></dl>
    {selected&&!quote&&!state.error&&<p role="status">Calculating your total…</p>}{state.error&&<p role="alert" className="error-note">{state.error}</p>}{quote?.voucherError&&<p role="alert" className="error-note">{quote.voucherError}</p>}</>;
}
function useLocalValue(key:string,fallback:string) {
  const persisted=useSyncExternalStore(noSubscription,()=>localStorage.getItem(key)??fallback,()=>fallback);
  const [value,setValue]=useState<string>();
  return [value??persisted,(next:string)=>{localStorage.setItem(key,next);setValue(next);}] as const;
}
function CityPicker({city,onCity}:{city:string;onCity:(city:string)=>void}) {
  return <label><span id="purchase-city-label">Delivery city</span><select name="city" aria-labelledby="purchase-city-label" value={isCity(city)?city:"Karachi"} onChange={e=>onCity(e.target.value)} required>{Object.keys(cities).map(name=><option key={name}>{name}</option>)}</select></label>;
}
export function Cart({samples}:{samples:Line[]}) {
  const lines=useCart(),selected=lines.filter(line=>line.selected);
  const [city,setCity]=useLocalValue(cityKey,"Karachi"),[voucher,setVoucher]=useLocalValue(voucherKey,"");
  const [draft,setDraft]=useState<string>(),[refresh,setRefresh]=useState(0);
  const state=useQuote(selected,voucher,city,refresh);
  function update(id:string,patch:Partial<Line>) {changeCart(current=>current.map(line=>line.id===id?{...line,...patch}:line));}
  return <div className="shell inner-page"><p className="crumb"><Link href="/shop"><ChevronLeft size={14}/> Continue shopping</Link></p><div className="page-intro"><h1>Your cart</h1><p>Choose the items you’d like to check out.</p></div>
    {!lines.length?<div className="panel empty"><ShoppingBag size={33}/><h2>Your cart is empty</h2><p>Explore the bazaar or start with a sample cart.</p><Link href="/shop" className="button primary">Browse products</Link>{samples.length>0&&<div className="sample-actions"><button className="button secondary" onClick={()=>changeCart(()=>samples.slice(0,1))}>Try a single-seller cart</button>{samples.length>1&&<button className="button secondary" onClick={()=>changeCart(()=>samples)}>Try a two-seller cart</button>}</div>}</div>:<div className="purchase-layout"><div className="stack">
    {[...new Set(lines.map(line=>line.seller))].map(seller=><section key={seller} className="panel cart-group"><h2><Store size={19}/> {seller}</h2>{lines.filter(line=>line.seller===seller).map(line=><div key={line.id} className="cart-line">
      <input aria-label={"Select "+line.name} type="checkbox" checked={line.selected} onChange={e=>update(line.id,{selected:e.target.checked})}/><Link href={"/product/"+line.slug}><img src={line.image} alt={line.name} width="70" height="70"/></Link>
      <div><Link href={"/product/"+line.slug}><strong>{line.name}</strong></Link><p>{line.variant}</p><span>{money(state.quote?.priced.find(item=>item.id===line.id)?.unitPrice??line.price)}</span></div>
      <div className="quantity"><button aria-label={"Decrease "+line.name+" quantity"} disabled={line.quantity<=1} onClick={()=>update(line.id,{quantity:line.quantity-1})}><Minus size={15}/></button><span aria-label="Quantity">{line.quantity}</span><button aria-label={"Increase "+line.name+" quantity"} disabled={line.quantity>=Math.min(line.stock,20)} onClick={()=>update(line.id,{quantity:line.quantity+1})}><Plus size={15}/></button></div>
      <button className="icon-button" aria-label={"Remove "+line.name} onClick={()=>changeCart(current=>current.filter(item=>item.id!==line.id))}><Trash2 size={16}/></button>
    </div>)}</section>)}</div><aside className="panel summary stack"><h2>Order summary</h2><CityPicker city={city} onCity={setCity}/>
      <form onSubmit={event=>{event.preventDefault();setVoucher((draft??voucher).trim().toUpperCase());setRefresh(value=>value+1);}}><label>Voucher code<div className="voucher-row"><input value={draft??voucher} placeholder="Try LANE500" onChange={e=>setDraft(e.target.value)} /><button className="button secondary">Apply</button></div></label></form>
      {voucher&&<button className="text-link" onClick={()=>{setVoucher("");setDraft("");}}>Remove voucher</button>}
      <Totals state={state} selected={Boolean(selected.length)}/>{!selected.length&&<p>Select items to continue.</p>}
      {state.quote&&!state.quote.voucherError?<Link href="/checkout" className="button primary">Go to checkout <ArrowRight size={17}/></Link>:<button className="button primary" disabled>Go to checkout</button>}
      {state.error&&<button className="text-link" onClick={()=>setRefresh(value=>value+1)}>Retry order summary</button>}
    </aside></div>}</div>;
}
export function Checkout({buy,card,account}:{buy:boolean;card:boolean;account?:{name:string;email:string;addresses:{id:string;label:string;name:string;phone:string;address:string;city:string}[]}}) {
  const router=useRouter(),basket=useCart(),instant=useSyncExternalStore(noSubscription,buyLines,()=>empty);
  const lines=buy?instant:basket.filter(line=>line.selected);
  const [storedCity,setStoredCity]=useLocalValue(cityKey,"Karachi"),[savedVoucher,setVoucher]=useLocalValue(voucherKey,"");
  const [addressId,setAddressId]=useState(account?.addresses[0]?.id??"");
  const [cityOverride,setCityOverride]=useState<string>();
  const savedAddress=account?.addresses.find(item=>item.id===addressId);
  const city=cityOverride??savedAddress?.city??storedCity;
  const setCity=(next:string)=>{setCityOverride(next);setStoredCity(next);};
  const [voucherDraft,setVoucherDraft]=useState<string>();
  const voucher=buy?voucherDraft??"":savedVoucher;
  const [method,setMethod]=useState("cod"),[submitting,setSubmitting]=useState(false),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
  const state=useQuote(lines,voucher,city,refresh);
  const ready=useSyncExternalStore(noSubscription,()=>true,()=>false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting||!state.quote||state.quote.voucherError) return;
    setSubmitting(true);setError("");
    const form=Object.fromEntries(new FormData(event.currentTarget));
    const payload={...form,city,method,voucher,expectedTotal:state.quote.total,lines:lines.map(({id,quantity})=>({id,quantity}))};
    const current=JSON.stringify(payload);
    let key:string|undefined;
    try {
      const keyName="bazaar-checkout-attempt";
      const previous=JSON.parse(sessionStorage.getItem(keyName)||"null");
      const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(current))),byte=>byte.toString(16).padStart(2,"0")).join("");
      key=previous?.fingerprint===fingerprint?previous.key:crypto.randomUUID();
      sessionStorage.setItem(keyName,JSON.stringify({fingerprint,key}));
      const response=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,key})});
      const result=await response.json();
      if (!response.ok) throw new Error(result.error);
      if (method==="cod") {
        if (buy) sessionStorage.removeItem(buyKey);
        else changeCart(cart=>cart.filter(line=>!lines.some(selected=>selected.id===line.id)));
        sessionStorage.removeItem(keyName);
      }
      if (result.url.startsWith("/orders/")) router.replace(result.url);
      else window.location.assign(result.url);
    } catch(cause) {
      setError(cause instanceof Error?cause.message:"We couldn’t place your order. Retry checkout.");
      setRefresh(value=>value+1);setSubmitting(false);
    }
  }
  return <div className="shell inner-page"><p className="crumb"><Link href="/cart"><ChevronLeft size={14}/> Back to cart</Link></p><div className="page-intro"><h1>Checkout</h1><p>{account?"Place your order with your Bazaar Lane account.":"No account needed. Your order link will show every shipment."}</p></div>
    {!ready?<div className="panel empty" role="status">Loading your checkout…</div>:!lines.length?<div className="panel empty"><h2>No items selected</h2><Link href="/cart" className="button primary">Go to cart</Link></div>:<form className="purchase-layout" onSubmit={submit}>
    <div className="stack"><section className="panel stack"><h2>Delivery details</h2>
    {account&&<div className="stack checkout-address-picker">
      {account.addresses.length>0&&<label><span id="checkout-saved-address">Saved delivery address</span><select value={addressId} aria-labelledby="checkout-saved-address" onChange={event=>{setAddressId(event.target.value);setCityOverride(undefined);}}>
        <option value="">Enter a different address</option>
        {account.addresses.map(item=><option value={item.id} key={item.id}>{item.label} · {item.city}</option>)}
      </select></label>}
      <Link className="text-link" href="/account/addresses">Manage saved addresses</Link>
    </div>}
    <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={150} defaultValue={account?.email}/></label>
    <div className="stack" key={addressId}>
      <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} defaultValue={savedAddress?.name??account?.name}/></label>
      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required minLength={10} maxLength={23} defaultValue={savedAddress?.phone}/></label>
      <label>Street address<textarea name="address" autoComplete="street-address" required minLength={8} maxLength={250} defaultValue={savedAddress?.address}/></label>
    </div><CityPicker city={city} onCity={setCity}/><p className="muted">Country: Pakistan</p></section>
    <section className="panel stack"><h2>Payment method</h2><label className="choice"><input type="radio" name="payment-choice" value="cod" checked={method==="cod"} onChange={()=>setMethod("cod")}/> Cash on delivery</label><p className="muted">Pay the courier when each shipment arrives.</p>{card&&<label className="choice"><input type="radio" name="payment-choice" value="card" checked={method==="card"} onChange={()=>setMethod("card")}/> Card payment (Stripe test mode)</label>}</section></div>
    <aside className="panel summary stack"><h2>Order summary</h2>{lines.map(line=><div className="checkout-line" key={line.id}><div><strong>{line.name}</strong><p>{line.variant} · {line.seller} · Qty {line.quantity}</p></div><span>{money((state.quote?.priced.find(item=>item.id===line.id)?.unitPrice??line.price)*line.quantity)}</span></div>)}
      {voucher&&<p>Voucher <strong>{voucher}</strong> <button type="button" className="text-link" onClick={()=>buy?setVoucherDraft(""):setVoucher("")}>Remove</button></p>}
      <Totals state={state} selected={true}/>{error&&<p className="error-note" role="alert">{error}</p>}{state.error&&<button type="button" className="text-link" onClick={()=>setRefresh(value=>value+1)}>Retry order summary</button>}
      <button className="button primary" disabled={submitting||!state.quote||Boolean(state.quote.voucherError)}>{submitting?"Placing your order…":method==="card"?"Continue to Stripe test checkout":"Place cash-on-delivery order"}</button>
    </aside></form>}</div>;
}
