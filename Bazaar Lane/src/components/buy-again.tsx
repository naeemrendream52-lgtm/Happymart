"use client";
import Link from "next/link";
import { useState } from "react";
import { RotateCw } from "lucide-react";
import { changeCart,type Line } from "./cart-state";

export function BuyAgain({reference}:{reference:string}) {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [added,setAdded]=useState(false);

  async function buyAgain() {
    if(busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    setAdded(false);
    try {
      const data=new FormData();
      data.set("reference",reference);
      const response=await fetch("/api/reorder",{method:"POST",body:data});
      const json=await response.json();
      if(!response.ok) throw new Error(json.error??"Could not load items from this order.");
      const {lines,skipped}:{lines:Line[];skipped:number}=json;
      let addedUnits=0,limited=0;
      changeCart(current=>{
        const merged=[...current];
        for(const line of lines) {
          const index=merged.findIndex(item=>item.id===line.id);
          const previous=index>=0?merged[index]:undefined;
          const quantity=previous?.quantity??0;
          const capacity=!previous&&merged.length>=48?0:Math.max(0,Math.min(20,line.stock)-quantity);
          const added=Math.min(line.quantity,capacity);
          if(added<line.quantity) limited++;
          if(!added) continue;
          const next={...line,quantity:quantity+added,selected:previous?.selected??true};
          if(previous) merged[index]=next;
          else merged.push(next);
          addedUnits+=added;
        }
        return merged;
      });
      const count=addedUnits===1?"1 unit":addedUnits+" units";
      const warnings=[
        skipped?skipped+" unavailable "+(skipped===1?"item was":"items were")+" skipped.":"",
        limited?"Some quantities were limited by available stock or cart capacity.":"",
      ].filter(Boolean);
      setAdded(addedUnits>0);
      setMessage([addedUnits?"Added "+count+" to your cart.":"No items were added.",...warnings].join(" "));
    } catch(cause) {
      setError(cause instanceof Error?cause.message:"Could not add items to your cart. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="stack reorder-action">
    <button type="button" className="button secondary" disabled={busy} onClick={buyAgain}><RotateCw size={17} aria-hidden="true"/>{busy?"Checking availability…":"Buy again"}</button>
    {message&&<p className="notice" role="status">{message} {added&&<Link href="/cart">View cart</Link>}</p>}
    {error&&<p className="error-note" role="alert">{error}</p>}
  </div>;
}
