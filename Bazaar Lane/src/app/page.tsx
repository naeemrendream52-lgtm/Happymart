import Link from "next/link";
import { ArrowRight, MapPin, PackageCheck, Store, Zap } from "lucide-react";
import { BrowseLink,CategoryTiles,ProductGrid } from "@/components/store";
import { DealClock } from "@/components/ui";
import { RecentlyViewed } from "@/components/saved-products";
import { categories,homeCatalog } from "@/lib/catalog";
const categoryOrder=["electronics","mobile-accessories","fashion","beauty","home","groceries","sports-outdoors","books-stationery","toys-games","pet-supplies","travel-essentials"];
const categoryRank=new Map(categoryOrder.map((slug,index)=>[slug,index]));
export default async function Home() {
  const [menu,{deals,featured,dealEnd}]=await Promise.all([categories(),homeCatalog()]);
  menu.sort((a,b)=>(categoryRank.get(a.slug)??categoryOrder.length)-(categoryRank.get(b.slug)??categoryOrder.length));
  const featuredCategories=menu.slice(0,categoryOrder.length);
  const otherCategories=menu.slice(categoryOrder.length);
  return <div className="shell home">
    <section className="hero"><div className="hero-copy"><p className="kicker"><span/> THE EVERYDAY BAZAAR</p><h1>Good finds.<br/><em>Great prices.</em></h1><p>Discover tech, style and everyday favourites from independent sellers across Pakistan.</p><Link href="/shop" className="button primary">Shop the bazaar <ArrowRight size={18}/></Link></div></section>
    <div className="benefits"><span><MapPin/> Delivery across Pakistan</span><span><PackageCheck/> Cash on delivery</span><span><Store/> Independent stores</span></div>
    <section className="section"><div className="section-head"><h2>Shop by category</h2><BrowseLink>All categories</BrowseLink></div><CategoryTiles categories={featuredCategories}/>
      {otherCategories.length>0&&<details className="category-directory">
        <summary>Browse {otherCategories.length} more {otherCategories.length===1?"category":"categories"}</summary>
        <CategoryTiles categories={otherCategories}/>
      </details>}
    </section>
    <section className="section flash" id="deals"><div className="section-head"><div className="flash-heading"><div className="bolt"><Zap size={22} fill="currentColor"/></div><div><h2>Flash Deals</h2><p>Limited-time prices from across the bazaar</p></div></div>{dealEnd&&<div className="timer"><span>Next deal ends in</span><DealClock end={dealEnd}/></div>}</div>{deals.length?<ProductGrid items={deals}/>:<p className="panel">No flash deals right now. <Link href="/shop">Browse all products</Link></p>}</section>
    <section className="section"><div className="section-head"><div><h2>Find your next favourite</h2><p>Everyday picks from shops around Pakistan</p></div><BrowseLink>Browse all products</BrowseLink></div><ProductGrid items={featured}/></section>
    <RecentlyViewed/>
  </div>;
}
