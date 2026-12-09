"use client";
import Link from "next/link";
import { Columns3 } from "lucide-react";
import { useState } from "react";
import { toggleComparedProduct,useComparedProducts } from "./product-lists";

export function CompareLink() {
  const count=useComparedProducts().length;
  return <Link href="/compare" className="compare-link" aria-label={count?"Compare, "+count+" products":"Compare"}>
    <Columns3 aria-hidden="true" size={22}/><span>Compare</span>{count>0&&<b key={count} aria-hidden="true">{count}</b>}
  </Link>;
}

export function CompareButton({id,name,compact=false}:{id:string;name:string;compact?:boolean}) {
  const selected=useComparedProducts().includes(id);
  const [error,setError]=useState("");
  return <div className={compact?"card-compare":"detail-compare"}>
    <button type="button" className={compact?"text-link compare-toggle":"button secondary compare-toggle"} aria-pressed={selected} aria-label={"Compare "+name}
      onClick={()=>setError(toggleComparedProduct(id))}>
      <Columns3 size={16} aria-hidden="true"/>{selected?"Comparing":"Compare"}
    </button>
    {error&&<p className="error-note" role="alert">{error}</p>}
  </div>;
}
