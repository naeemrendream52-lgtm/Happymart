import Link from "next/link";
import { ChevronLeft,ChevronRight,SlidersHorizontal } from "lucide-react";
import { categories,listProducts } from "@/lib/catalog";
import { Empty,ProductGrid } from "./store";
type Query=Record<string,string|string[]|undefined>;
export async function Listing({params,scope,path,title,subtitle}:{params:Query;scope?:{sellerId?:string;category?:string};path:string;title:string;subtitle?:string}) {
  const [menu,result]=await Promise.all([categories(),listProducts(params,scope)]);
  const pageNumbers=[...new Set([1,result.page-1,result.page,result.page+1,result.totalPages])]
    .filter(page=>page>=1&&page<=result.totalPages).sort((a,b)=>a-b);
  function pageLink(page:number) {
    const query=new URLSearchParams();
    Object.entries(params).forEach(([key,value])=>{if(typeof value==="string"&&key!=="page"&&value) query.set(key,value);});
    query.set("page",String(page));
    return path+"?"+query.toString();
  }
  return <div className="shell inner-page"><p className="crumb"><Link href="/">Home</Link> / <Link href="/shop">Shop</Link></p><div className="page-intro"><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>
    <div className="list-layout"><aside className="panel filter"><h2><SlidersHorizontal size={17}/> Filters</h2><form action={path} className="stack">
      <label>Search<input name="q" type="search" defaultValue={result.q} placeholder="Product, brand or seller"/></label>
      {!scope?.category&&<label><span id="filter-category">Category</span><select name="category" aria-labelledby="filter-category" defaultValue={result.category}><option value="">All categories</option>{menu.map(c=><option value={c.slug} key={c.id}>{c.name}</option>)}</select></label>}
      <fieldset><legend>Price in PKR</legend><div className="two-fields"><label>Min<input name="min" type="number" min="0" defaultValue={result.min}/></label><label>Max<input name="max" type="number" min="0" defaultValue={result.max}/></label></div></fieldset>
      <label><span id="filter-availability">Availability</span><select name="availability" aria-labelledby="filter-availability" defaultValue={result.availability}><option value="">All products</option><option value="in-stock">In stock</option><option value="sold-out">Sold out</option></select></label>
      <label><span id="filter-sort">Sort by</span><select name="sort" aria-labelledby="filter-sort" defaultValue={result.sort}><option value="featured">Featured</option><option value="price-low">Price low to high</option><option value="price-high">Price high to low</option><option value="name">Name A to Z</option><option value="newest">Newest</option></select></label>
      <button className="button primary">Apply filters</button><Link href={path} className="text-link">Reset all filters</Link>
    </form></aside><section aria-label="Search results"><div className="listing-bar"><p>{result.total} {result.total===1?"product":"products"}{result.q&&<> for <strong>“{result.q}”</strong></>}</p>{result.totalPages>1&&<p>Page {result.page} of {result.totalPages}</p>}</div>
    {result.items.length?<ProductGrid items={result.items}/>:<Empty title="No products found"><p>Try a broader search or clear your filters.</p><Link href={path} className="button primary">Clear filters</Link></Empty>}
    {result.totalPages>1&&<nav className="pagination" aria-label="Product pages">{result.page>1&&<Link href={pageLink(result.page-1)} aria-label="Previous page"><ChevronLeft size={18}/></Link>}{pageNumbers.map((page,index)=><span className="pagination-part" key={page}>{index>0&&page>pageNumbers[index-1]+1&&<span aria-hidden="true">…</span>}<Link href={pageLink(page)} aria-current={result.page===page?"page":undefined}>{page}</Link></span>)}{result.page<result.totalPages&&<Link href={pageLink(result.page+1)} aria-label="Next page"><ChevronRight size={18}/></Link>}</nav>}
    </section></div></div>;
}
