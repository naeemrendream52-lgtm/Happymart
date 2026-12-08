import Link from "next/link";
import { ArrowRight, Baby, BedDouble, BookOpen, Cable, CarFront, ChevronRight, ClipboardList, Dumbbell, Flower2, Gamepad2, Heart, Headphones, House, Laptop, Luggage, MapPin, Palette, PawPrint, Search, Shirt, ShoppingBasket, Sparkles, UserRound, Utensils, Watch, Wrench } from "lucide-react";
import { productCard,type CatalogProduct } from "@/lib/catalog";
import { ProductCards } from "./product-cards";
import { CompareLink } from "./compare-controls";
import { CartLink } from "./ui";
const icons:Record<string,typeof Headphones>={electronics:Headphones,"mobile-accessories":Cable,fashion:Shirt,beauty:Sparkles,home:House,groceries:ShoppingBasket,
  "sports-outdoors":Dumbbell,"books-stationery":BookOpen,"toys-games":Gamepad2,"pet-supplies":PawPrint,"travel-essentials":Luggage,
  "kitchen-dining":Utensils,"tools-hardware":Wrench,"garden-patio":Flower2,"baby-essentials":Baby,"automotive-accessories":CarFront,
  "computer-accessories":Laptop,"arts-crafts":Palette,"bedding-bath":BedDouble,"office-organisation":ClipboardList,"watches-jewellery":Watch};
export function Brand() { return <Link href="/" className="brand" aria-label="Bazaar Lane home"><svg viewBox="0 0 40 40" width="39" height="39" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#fcc54d"/><path d="M10 16h20l-2 14H12zm6 0v-3a4 4 0 018 0v3m-5 4-2 4h5l-2 4" fill="none" stroke="#351934" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></svg><span>Bazaar<span>Lane</span></span></Link>; }
export function Header({categories}:{categories:{slug:string;name:string}[]}) {
  return <header className="site-header">
    <div className="shell masthead"><Brand/><form action="/shop" className="header-search" role="search"><label className="sr-only" htmlFor="site-search">Search products, brands and sellers</label><input id="site-search" type="search" name="q" placeholder="Search products, brands and sellers"/><button aria-label="Search"><Search size={20}/></button></form>
      <nav className="quick" aria-label="Shopping shortcuts"><Link href="/account" className="account-link" aria-label="Account"><UserRound size={22} aria-hidden="true"/><span>Account</span></Link><Link href="/wishlist" className="wishlist-link" aria-label="Wishlist"><Heart size={22} aria-hidden="true"/><span>Wishlist</span></Link><CompareLink/><CartLink/></nav></div>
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
  return <ProductCards items={items.map(({product,...pricing})=>productCard(product,pricing))}/>;
}
export function BrowseLink({href="/shop",children="View all"}:{href?:string;children?:string}) {
  return <Link href={href} className="browse-link">{children}<ArrowRight size={17}/></Link>;
}
export function Empty({title,children}:{title:string;children?:React.ReactNode}) {
  return <div className="empty panel"><h2>{title}</h2>{children}</div>;
}
