import Link from "next/link";
import { notFound } from "next/navigation";
import { Check,Package } from "lucide-react";
import { db } from "@/lib/db";
import { currentAccount,hasReceipt } from "@/lib/auth";
import { verifyCard } from "@/lib/commerce";
import { money } from "@/lib/presentation";
export const metadata={title:"Order details",robots:{index:false,follow:false}};
export default async function OrderPage({params,searchParams}:{params:Promise<{reference:string}>;searchParams:Promise<{access?:string}>}) {
  const [{reference},{access},account]=await Promise.all([params,searchParams,currentAccount()]);
  const order=await db.order.findUnique({where:{reference},include:{shipments:{include:{seller:true,items:true},orderBy:{seller:{name:"asc"}}}}});
  if (!order || !((account&&account.id===order.buyerId)||hasReceipt(access,order.id))) notFound();
  const status=await verifyCard(order);
  const expired=status==="Payment expired";
  return <div className="shell inner-page"><div className="panel receipt"><span className="receipt-icon"><Check/></span><h1>{status==="Awaiting payment"?"Order awaiting payment":expired?"Card checkout expired":"Order received"}</h1><p>Order reference <strong>{order.reference}</strong></p><p>{order.buyerId?"You can find this order in your account.":"Save this private link to return to your order and check shipment updates."}</p></div>
    <div className="purchase-layout receipt-layout"><section aria-label="Shipments" className="stack"><h2>Shipments</h2>{order.shipments.map(shipment=><article className="panel stack" key={shipment.id}><div className="shipment-title"><h3><Package size={18}/> {shipment.seller.name}</h3><span className="status-pill">{expired?"Cancelled":shipment.status}</span></div>{shipment.items.map(item=><div className="checkout-line" key={item.id}><div><strong>{item.product}</strong><p>{item.variantName} · Qty {item.quantity}</p></div><strong>{money(item.unitPrice*item.quantity)}</strong></div>)}<p className="muted">Delivery fee {money(shipment.fee)}</p></article>)}</section>
    <aside className="panel summary stack"><h2>Payment summary</h2><p>{order.paymentMethod==="cod"?"Cash on delivery":"Stripe test card"} · <strong>{status}</strong></p><dl className="totals"><div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div><div><dt>Voucher savings</dt><dd>{money(order.discount)}</dd></div><div><dt>Delivery fees</dt><dd>{money(order.delivery)}</dd></div><div className="total"><dt>Total</dt><dd>{money(order.total)}</dd></div></dl><p>Delivery to {order.city}, Pakistan</p><Link href="/shop" className="button secondary">Continue shopping</Link></aside></div></div>;
}
