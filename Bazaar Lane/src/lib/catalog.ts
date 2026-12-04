import "server-only";
import type { Category, Prisma, Product, Seller, Variant } from "@prisma/client";
import { db } from "./db";
export const publicProduct = {active:true,category:{active:true},seller:{status:"approved"}} satisfies Prisma.ProductWhereInput;
const details = { seller:true, category:true, variants:{orderBy:{price:"asc" as const}} };
export type CatalogProduct = Product & {seller:Seller;category:Category;variants:Variant[]};
export function activeDeal(product: Pick<Product,"dealPercent"|"dealStart"|"dealEnd">, at = new Date()) {
  const {dealPercent,dealStart,dealEnd} = product;
  return dealPercent && dealStart && dealEnd && dealStart <= at && dealEnd > at ? dealPercent : 0;
}
export function productPrice(base: number,discount: number) { return Math.round(base*(100-discount)/100); }
export function cardPricing(product: CatalogProduct,at = new Date()) {
  const available = product.variants.filter(v=>v.stock > 0);
  const base = (available.length ? available : product.variants)[0]?.price ?? 0;
  const discount = activeDeal(product,at);
  return {base,price:productPrice(base,discount),discount:productPrice(base,discount)<base?discount:0,soldOut:!available.length};
}
export const categories = () => db.category.findMany({where:{active:true},orderBy:{name:"asc"}});
export const productPage = (slug:string) => db.product.findFirst({where:{...publicProduct,slug},include:details});
export const storefront = (slug:string) => db.seller.findFirst({where:{slug,status:"approved"}});
export async function listProducts(query: Record<string,string | string[] | undefined>,scope?:{sellerId?:string;category?:string}) {
  const value = (key:string) => typeof query[key] === "string" ? query[key] : undefined;
  const q = value("q")?.trim().slice(0,100) ?? "";
  const category = scope?.category || value("category") || "";
  const min = value("min") && Number.isFinite(Number(value("min"))) ? Math.max(0,Number(value("min"))) : undefined;
  const max = value("max") && Number.isFinite(Number(value("max"))) ? Math.max(0,Number(value("max"))) : undefined;
  const availability = value("availability") || "";
  const sort = value("sort") || "featured";
  const requestedPage = Math.max(1,Math.floor(Number(value("page")) || 1));
  const now = new Date();
  const items = (await db.product.findMany({
    where:{...publicProduct,seller:{status:"approved",id:scope?.sellerId},category:{active:true,slug:category||undefined},
      AND:q.split(/\s+/).filter(Boolean).map(word=>({OR:[{name:{contains:word}},{brand:{contains:word}},{category:{name:{contains:word}}},{seller:{name:{contains:word}}}]})),
    },include:details,orderBy:[{createdAt:"desc"},{id:"asc"}],
  })).map(product=>({product,...cardPricing(product,now)})).filter(item=>
    (min===undefined||item.price>=min) && (max===undefined||item.price<=max) &&
    (availability!=="in-stock"||!item.soldOut) && (availability!=="sold-out"||item.soldOut));
  if (sort === "price-low") items.sort((a,b)=>a.price-b.price);
  if (sort === "price-high") items.sort((a,b)=>b.price-a.price);
  if (sort === "name") items.sort((a,b)=>a.product.name.localeCompare(b.product.name));
  if (sort === "featured") items.sort((a,b)=>Number(a.soldOut)-Number(b.soldOut)||b.discount-a.discount);
  const pageSize=12;
  const totalPages=Math.max(1,Math.ceil(items.length/pageSize));
  const page=Math.min(requestedPage,totalPages);
  return {items:items.slice((page-1)*pageSize,page*pageSize),total:items.length,totalPages,page,q,category,min,max,availability,sort};
}
export async function homeCatalog() {
  const now = new Date();
  const products = await db.product.findMany({where:publicProduct,include:details,orderBy:[{createdAt:"asc"},{id:"asc"}]});
  const featured = products.map(product=>({product,...cardPricing(product,now)}));
  const deals = featured.filter(item=>item.discount && !item.soldOut);
  const dealEnd = deals.reduce<number|undefined>((soonest,item)=>{
    const end = item.product.dealEnd!.getTime();
    return soonest===undefined || end<soonest ? end : soonest;
  },undefined);
  return {deals:deals.slice(0,6),featured:featured.filter(item=>!item.soldOut && !item.discount).sort((a,b)=>a.product.name.localeCompare(b.product.name)).slice(0,12),dealEnd};
}
