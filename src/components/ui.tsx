"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-state";
export function CartLink() {
  const count=useCart().reduce((sum,line)=>sum+line.quantity,0);
  return <Link href="/cart" className="cart-link" aria-label={`Cart, ${count} items`}><ShoppingBag size={22}/><span>Cart</span><b key={count}>{count}</b></Link>;
}
export function DealClock({end}:{end:number}) {
  const [remaining,setRemaining]=useState<number|null>(null);
  useEffect(()=>{
    const tick=()=>setRemaining(Math.max(0,Math.ceil((end-Date.now())/1000)));
    const initial=window.setTimeout(tick,0);
    const timer=window.setInterval(tick,1000);
    return ()=>{window.clearTimeout(initial);window.clearInterval(timer);};
  },[end]);
  if (remaining===0) return <span className="deal-clock">Deal window ended</span>;
  const day=remaining===null?"–":Math.floor(remaining/86400);
  const time=remaining===null?"––:––:––":[Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map(x=>String(x).padStart(2,"0")).join(":");
  return <span className="deal-clock"><time dateTime={new Date(end).toISOString()} title={`Next deal ends ${new Date(end).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT`}>{day}d &nbsp;{time}</time></span>;
}
