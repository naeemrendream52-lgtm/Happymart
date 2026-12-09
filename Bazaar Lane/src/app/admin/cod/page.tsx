import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { Empty } from "@/components/store";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPakistanDateTime, money } from "@/lib/presentation";

export const metadata={title:"Cash-on-delivery reconciliation"};

export default async function CodPage({searchParams}:{searchParams:Promise<{view?:string;reference?:string;page?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="admin") return <AdminDenied title="Cash-on-delivery reconciliation" message="An administrator account is required."/>;
  const query=await searchParams;
  const view=query.view==="collected"?"collected":query.view==="awaiting"?"awaiting":"ready";
  const reference=typeof query.reference==="string"?query.reference.trim().slice(0,40):"";
  const requested=Number(query.page);
  const page=Number.isSafeInteger(requested)?Math.max(1,Math.min(requested,10000)):1;
  const pageSize=20;
  const criteria:Record<typeof view,Prisma.OrderWhereInput>={
    ready:{paymentStatus:"Due on delivery",shipments:{some:{},every:{status:"Delivered"}}},
    awaiting:{paymentStatus:"Due on delivery",shipments:{some:{status:{not:"Delivered"}}}},
    collected:{paymentStatus:"Collected"},
  };
  const orders=await db.order.findMany({
    where:{paymentMethod:"cod",reference:reference?{contains:reference}:undefined,...criteria[view]},
    orderBy:[{createdAt:"desc"},{id:"desc"}],
    skip:(page-1)*pageSize,take:pageSize+1,
    include:{shipments:{select:{status:true}},codReconciliation:{include:{recordedBy:{select:{name:true}}}}},
  });
  function pageLink(number:number) {
    return "/admin/cod?"+new URLSearchParams({view,reference,page:String(number)});
  }
  return <div className="shell inner-page">
    <p className="crumb"><Link href="/admin">Back to admin dashboard</Link></p>
    <div className="page-intro"><h1>Cash-on-delivery reconciliation</h1><p>Record the courier settlement once every shipment in an order is delivered.</p></div>
    <form className="panel cod-filter" action="/admin/cod">
      <label><span id="cod-filter-label">View</span><select name="view" aria-labelledby="cod-filter-label" defaultValue={view}>
        <option value="ready">Ready to reconcile</option><option value="awaiting">Awaiting delivery</option><option value="collected">Collected</option>
      </select></label>
      <label>Order reference<input type="search" name="reference" defaultValue={reference} maxLength={40} placeholder="BL-…"/></label>
      <button type="submit" className="button primary">Filter orders</button>
    </form>
    <div className="stack cod-orders">
      {!orders.length&&<Empty title="No matching orders"><p>Try another view or clear the order reference.</p><Link href="/admin/cod" className="text-link">Reset filters</Link></Empty>}
      {orders.slice(0,pageSize).map(order=>{
        const delivered=order.shipments.filter(shipment=>shipment.status==="Delivered").length;
        const record=order.codReconciliation;
        return <article className="panel stack" key={order.id} aria-label={order.reference}>
          <div className="shipment-title"><h2>{order.reference}</h2><strong>{money(order.total)}</strong></div>
          <p className="muted">{order.city} · {delivered} of {order.shipments.length} shipments delivered</p>
          {record&&<dl className="totals cod-record"><div><dt>Collected</dt><dd>{money(record.amount)}</dd></div><div><dt>Settlement reference</dt><dd>{record.reference}</dd></div><div><dt>Recorded by</dt><dd>{record.recordedBy.name}</dd></div><div><dt>Recorded at</dt><dd>{formatPakistanDateTime(record.recordedAt)}</dd></div></dl>}
          {view==="ready"&&!record&&<details><summary>Record cash collection</summary><ManageForm endpoint="admin" action="reconcile-cod" id={order.id} label="Confirm collection">
            <div className="two-fields"><label>Collected amount in PKR<input name="amount" type="number" min="0" step="1" required/></label><label>Courier settlement reference<input name="reference" minLength={3} maxLength={80} required/></label></div>
          </ManageForm></details>}
        </article>;
      })}
    </div>
    {(page>1||orders.length>pageSize)&&<nav className="pagination" aria-label="Cash-on-delivery orders">{page>1&&<Link className="button secondary" href={pageLink(page-1)}>Previous</Link>}{orders.length>pageSize&&<Link className="button secondary" href={pageLink(page+1)}>Next</Link>}</nav>}
  </div>;
}
