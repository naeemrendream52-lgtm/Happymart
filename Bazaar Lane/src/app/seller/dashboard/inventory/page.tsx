import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { AdminDenied } from "@/components/portal";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/presentation";

export const metadata={title:"Seller inventory"};

const lowStock=5;
const labels={all:"All inventory",low:"Low stock",out:"Sold out"} as const;

export default async function SellerInventory({searchParams}:{searchParams:Promise<{stock?:string;q?:string;page?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") return <AdminDenied title="Seller inventory" message="An approved seller account is required."/>;
  const query=await searchParams;
  const stock=query.stock==="low"||query.stock==="out"?query.stock:"all";
  const q=typeof query.q==="string"?query.q.trim().slice(0,100):"";
  const requested=typeof query.page==="string"?Number(query.page):1;
  const page=Number.isSafeInteger(requested)?Math.max(1,Math.min(requested,10000)):1;
  const pageSize=20;
  const owner={product:{sellerId:account.sellerId}} satisfies Prisma.VariantWhereInput;
  const [total,low,out,matches]=await Promise.all([
    db.variant.count({where:owner}),
    db.variant.count({where:{...owner,stock:{gt:0,lte:lowStock}}}),
    db.variant.count({where:{...owner,stock:0}}),
    db.variant.findMany({
      where:{...owner,stock:stock==="low"?{gt:0,lte:lowStock}:stock==="out"?0:undefined,
        OR:q?[{label:{contains:q}},{product:{name:{contains:q}}}]:undefined},
      include:{product:{select:{id:true,name:true,active:true}}},orderBy:[{stock:"asc"},{product:{name:"asc"}},{id:"asc"}],
      skip:(page-1)*pageSize,take:pageSize+1,
    }),
  ]);
  function pageLink(number:number) {return "/seller/dashboard/inventory?"+new URLSearchParams({stock,q,page:String(number)});}
  return <div className="shell inner-page">
    <p className="crumb"><Link href="/seller/dashboard">Back to seller dashboard</Link></p>
    <div className="page-intro inventory-heading"><div><h1>Seller inventory</h1><p>Find variants to restock. Low stock means {lowStock} units or fewer.</p></div><a className="button secondary" href="/seller/dashboard/inventory/export" download>Download inventory CSV</a></div>
    <div className="inventory-stats" aria-label="Inventory totals">
      {([["all",total],["low",low],["out",out]] as const).map(([key,count])=><Link href={"/seller/dashboard/inventory?stock="+key} className="panel" aria-current={stock===key?"page":undefined} key={key}>
        <strong>{count}</strong><span>{labels[key]}</span>
      </Link>)}
    </div>
    <form action="/seller/dashboard/inventory" className="panel cod-filter">
      <label><span id="stock-filter">Stock status</span><select aria-labelledby="stock-filter" name="stock" defaultValue={stock}>
        {Object.entries(labels).map(([key,label])=><option value={key} key={key}>{label}</option>)}
      </select></label>
      <label>Search inventory<input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Product or variant"/></label>
      <button className="button primary">Filter inventory</button>
    </form>
    {!matches.length?<div className="panel empty"><h2>No matching variants</h2><Link className="text-link" href="/seller/dashboard/inventory">Reset filters</Link></div>:<ul className="panel manage-list inventory-list">
      {matches.slice(0,pageSize).map(variant=><li key={variant.id}>
        <div><h2>{variant.product.name}</h2><p>{variant.label} · {money(variant.price)} · {variant.product.active?"Listed":"Hidden"}</p></div>
        <div className="inventory-actions">
          <span className="status-pill">{variant.stock===0?"Sold out":variant.stock<=lowStock?variant.stock+" left · Low stock":variant.stock+" in stock"}</span>
          <Link className="button secondary" href={"/seller/dashboard/products/"+variant.product.id}>Edit stock <span className="sr-only">for {variant.product.name} {variant.label}</span></Link>
        </div>
      </li>)}
    </ul>}
    {(page>1||matches.length>pageSize)&&<nav className="compare-actions inventory-pagination" aria-label="Inventory pages">
      {page>1&&<Link className="button secondary" href={pageLink(page-1)}>Previous</Link>}
      {matches.length>pageSize&&<Link className="button secondary" href={pageLink(page+1)}>Next</Link>}
    </nav>}
  </div>;
}
