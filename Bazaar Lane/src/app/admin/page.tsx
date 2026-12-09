import Link from "next/link";
import { redirect } from "next/navigation";
import type { Voucher } from "@prisma/client";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminDenied,pakistanTime } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
export const metadata={title:"Admin dashboard"};
function VoucherForm({voucher}:{voucher?:Voucher}) {
  return <ManageForm endpoint="admin" action="voucher" id={voucher?.code} label={voucher?"Save voucher":"Create voucher"}><label>Voucher code<input name="code" defaultValue={voucher?.code} required/></label><div className="two-fields"><label>Discount in PKR<input name="amount" type="number" min="1" defaultValue={voucher?.amount} required/></label><label>Minimum subtotal<input name="minSubtotal" type="number" min="0" defaultValue={voucher?.minSubtotal} required/></label></div><div className="two-fields"><label>Starts (PKT)<input name="startsAt" type="datetime-local" defaultValue={pakistanTime(voucher?.startsAt??null)} required/></label><label>Ends (PKT)<input name="endsAt" type="datetime-local" defaultValue={pakistanTime(voucher?.endsAt??null)} required/></label></div><label className="choice"><input name="active" type="checkbox" defaultChecked={voucher?.active??true}/> Active</label></ManageForm>;
}
export default async function Admin({searchParams}:{searchParams:Promise<{dealQuery?:string;dealPage?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="admin") return <AdminDenied title="Admin dashboard" message="An administrator account is required."/>;
  const params=await searchParams;
  const dealQuery=typeof params.dealQuery==="string"?params.dealQuery.trim().slice(0,100):"";
  const requested=typeof params.dealPage==="string"?Number(params.dealPage):1;
  const dealPage=Number.isSafeInteger(requested)?Math.max(1,Math.min(requested,10000)):1;
  const pageSize=24;
  const [categories,sellers,vouchers,products]=await Promise.all([
    db.category.findMany({orderBy:{name:"asc"}}),db.seller.findMany({orderBy:{name:"asc"}}),db.voucher.findMany(),
    db.product.findMany({where:{name:dealQuery?{contains:dealQuery}:undefined},include:{seller:{select:{name:true}}},
      orderBy:[{createdAt:"asc"},{name:"asc"},{id:"asc"}],skip:(dealPage-1)*pageSize,take:pageSize+1}),
  ]);
  const dealLink=(page:number)=>"/admin?"+new URLSearchParams({dealQuery,dealPage:String(page)})+"#deals-admin";
  return <div className="shell inner-page"><div className="page-intro"><h1>Admin dashboard</h1><p>Manage marketplace categories, seller approvals and promotions.</p></div><nav className="portal-links" aria-label="Admin sections"><Link href="/admin/cod">COD reconciliation</Link><Link href="/admin/reviews">Review moderation</Link><a href="#categories">Categories</a><a href="#sellers">Sellers</a><a href="#vouchers">Vouchers</a><a href="#deals-admin">Product deals</a></nav><div className="dashboard-grid">
    <section className="panel stack" id="categories"><h2>Categories</h2><details><summary>Add category</summary><ManageForm endpoint="admin" action="category" label="Create category"><label>Name<input name="name" required/></label><label>URL slug<input name="slug"/></label><label className="choice"><input name="active" type="checkbox" defaultChecked/> Active</label></ManageForm></details>{categories.map(category=><details key={category.id}><summary>{category.name} · {category.active?"Active":"Archived"}</summary><ManageForm endpoint="admin" action="category" id={category.id} label="Save category"><label>Name<input name="name" required defaultValue={category.name}/></label><label>URL slug<input name="slug" defaultValue={category.slug}/></label><label className="choice"><input name="active" type="checkbox" defaultChecked={category.active}/> Active</label></ManageForm></details>)}</section>
    <section className="panel stack" id="sellers"><h2>Sellers</h2>{sellers.map(seller=><details key={seller.id}><summary>{seller.name} · {seller.status}</summary><ManageForm endpoint="admin" action="seller" id={seller.id} label="Save seller status"><label>Seller status<select name="status" defaultValue={seller.status}><option value="pending">Pending approval</option><option value="approved">Approved</option><option value="suspended">Suspended</option></select></label></ManageForm></details>)}</section>
    <section className="panel stack" id="vouchers"><h2>Vouchers</h2><details><summary>Add voucher</summary><VoucherForm/></details>{vouchers.map(voucher=><details key={voucher.code}><summary>{voucher.code}</summary><VoucherForm voucher={voucher}/></details>)}</section>
    <section className="panel stack" id="deals-admin"><h2>Product deals</h2><p>Schedule prices in Pakistan time.</p><form action="/admin#deals-admin" className="stack"><label>Search products for deals<input type="search" name="dealQuery" defaultValue={dealQuery}/></label><button className="button secondary">Search products</button></form>
    {!products.length&&<p>No matching products.</p>}{products.slice(0,pageSize).map(product=><details key={product.id}><summary>{product.name} · {product.seller.name}</summary><ManageForm endpoint="admin" action="deal" id={product.id} label="Save deal"><label>Discount (%)<input name="dealPercent" type="number" min="1" max="90" defaultValue={product.dealPercent??""}/></label><div className="two-fields"><label>Starts (PKT)<input name="dealStart" type="datetime-local" defaultValue={pakistanTime(product.dealStart)}/></label><label>Ends (PKT)<input name="dealEnd" type="datetime-local" defaultValue={pakistanTime(product.dealEnd)}/></label></div><label className="choice"><input type="checkbox" name="clear"/> Remove this deal</label></ManageForm></details>)}
    <nav className="compare-actions" aria-label="Deal product pages">
      {dealPage>1&&<Link className="button secondary" href={dealLink(dealPage-1)}>Previous products</Link>}
      {products.length>pageSize&&<Link className="button secondary" href={dealLink(dealPage+1)}>Next products</Link>}
    </nav></section>
  </div></div>;
}
