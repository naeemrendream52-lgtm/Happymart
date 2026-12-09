import "server-only";
import { Prisma,type Category,type Product,type Seller,type Variant } from "@prisma/client";
import { db } from "./db";
import { catalogImage } from "./presentation";
import type { ProductCard } from "./product-card";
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
export function productSpecifications(serialized:string) {
  try {
    const values:unknown=JSON.parse(serialized);
    if(Array.isArray(values)) return values.filter((value):value is string=>typeof value==="string"&&Boolean(value.trim()));
  } catch { /* Older catalog data may not have a valid specification list. */ }
  return [];
}

export function productCard(product:CatalogProduct,pricing:ReturnType<typeof cardPricing>):ProductCard {
  return {id:product.id,slug:product.slug,name:product.name,image:catalogImage(product.image),
    sellerName:product.seller.name,sellerSlug:product.seller.slug,
    price:pricing.price,base:pricing.base,discount:pricing.discount,soldOut:pricing.soldOut,
    categoryName:product.category.name,specifications:productSpecifications(product.specs),
    availableVariants:product.variants.filter(variant=>variant.stock>0).map(variant=>variant.label)};
}
export async function catalogCards(ids:string[]) {
  if(!ids.length) return [];
  const products=await db.product.findMany({where:{...publicProduct,id:{in:ids}},include:details});
  const productsById=new Map(products.map(product=>[product.id,product]));
  const now=new Date();
  return ids.flatMap(id=>{
    const product=productsById.get(id);
    return product?[productCard(product,cardPricing(product,now))]:[];
  });
}
export const categories = () => db.category.findMany({where:{active:true},orderBy:{name:"asc"}});
export const productPage = (slug:string) => db.product.findFirst({where:{...publicProduct,slug},include:details});
export async function relatedProducts(product:Pick<Product,"id"|"categoryId">) {
  const matches=await db.product.findMany({
    where:{...publicProduct,id:{not:product.id},categoryId:product.categoryId,variants:{some:{stock:{gt:0}}}},
    include:details,orderBy:[{createdAt:"desc"},{id:"asc"}],take:6,
  });
  const now=new Date();
  return matches.map(item=>productCard(item,cardPricing(item,now)));
}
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
  const words=q.split(/\s+/).filter(Boolean);
  const filters=[
    Prisma.sql`p.active=1 AND c.active=1 AND s.status='approved'`,
    ...(category?[Prisma.sql`c.slug=${category}`]:[]),
    ...(scope?.sellerId?[Prisma.sql`p.sellerId=${scope.sellerId}`]:[]),
    ...words.map(word=>Prisma.sql`(instr(lower(p.name),lower(${word}))>0 OR instr(lower(p.brand),lower(${word}))>0 OR instr(lower(c.name),lower(${word}))>0 OR instr(lower(s.name),lower(${word}))>0)`),
  ];
  const priceFilters=[
    ...(min!==undefined?[Prisma.sql`price>=${min}`]:[]),
    ...(max!==undefined?[Prisma.sql`price<=${max}`]:[]),
    ...(availability==="in-stock"?[Prisma.sql`stockPrice IS NOT NULL`]:availability==="sold-out"?[Prisma.sql`stockPrice IS NULL`]:[]),
  ];
  const filtered=priceFilters.length?Prisma.sql`WHERE ${Prisma.join(priceFilters," AND ")}`:Prisma.empty;
  const cutoff=now.getTime();
  const pricing=Prisma.sql`
    WITH eligible AS (
      SELECT p.id,p.name,p.createdAt,
        (SELECT MIN(v.price) FROM Variant v WHERE v.productId=p.id AND v.stock>0) AS stockPrice,
        (SELECT MIN(v.price) FROM Variant v WHERE v.productId=p.id) AS anyPrice,
        CASE WHEN p.dealStart<=${cutoff} AND p.dealEnd>${cutoff} THEN COALESCE(p.dealPercent,0) ELSE 0 END AS discount
      FROM Product p JOIN Category c ON c.id=p.categoryId JOIN Seller s ON s.id=p.sellerId
      WHERE ${Prisma.join(filters," AND ")}
    ), bases AS (
      SELECT *,COALESCE(stockPrice,anyPrice,0) AS base FROM eligible
    ), priced AS (
      SELECT *,(base*(100-discount)+50)/100 AS price FROM bases
    )
  `;
  const ordering=sort==="price-low"?Prisma.sql`price ASC,`:sort==="price-high"?Prisma.sql`price DESC,`:
    sort==="name"?Prisma.sql`name COLLATE NOCASE ASC,`:sort==="featured"?
      Prisma.sql`(stockPrice IS NULL) ASC,CASE WHEN price<base THEN discount ELSE 0 END DESC,(id LIKE 'bulk-product-%') ASC,`:Prisma.empty;
  const pageSize=12;
  const result=await db.$transaction(async tx=>{
    const [count]=await tx.$queryRaw<{total:bigint}[]>(Prisma.sql`${pricing} SELECT COUNT(*) AS total FROM priced ${filtered}`);
    const total=Number(count.total),totalPages=Math.max(1,Math.ceil(total/pageSize));
    const page=Math.min(requestedPage,totalPages);
    const rows=total?await tx.$queryRaw<{id:string}[]>(Prisma.sql`
      ${pricing} SELECT id FROM priced ${filtered} ORDER BY ${ordering} createdAt DESC,id ASC
      LIMIT ${pageSize} OFFSET ${(page-1)*pageSize}
    `):[];
    const products=rows.length?await tx.product.findMany({where:{id:{in:rows.map(row=>row.id)}},include:details}):[];
    const byId=new Map(products.map(product=>[product.id,product]));
    const items=rows.flatMap(row=>{
      const product=byId.get(row.id);
      return product?[{product,...cardPricing(product,now)}]:[];
    });
    return {items,total,totalPages,page};
  });
  return {...result,q,category,min,max,availability,sort};
}
export async function homeCatalog() {
  const now = new Date();
  const inStock={...publicProduct,variants:{some:{stock:{gt:0}}}} satisfies Prisma.ProductWhereInput;
  const onDeal={dealPercent:{gt:0},dealStart:{lte:now},dealEnd:{gt:now}} satisfies Prisma.ProductWhereInput;
  const [dealProducts,featuredProducts,nextDeal]=await Promise.all([
    db.product.findMany({where:{...inStock,...onDeal},include:details,orderBy:[{createdAt:"asc"},{id:"asc"}],take:12}),
    db.product.findMany({where:{...inStock,slug:{not:{startsWith:"bulk-"}},OR:[
      {dealPercent:null},{dealPercent:{lte:0}},{dealStart:null},{dealStart:{gt:now}},{dealEnd:null},{dealEnd:{lte:now}},
    ]},include:details,orderBy:[{name:"asc"},{id:"asc"}],take:12}),
    db.product.findFirst({where:{...inStock,...onDeal},select:{dealEnd:true},orderBy:{dealEnd:"asc"}}),
  ]);
  const deals=dealProducts.map(product=>({product,...cardPricing(product,now)})).filter(item=>item.discount).slice(0,6);
  const featured=featuredProducts.map(product=>({product,...cardPricing(product,now)}));
  return {deals,featured,dealEnd:nextDeal?.dealEnd?.getTime()};
}
