"use client";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { recordProductView, toggleSavedProduct, useSavedProducts } from "./product-lists";

export function RecordProductView({id}:{id:string}) {
  useEffect(()=>recordProductView(id),[id]);
  return null;
}

export function SaveProduct({id,name,compact=false}:{id:string;name:string;compact?:boolean}) {
  const selected=useSavedProducts().includes(id);
  const [error,setError]=useState("");
  return <div className={compact?"card-save":"detail-save"}>
    <button type="button" className={compact?"save-toggle":"button secondary save-toggle"} aria-pressed={selected}
      aria-label={name+" wishlist"} title={selected?"Remove from wishlist":"Save to wishlist"}
      onClick={()=>setError(toggleSavedProduct(id))}>
      <Heart aria-hidden="true" size={19} fill={selected?"currentColor":"none"}/>
      {!compact&&(selected?"Saved to wishlist":"Save to wishlist")}
    </button>
    {error&&<span className={compact?"error-note card-save-error":"error-note"} role="alert">{error}</span>}
  </div>;
}
