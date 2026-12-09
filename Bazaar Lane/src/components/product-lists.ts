"use client";
import { useSyncExternalStore } from "react";
import { compareLimit, historyLimit, isProductId, savedLimit } from "@/lib/product-card";

const empty:readonly string[]=[];
function createProductList(key:string,limit:number) {
  let encoded:string|null=null;
  let snapshot=empty;
  const listeners=new Set<()=>void>();
  const emit=()=>listeners.forEach(listener=>listener());

  function read() {
    try {
      const stored=localStorage.getItem(key);
      if(stored!==encoded) {
        encoded=stored;
        snapshot=empty;
        const ids:unknown=stored?JSON.parse(stored):null;
        if(Array.isArray(ids)) snapshot=[...new Set(ids.filter(isProductId))].slice(0,limit);
      }
    } catch { /* Keep the in-memory list if the browser blocks access. */ }
    return snapshot;
  }

  function storageChanged(event:StorageEvent) {
    if(event.key===key||event.key===null) emit();
  }

  function subscribe(listener:()=>void) {
    if(!listeners.size) window.addEventListener("storage",storageChanged);
    listeners.add(listener);
    return ()=>{
      listeners.delete(listener);
      if(!listeners.size) window.removeEventListener("storage",storageChanged);
    };
  }

  function change(update:(current:readonly string[])=>readonly string[]) {
    const current=read();
    const next=update(current);
    if(next===current) return true;
    const nextEncoded=next.length?JSON.stringify(next):null;
    try {
      if(nextEncoded===null) localStorage.removeItem(key);
      else localStorage.setItem(key,nextEncoded);
    } catch { return false; }
    encoded=nextEncoded;
    snapshot=next;
    emit();
    return true;
  }

  return {read,subscribe,change};
}

const saved=createProductList("bazaar-wishlist-v1",savedLimit);
const history=createProductList("bazaar-viewed-v1",historyLimit);
const compared=createProductList("bazaar-compare-v1",compareLimit);

export const useSavedProducts=()=>useSyncExternalStore(saved.subscribe,saved.read,()=>empty);
export const useViewedProducts=()=>useSyncExternalStore(history.subscribe,history.read,()=>empty);
export const useComparedProducts=()=>useSyncExternalStore(compared.subscribe,compared.read,()=>empty);

export function toggleComparedProduct(id:string) {
  const current=compared.read();
  const selected=current.includes(id);
  if(!selected&&current.length>=compareLimit) return "You can compare up to four products. Remove one to add another.";
  const success=compared.change(ids=>selected?ids.filter(item=>item!==id):[...ids,id]);
  return success?"":"Comparison changes could not be saved in this browser.";
}

export const removeComparedProducts=(ids:ReadonlySet<string>)=>compared.change(current=>current.filter(id=>!ids.has(id)));
export const clearComparedProducts=()=>compared.change(()=>empty);

export function toggleSavedProduct(id:string) {
  const current=saved.read();
  const included=current.includes(id);
  if(!included&&current.length>=savedLimit) return "Your wishlist is full. Remove an item before saving another.";
  const success=saved.change(ids=>included?ids.filter(item=>item!==id):[id,...ids]);
  return success?"":"Wishlist changes could not be saved in this browser.";
}

export function removeSavedProducts(ids:ReadonlySet<string>) {
  return saved.change(current=>current.filter(id=>!ids.has(id)));
}

export function recordProductView(id:string) {
  history.change(ids=>ids[0]===id?ids:[id,...ids.filter(item=>item!==id)].slice(0,historyLimit));
}

export const clearProductHistory=()=>history.change(()=>empty);
