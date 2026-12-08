import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { money,shipmentStatuses } from "@/lib/presentation";
export const metadata={title:"Seller dashboard"};
export default async function Dashboard({searchParams}:{searchParams:Promise<{productQuery?:string;productPage?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") return <AdminDenied title="Seller dashboard" message="An approved seller account is required."/>;
  const params=await searchParams;
  const productQuery=typeof params.productQuery==="string"?params.productQuery.trim().slice(0,100):"";
  const requested=typeof params.productPage==="string"?Number(params.productPage):1;
  const productPage=Number.isSafeInteger(requested)?Math.max(1,Math.min(requested,10000)):1;
  const pageSize=24;
  const productLink=(page:number)=>"/seller/dashboard?"+new URLSearchParams({productQuery,productPage:String(page)})+"#seller-products";
  const [products,shipments]=await Promise.all([
    db.product.findMany({where:{sellerId:account.sellerId,name:productQuery?{contains:productQuery}:undefined},
      include:{variants:{select:{stock:true}}},orderBy:[{createdAt:"asc"},{name:"asc"},{id:"asc"}],skip:(productPage-1)*pageSize,take:pageSize+1}),
    db.shipment.findMany({where:{sellerId:account.sellerId},include:{order:true,items:true},orderBy:{order:{createdAt:"desc"}}}),
  ]);
  return <div className="shell inner-page"><div className="page-intro"><p className="upper-label">{account.seller.name}</p><h1>Seller dashboard</h1><p>Manage your catalog, inventory and shipments.</p></div>
    <nav className="portal-links" aria-label="Seller tools">
      <Link href="/seller/dashboard/inventory" className="button secondary">Inventory</Link>
      <Link href="/seller/dashboard/returns" className="button secondary">Returns</Link>
    </nav><div className="dashboard-grid"><section className="panel stack" id="seller-products"><div className="section-head"><h2>Your products</h2><Link href="/seller/dashboard/products/new" className="button primary">Add product</Link></div><form action="/seller/dashboard#seller-products" className="stack">
      <label>Search your products<input type="search" name="productQuery" defaultValue={productQuery}/></label><button className="button secondary">Search products</button>
    </form>{products.length===0&&<p>{productQuery||productPage>1?"No matching products.":"Your catalog is empty."}</p>}<ul className="manage-list">{products.slice(0,pageSize).map(product=><li key={product.id}><div><strong>{product.name}</strong><p>{product.variants.reduce((sum,v)=>sum+v.stock,0)} in stock · {product.active?"Listed":"Hidden"}</p></div><Link className="button secondary" href={"/seller/dashboard/products/"+product.id}>Edit <span className="sr-only">{product.name}</span></Link></li>)}</ul><nav className="compare-actions" aria-label="Seller product pages">
      {productPage>1&&<Link className="button secondary" href={productLink(productPage-1)}>Previous products</Link>}
      {products.length>pageSize&&<Link className="button secondary" href={productLink(productPage+1)}>Next products</Link>}
    </nav></section>
    <section className="panel stack"><h2>Your shipments</h2>{!shipments.length&&<p>No shipments yet.</p>}{shipments.map(shipment=>{
      const next=shipmentStatuses[shipmentStatuses.indexOf(shipment.status as (typeof shipmentStatuses)[number])+1];
      const ready=shipment.order.paymentMethod==="cod"||shipment.order.paymentStatus==="Paid";
      return <article className="manage-shipment stack" key={shipment.id}><div className="shipment-title"><h3>{shipment.order.reference}</h3><span className="status-pill">{shipment.status}</span></div><p>{shipment.order.paymentStatus} · {shipment.order.city}</p>{ready&&<p>{shipment.order.name} · {shipment.order.phone}<br/>{shipment.order.address}</p>}<ul>{shipment.items.map(item=><li key={item.id}>{item.product} · {item.variantName} × {item.quantity} · {money(item.quantity*item.unitPrice)}</li>)}</ul>{next&&ready&&<ManageForm endpoint="seller" action="fulfillment" id={shipment.id} label="Update fulfillment"><label>Shipment status<select aria-label="Shipment status" name="status" defaultValue={shipment.status} key={shipment.status}><option>{shipment.status}</option><option>{next}</option></select></label>{next==="Shipped"&&<div className="two-fields"><label>Courier name<input name="courier" maxLength={60} autoComplete="off"/></label><label>Tracking number<input name="trackingCode" maxLength={80} autoComplete="off"/></label></div>}</ManageForm>}{shipment.courier&&shipment.trackingCode&&<p>{shipment.courier} tracking number <code>{shipment.trackingCode}</code></p>}{!ready&&<p>{shipment.status==="Cancelled"?"This card checkout expired.":"Awaiting verified payment."}</p>}</article>;
    })}</section></div></div>;
}
