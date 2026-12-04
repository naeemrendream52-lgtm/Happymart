"use client";
import { useSyncExternalStore } from "react";
export type Line = {id:string;name:string;variant:string;slug:string;seller:string;image:string;price:number;stock:number;quantity:number;selected:boolean};
const storageKey="bazaar-cart-v1";
const empty:Line[]=[];
let snapshot=empty;
let cached:string|null=null;
const listeners=new Set<()=>void>();
function read() {
  try {
    const value=localStorage.getItem(storageKey);
    if (cached!==value) {cached=value; snapshot=value?JSON.parse(value):empty;}
  } catch { return empty; }
  return Array.isArray(snapshot)?snapshot:empty;
}
function subscribe(update:()=>void) {
  listeners.add(update);
  window.addEventListener("storage",update);
  return ()=>{listeners.delete(update);window.removeEventListener("storage",update);};
}
export function useCart() { return useSyncExternalStore(subscribe,read,()=>empty); }
export function changeCart(change:(lines:Line[])=>Line[]) {
  snapshot=change(read());
  cached=JSON.stringify(snapshot);
  localStorage.setItem(storageKey,cached);
  listeners.forEach(update=>update());
}
export function addLine(item:Line) {
  changeCart(lines=> {
    const present=lines.find(line=>line.id===item.id);
    return present?lines.map(line=>line.id===item.id?{...item,quantity:Math.min(20,item.stock,line.quantity+item.quantity)}:line):[...lines,item];
  });
}
export const buyKey="bazaar-buy-v1";
export const voucherKey="bazaar-voucher-v1";
export const cityKey="bazaar-city-v1";
