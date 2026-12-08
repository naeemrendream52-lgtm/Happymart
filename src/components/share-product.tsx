"use client";
import { Share2 } from "lucide-react";
import { useState } from "react";

export function ShareProduct({slug,name}:{slug:string;name:string}) {
  const [message,setMessage]=useState("");
  const [manualLink,setManualLink]=useState("");
  async function share() {
    const url=new URL("/product/"+encodeURIComponent(slug),window.location.origin).href;
    setMessage("");
    setManualLink("");
    try {
      if(typeof navigator.share==="function") {
        await navigator.share({title:name,url});
        return;
      }
    } catch(error) {
      if(error instanceof Error&&error.name==="AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Product link copied.");
    } catch {
      setManualLink(url);
    }
  }
  return <div className="product-share">
    <button type="button" className="button secondary" onClick={share}><Share2 size={17} aria-hidden="true"/>Share</button>
    {message&&<p className="notice" role="status">{message}</p>}
    {manualLink&&<label>Copy product link<input type="url" readOnly value={manualLink} onFocus={event=>event.currentTarget.select()}/></label>}
  </div>;
}
