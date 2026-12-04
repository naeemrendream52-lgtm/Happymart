import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { money,shipmentStatuses } from "@/lib/presentation";
export const metadata={title:"Seller dashboard"};
export default async function Dashboard() {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") return <AdminDenied title="Seller dashboard" message="An approved seller account is required."/>;
  const [products,shipments]=await Promise.all([
    db.product.findMany({where:{sellerId:account.sellerId},include:{variants:true},orderBy:{name:"asc"}}),
    db.shipment.findMany({where:{sellerId:account.sellerId},include:{order:true,items:true},orderBy:{order:{createdAt:"desc"}}}),
  ]);
  return <div className="shell inner-page"><div className="page-intro"><p className="upper-label">{account.seller.name}</p><h1>Seller dashboard</h1><p>Manage your catalog, inventory and shipments.</p></div><div className="dashboard-grid"><section className="panel stack"><div className="section-head"><h2>Your products</h2><Link href="/seller/dashboard/products/new" className="button primary">Add product</Link></div>{products.length===0&&<p>Your catalog is empty.</p>}<ul className="manage-list">{products.map(product=><li key={product.id}><div><strong>{product.name}</strong><p>{product.variants.reduce((sum,v)=>sum+v.stock,0)} in stock · {product.active?"Listed":"Hidden"}</p></div><Link className="button secondary" href={"/seller/dashboard/products/"+product.id}>Edit <span className="sr-only">{product.name}</span></Link></li>)}</ul></section>
    <section className="panel stack"><h2>Your shipments</h2>{!shipments.length&&<p>No shipments yet.</p>}{shipments.map(shipment=>{
      const next=shipmentStatuses[shipmentStatuses.indexOf(shipment.status as (typeof shipmentStatuses)[number])+1];
      const ready=shipment.order.paymentMethod==="cod"||shipment.order.paymentStatus==="Paid";
      return <article className="manage-shipment stack" key={shipment.id}><div className="shipment-title"><h3>{shipment.order.reference}</h3><span className="status-pill">{shipment.status}</span></div><p>{shipment.order.paymentStatus} · {shipment.order.city}</p>{ready&&<p>{shipment.order.name} · {shipment.order.phone}<br/>{shipment.order.address}</p>}<ul>{shipment.items.map(item=><li key={item.id}>{item.product} · {item.variantName} × {item.quantity} · {money(item.quantity*item.unitPrice)}</li>)}</ul>{next&&ready&&<ManageForm endpoint="seller" action="fulfillment" id={shipment.id} label="Update fulfillment"><label>Shipment status<select name="status" defaultValue={shipment.status} key={shipment.status}><option>{shipment.status}</option><option>{next}</option></select></label></ManageForm>}{!ready&&<p>{shipment.status==="Cancelled"?"This card checkout expired.":"Awaiting verified payment."}</p>}</article>;
    })}</section></div></div>;
}
