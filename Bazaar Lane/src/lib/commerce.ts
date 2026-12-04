import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { activeDeal, productPrice, publicProduct } from "./catalog";
import { cities, isCity } from "./presentation";
import { receiptToken } from "./auth";
export class CommerceError extends Error {}
type Line = {id:string;quantity:number};
type Delivery = {name:string;email:string;phone:string;address:string;city:string};
function getText(value: unknown,limit:number) { return typeof value==="string" ? value.trim().slice(0,limit) : ""; }
export function checkoutInput(raw: unknown) {
  if (!raw || typeof raw!=="object") throw new CommerceError("Your checkout form is incomplete.");
  const input = raw as Record<string,unknown>;
  if (!Array.isArray(input.lines)||!input.lines.length||input.lines.length>48) throw new CommerceError("Select at least one item to continue.");
  const ids = new Set<string>();
  const lines = input.lines.map((unknownLine:unknown):Line=>{
    const line = unknownLine as Partial<Line> | null;
    if (!line || typeof line.id!=="string" || !/^[a-z0-9_-]{5,64}$/i.test(line.id) || ids.has(line.id) || !Number.isSafeInteger(line.quantity) || line.quantity!<1 || line.quantity!>20) throw new CommerceError("One of the cart quantities is invalid.");
    ids.add(line.id);
    return {id:line.id,quantity:line.quantity!};
  }).sort((a,b)=>a.id.localeCompare(b.id));
  const city = getText(input.city,30);
  if (!isCity(city)) throw new CommerceError("Choose a supported delivery city.");
  return {lines,city,voucher:getText(input.voucher,30).toUpperCase()};
}
export async function quoteCart(connection: Prisma.TransactionClient,raw:unknown) {
  const {lines,city,voucher} = checkoutInput(raw);
  const now = new Date();
  const variants = await connection.variant.findMany({where:{id:{in:lines.map(line=>line.id)},product:publicProduct},include:{product:{include:{seller:true}}}});
  const priced = lines.map(line=>{
    const variant = variants.find(candidate=>candidate.id===line.id);
    if (!variant || variant.stock<line.quantity) throw new CommerceError(variant ? variant.product.name+" ("+variant.label+") has only "+variant.stock+" available." : "An item in your selection is no longer available.");
    const {product} = variant;
    const unitPrice = productPrice(variant.price,activeDeal(product,now));
    return {id:variant.id,quantity:line.quantity,variant:variant.label,product:product.name,unitPrice,seller:product.seller.name,sellerId:product.sellerId};
  });
  const subtotal = priced.reduce((total,line)=>total+line.unitPrice*line.quantity,0);
  const groups = [...new Set(priced.map(line=>line.sellerId))];
  const fee = cities[city].fee;
  const delivery = groups.length*fee;
  const campaign = voucher ? await connection.voucher.findUnique({where:{code:voucher}}) : null;
  let voucherError = "";
  if (voucher && (!campaign || !campaign.active || campaign.startsAt>now || campaign.endsAt<=now)) voucherError = "This voucher is unavailable or has expired.";
  else if (campaign && subtotal<campaign.minSubtotal) voucherError = "This voucher requires a higher merchandise subtotal.";
  const discount = campaign && !voucherError ? Math.min(campaign.amount,subtotal) : 0;
  return {priced,subtotal,discount,delivery,fee,total:subtotal+delivery-discount,groups,voucher:discount?voucher:null,voucherError,city};
}
export const cardEnabled = () => Boolean(process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_") && process.env.SITE_URL);
export async function placeOrder(raw: Record<string,unknown>,buyerId?:string) {
  const input = checkoutInput(raw);
  const key = getText(raw.key,60);
  if (!/^[0-9a-f-]{36}$/.test(key)) throw new CommerceError("Refresh checkout and try again.");
  const delivery: Delivery = {name:getText(raw.name,100),email:getText(raw.email,150).toLowerCase(),phone:getText(raw.phone,30),address:getText(raw.address,250),city:input.city};
  if (delivery.name.length<2 || delivery.address.length<8 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(delivery.email) || !/^\+?[\d ()-]{9,22}$/.test(delivery.phone) || delivery.phone.replace(/\D/g,"").length<10) throw new CommerceError("Enter a valid name, email, Pakistani phone number and street address.");
  const paymentMethod = raw.method === "card" ? "card" : "cod";
  if (paymentMethod==="card"&&!cardEnabled()) throw new CommerceError("Card checkout is unavailable.");
  const fingerprint = createHash("sha256").update(JSON.stringify({input,delivery,paymentMethod,buyerId})).digest("hex");
  const verify = <T extends {fingerprint:string}>(order:T) => {
    if (order.fingerprint!==fingerprint) throw new CommerceError("This checkout was already submitted with different details. Start a fresh checkout before changing them.");
    return order;
  };
  let order;
  for (let attempt=0;attempt<4;attempt++) {
    try {
      order = await db.$transaction(async tx=>{
        const existing = await tx.order.findUnique({where:{checkoutKey:key}});
        if (existing) return verify(existing);
        const quote = await quoteCart(tx,raw);
        if (quote.voucherError) throw new CommerceError(quote.voucherError);
        if (typeof raw.expectedTotal!=="number" || raw.expectedTotal!==quote.total) throw new CommerceError("Your total changed. Review the updated order summary and try again.");
        for (const line of quote.priced) {
          const updated = await tx.variant.updateMany({where:{id:line.id,stock:{gte:line.quantity}},data:{stock:{decrement:line.quantity}}});
          if (!updated.count) throw new CommerceError("Stock changed. Review your cart and try again.");
        }
        return tx.order.create({data:{
          ...delivery,checkoutKey:key,fingerprint,buyerId,subtotal:quote.subtotal,discount:quote.discount,delivery:quote.delivery,total:quote.total,voucher:quote.voucher,
          reference:"BL-"+randomBytes(5).toString("hex").toUpperCase(),paymentMethod,paymentStatus:paymentMethod==="cod"?"Due on delivery":"Awaiting payment",
          shipments:{create:quote.groups.map(sellerId=>({sellerId,fee:quote.fee,items:{create:quote.priced.filter(line=>line.sellerId===sellerId).map(line=>({variantId:line.id,product:line.product,variantName:line.variant,unitPrice:line.unitPrice,quantity:line.quantity}))}}))},
        }});
      });
      break;
    } catch (error) {
      if (error instanceof CommerceError) throw error;
      const code = (error as {code?:string}).code;
      if (!["P2002","P1008","P2028","P2034"].includes(code??"") && !/socket timeout|database is locked/i.test(String(error))) throw error;
      const existing = await db.order.findUnique({where:{checkoutKey:key}}).catch(()=>null);
      if (existing) {order=verify(existing);break;}
      await new Promise(resolve=>setTimeout(resolve,40*(attempt+1)));
    }
  }
  if (!order) throw new CommerceError("Checkout is busy. Retry the same submission.");
  const receipt = "/orders/"+order.reference+"?access="+encodeURIComponent(receiptToken(order.id));
  if (order.paymentMethod==="cod" || order.paymentStatus==="Paid") return {url:receipt};
  return {url:await cardLink(order,receipt)};
}
type CardSession = {id:string;url:string|null;payment_status:string;status:string;amount_total:number;currency:string;client_reference_id:string;livemode:boolean};
async function stripe(path:string,init?:{body?:URLSearchParams;key?:string}):Promise<CardSession> {
  const secret=process.env.STRIPE_TEST_SECRET_KEY;
  if (!secret?.startsWith("sk_test_")) throw new CommerceError("Card checkout is unavailable.");
  const headers:Record<string,string>={Authorization:"Bearer "+secret};
  if (init?.key) headers["Idempotency-Key"]=init.key;
  const result = await fetch("https://api.stripe.com/v1/checkout/sessions"+path,{method:init?.body?"POST":"GET",body:init?.body,headers,cache:"no-store",signal:AbortSignal.timeout(15000)});
  if (!result.ok) throw new CommerceError("The card provider is unavailable. Retry checkout to continue the same order.");
  return result.json();
}
async function cardLink(order:{id:string;reference:string;total:number;paymentSession:string|null;createdAt:Date},receipt:string) {
  if (order.paymentSession) {
    const existing=await stripe("/"+encodeURIComponent(order.paymentSession));
    if (!existing.livemode && existing.status==="open" && existing.url?.startsWith("https://checkout.stripe.com/")) return existing.url;
    return receipt;
  }
  const origin = new URL(process.env.SITE_URL!).origin;
  const signature=receiptTokenForCard(order.id,order.createdAt);
  const stableReceipt="/orders/"+order.reference+"?access="+encodeURIComponent(signature);
  const body = new URLSearchParams({mode:"payment",success_url:origin+stableReceipt,cancel_url:origin+stableReceipt,client_reference_id:order.reference,
    "payment_method_types[0]":"card","line_items[0][quantity]":"1","line_items[0][price_data][currency]":"pkr",
    "line_items[0][price_data][unit_amount]":String(order.total*100),"line_items[0][price_data][product_data][name]":"Bazaar Lane order "+order.reference});
  const session=await stripe("",{body,key:"bazaar-"+order.id});
  if (session.livemode || !session.url?.startsWith("https://checkout.stripe.com/")) throw new CommerceError("The test card provider returned an invalid session.");
  await db.order.update({where:{id:order.id},data:{paymentSession:session.id}});
  return session.url;
}
function receiptTokenForCard(id:string,createdAt:Date) { return receiptToken(id,Math.floor(createdAt.getTime()/1000)+30*86400); }
export async function verifyCard(order:{id:string;reference:string;total:number;paymentSession:string|null;paymentStatus:string;paymentMethod:string}) {
  if (order.paymentMethod!=="card" || order.paymentStatus!=="Awaiting payment" || !order.paymentSession || !cardEnabled()) return order.paymentStatus;
  const session=await stripe("/"+encodeURIComponent(order.paymentSession)).catch(()=>null);
  return session?reconcileCard(session,order):order.paymentStatus;
}
type CardOrder = {id:string;reference:string;total:number;paymentSession:string|null;paymentStatus:string;paymentMethod:string};
async function reconcileCard(session:CardSession,order:CardOrder) {
  if (order.paymentStatus!=="Awaiting payment" || order.paymentMethod!=="card" || session.livemode!==false || session.id!==order.paymentSession || session.client_reference_id!==order.reference || session.currency!=="pkr" || session.amount_total!==order.total*100) return order.paymentStatus;
  if (session.payment_status==="paid") {
    await db.order.updateMany({where:{id:order.id,paymentStatus:"Awaiting payment"},data:{paymentStatus:"Paid"}});
  } else if (session.status==="expired") {
    await db.$transaction(async tx=>{
      const change=await tx.order.updateMany({where:{id:order.id,paymentStatus:"Awaiting payment"},data:{paymentStatus:"Payment expired"}});
      if (!change.count) return;
      const items=await tx.orderItem.findMany({where:{shipment:{orderId:order.id}}});
      for (const item of items) await tx.variant.update({where:{id:item.variantId},data:{stock:{increment:item.quantity}}});
      await tx.shipment.updateMany({where:{orderId:order.id},data:{status:"Cancelled"}});
    });
  }
  return (await db.order.findUniqueOrThrow({where:{id:order.id},select:{paymentStatus:true}})).paymentStatus;
}
export async function reconcileCardEvent(session:CardSession) {
  if (session.livemode!==false || typeof session.id!=="string") return;
  let order=await db.order.findUnique({where:{paymentSession:session.id}});
  if (!order && session.client_reference_id) {
    const candidate=await db.order.findUnique({where:{reference:session.client_reference_id}});
    if (candidate?.paymentMethod==="card" && candidate.paymentSession===null && candidate.total*100===session.amount_total && session.currency==="pkr") {
      await db.order.updateMany({where:{id:candidate.id,paymentSession:null},data:{paymentSession:session.id}});
      order=await db.order.findUnique({where:{paymentSession:session.id}});
    }
  }
  if (order) await reconcileCard(session,order);
}
