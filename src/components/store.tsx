/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, Cable, ChevronRight, Headphones, House, MapPin, Search, Shirt, ShoppingBasket, Sparkles, UserRound } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { catalogImage,money } from "@/lib/presentation";
import { CartLink } from "./ui";
const icons:Record<string,typeof Headphones>={electronics:Headphones,"mobile-accessories":Cable,fashion:Shirt,beauty:Sparkles,home:House,groceries:ShoppingBasket};
export function Brand() { return <Link href="/" className="brand" aria-label="Bazaar Lane home"><svg viewBox="0 0 40 40" width="39" height="39" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#fcc54d"/><path d="M10 16h20l-2 14H12zm6 0v-3a4 4 0 018 0v3m-5 4-2 4h5l-2 4" fill="none" stroke="#351934" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></svg><span>Bazaar<span>Lane</span></span></Link>; }
export function Header({categories}:{categories:{slug:string;name:string}[]}) {
  return <header className="site-header">
    <div className="shell masthead"><Brand/><form action="/shop" className="header-search" role="search"><label className="sr-only" htmlFor="site-search">Search products, brands and sellers</label><input id="site-search" type="search" name="q" placeholder="Search products, brands and sellers"/><button aria-label="Search"><Search size={20}/></button></form>
      <nav className="quick" aria-label="Account and cart"><Link href="/account" aria-label="Account"><UserRound size={22}/><span>Account</span></Link><CartLink/></nav></div>
    <div className="nav-band"><div className="shell nav-inner"><nav aria-label="Shopping categories"><Link href="/shop" className="all-link">All categories</Link>{categories.map(category=><Link key={category.slug} href={"/category/"+category.slug}>{category.name}</Link>)}</nav><span className="location"><MapPin size={15}/> Delivering in Pakistan</span></div></div>
  </header>;
}
export function Footer() {
  return <footer className="footer"><div className="shell footer-inner"><div><Brand/><p>Find your next everyday favourite.</p></div><nav aria-label="Footer"><Link href="/shop">Browse the bazaar</Link><Link href="/account">My account</Link><Link href="/seller/dashboard">Seller dashboard</Link><Link href="/admin">Admin portal</Link></nav><small>Pakistan · PKR</small></div></footer>;
}
export function CategoryTiles({categories}:{categories:{slug:string;name:string}[]}) {
  return <div className="category-tiles">{categories.map(category=>{
    const Icon=icons[category.slug]??ShoppingBasket;
    return <Link key={category.slug} href={"/category/"+category.slug}><span className={"cat-icon cat-"+category.slug}><Icon size={25} strokeWidth={1.7}/></span><strong>{category.name}</strong><ChevronRight size={14} className="cat-arrow"/></Link>;
  })}</div>;
}
export function ProductGrid({items}:{items:{product:CatalogProduct;price:number;base:number;discount:number;soldOut:boolean}[]}) {
  return <div className="product-grid">{items.map(({product,price,base,discount,soldOut})=><article className="product-card" key={product.id}>
    <Link href={"/product/"+product.slug} className="product-photo"><img src={catalogImage(product.image)} alt={product.name} loading="lazy" width="370" height="370"/>{soldOut?<span className="tag stock-tag">Sold out</span>:discount>0&&<span className="tag">−{discount}%</span>}</Link>
    <div className="product-copy"><Link href={"/seller/"+product.seller.slug} className="seller-label">{product.seller.name}</Link><h3><Link href={"/product/"+product.slug}>{product.name}</Link></h3><div className="prices"><strong>{money(price)}</strong>{discount>0&&<del>{money(base)}</del>}</div></div>
  </article>)}</div>;
}
export function BrowseLink({href="/shop",children="View all"}:{href?:string;children?:string}) {
  return <Link href={href} className="browse-link">{children}<ArrowRight size={17}/></Link>;
}
export function Empty({title,children}:{title:string;children?:React.ReactNode}) {
  return <div className="empty panel"><h2>{title}</h2>{children}</div>;
}
