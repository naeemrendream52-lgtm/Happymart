import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { currentAccount } from "./auth";
import { catalogImage,shipmentStatuses } from "./presentation";
import { parseProductMediaPath } from "./product-media";
import { discardProductPhoto,uploadProductPhoto } from "./s3";
import { readSellerForm } from "./seller-form";
export const field=(data:FormData,key:string,max=150)=>String(data.get(key)??"").trim().slice(0,max);
export const slugify=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export class ManageError extends Error {constructor(message:string,public status=400){super(message);}}
function integer(raw:FormData,key:string,min:number,max:number) {
  const value=field(raw,key,16);
  const result=Number(value);
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(result)||result<min||result>max) throw new ManageError("Enter a valid "+key+".");
  return result;
}
function date(raw:FormData,key:string) {
  const value=field(raw,key,30);
  const result=new Date(value+"+05:00");
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)||!Number.isFinite(result.getTime())) throw new ManageError("Enter both dates in Pakistan time.");
  return result;
}
export async function sellerAction(httpRequest:Request) {
  const account=await currentAccount();
  if(account?.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") throw new ManageError("Approved seller access is required.",403);
  const sellerId=account.sellerId;
  const data=await readSellerForm(httpRequest);
  const id=field(data,"id");
  const action=field(data,"action");
  if(action==="return-status") {
    const next=field(data,"status");
    const response=String(data.get("response")??"").trim();
    if(response.length>1000) throw new ManageError("Keep the seller response to 1,000 characters.");
    if(next==="declined"&&!response) throw new ManageError("Explain why the request was declined.");
    if(next==="approved"&&!response) throw new ManageError("Include return instructions for the buyer.");
    const request=await db.returnRequest.findFirst({where:{id,orderItem:{shipment:{sellerId}}}});
    if(!request) throw new ManageError("This return does not belong to your store.",403);
    if(request.status===next&&(!response||request.response===response)) return {};
    const allowed=(request.status==="requested"&&(next==="approved"||next==="declined")) || (request.status==="approved"&&next==="received");
    if(!allowed) throw new ManageError("This return status cannot be changed to that state.",409);
    const result=await db.returnRequest.updateMany({
      where:{id,status:request.status,orderItem:{shipment:{sellerId}}},
      data:{status:next,response:response||undefined},
    });
    if(!result.count) throw new ManageError("The return changed. Refresh and try again.",409);
    return {};
  }
  if(action==="create"||action==="product") {
    const name=field(data,"name",100),brand=field(data,"brand",80),description=field(data,"description",1200);
    const categoryId=field(data,"categoryId"),image=field(data,"image",1000);
    const specs=JSON.stringify(field(data,"specs",1500).split(/\r?\n/).filter(Boolean));
    if(name.length<2||!brand||!description||!slugify(name)) throw new ManageError("Enter a product name, brand and description.");
    const current=action==="product"?await db.product.findFirst({where:{id,sellerId},select:{image:true}}):null;
    if(action==="product"&&!current) throw new ManageError("This product does not belong to your store.",403);
    const file=data.get("imageFile");
    const upload=file instanceof File&&file.size>0;
    if(!upload&&image&&catalogImage(image)!==image) throw new ManageError("Use a valid HTTPS image or existing catalog image.");
    const storedImage=parseProductMediaPath(image);
    if(!upload&&storedImage&&(storedImage.sellerId!==sellerId||current?.image!==image)) {
      throw new ManageError("Upload a photo or keep the image already attached to this product.");
    }
    if(!await db.category.findFirst({where:{id:categoryId,active:true}})) throw new ManageError("Choose an active category.");
    let variant:{label:string;price:number;stock:number}|undefined;
    if(action==="create") {
      const label=field(data,"label",60);
      if(!label) throw new ManageError("Enter the first variant name.");
      variant={label,price:integer(data,"price",1,2000000),stock:integer(data,"stock",0,100000)};
    }
    const uploaded=upload?await uploadProductPhoto(sellerId,file):undefined;
    const update={name,brand,description,categoryId,image:uploaded??(image||"/product-placeholder.svg"),specs,active:data.has("active")};
    try {
      if(variant) {
        const product=await db.product.create({data:{...update,sellerId,slug:slugify(name)+"-"+randomBytes(3).toString("hex"),variants:{create:variant}}});
        return {productId:product.id};
      }
      if(!(await db.product.updateMany({where:{id,sellerId,image:current?.image},data:update})).count) {
        throw new ManageError("The product image changed. Refresh and try again.",409);
      }
      return {productId:id};
    } catch(error) {
      if(uploaded) await discardProductPhoto(uploaded).catch(cleanup=>{
        console.error("Could not remove an unused product photo.",(cleanup as Error).name);
      });
      throw error;
    }
  }
  if(action==="stock") {
    const stock=integer(data,"stock",0,100000);
    const price=integer(data,"price",1,2000000);
    if(!(await db.variant.updateMany({where:{id,product:{sellerId}},data:{stock,price}})).count) throw new ManageError("This variant does not belong to your store.",403);
    return {};
  }
  if(action==="variant") {
    const label=field(data,"label",60);
    if(!label) throw new ManageError("Enter a variant name.");
    const price=integer(data,"price",1,2000000),stock=integer(data,"stock",0,100000);
    await db.$transaction(async tx=>{
      const product=await tx.product.findFirst({where:{id,sellerId},select:{id:true}});
      if(!product) throw new ManageError("This product does not belong to your store.",403);
      if(await tx.variant.findUnique({where:{productId_label:{productId:id,label}}})) throw new ManageError("That variant name already exists.");
      await tx.variant.create({data:{productId:id,label,price,stock}});
    });
    return {productId:id};
  }
  if(action==="fulfillment") {
    const status=field(data,"status") as (typeof shipmentStatuses)[number];
    if(!shipmentStatuses.includes(status)) throw new ManageError("Select a valid shipment status.");
    const shipment=await db.shipment.findFirst({where:{id,sellerId},include:{order:{select:{paymentMethod:true,paymentStatus:true}}}});
    if(!shipment) throw new ManageError("This shipment does not belong to your store.",403);
    if(shipment.order.paymentMethod==="card"&&shipment.order.paymentStatus!=="Paid") throw new ManageError("Payment is pending for this shipment.");
    const previous=shipmentStatuses.indexOf(shipment.status as (typeof shipmentStatuses)[number]);
    const next=shipmentStatuses.indexOf(status);
    if(previous<0 || next<previous || next>previous+1) throw new ManageError("Move fulfillment forward one step at a time.");
    if(next===previous) return {};
    const now=new Date();
    const courier=String(data.get("courier")??"").trim();
    const trackingCode=String(data.get("trackingCode")??"").trim();
    if(status==="Shipped" && (courier.length<2 || courier.length>60 || !/^[a-z\d][a-z\d -]{1,78}[a-z\d]$/i.test(trackingCode))) {
      throw new ManageError("Enter a courier name and a tracking number using letters, numbers, spaces or hyphens.");
    }
    const event=status==="Packed"?{packedAt:now}:status==="Shipped"?{shippedAt:now,courier,trackingCode}:{deliveredAt:now};
    if(!(await db.shipment.updateMany({where:{id,sellerId,status:shipment.status},data:{status,...event}})).count) throw new ManageError("The shipment changed. Refresh and try again.",409);
    return {};
  }
  throw new ManageError("Unknown seller action.");
}
export async function adminAction(data:FormData) {
  const admin=await currentAccount();
  if(admin?.role!=="admin") throw new ManageError("Admin access is required.",403);
  const action=field(data,"action"),id=field(data,"id");
  if(action==="moderate-review") {
    const status=field(data,"status");
    const revision=integer(data,"revision",1,2147483647);
    if(status!=="published"&&status!=="hidden") throw new ManageError("Choose a valid moderation decision.");
    const result=await db.productReview.updateMany({where:{id,revision},data:{status,revision:{increment:1}}});
    if(!result.count) throw new ManageError("This review changed. Refresh before moderating it.",409);
    return;
  }
  if(action==="reconcile-cod") {
    const amount=integer(data,"amount",0,Number.MAX_SAFE_INTEGER);
    const reference=String(data.get("reference")??"").trim();
    if(!/^[a-z\d][a-z\d ./_-]{1,78}[a-z\d]$/i.test(reference)) throw new ManageError("Enter a courier settlement reference between 3 and 80 characters.");
    const order=await db.order.findFirst({where:{id,paymentMethod:"cod"},select:{total:true}});
    if(!order) throw new ManageError("Cash-on-delivery order unavailable.",404);
    if(order.total!==amount) throw new ManageError("The collected amount must match the order total.");
    try {
      await db.order.update({
        where:{id,paymentStatus:"Due on delivery",shipments:{some:{},every:{status:"Delivered"}}},
        data:{paymentStatus:"Collected",codReconciliation:{create:{amount,reference,recordedById:admin.id}}},
      });
    } catch(error) {
      if(!["P2025","P2002"].includes((error as {code?:string}).code??"")) throw error;
      const recorded=await db.codReconciliation.findUnique({where:{orderId:id}});
      if(recorded?.reference===reference && recorded.amount===amount) return;
      throw new ManageError(recorded?"Payment is already reconciled for this order.":"Deliver every shipment before recording the collection.",409);
    }
    return;
  }
  if(action==="category") {
    const name=field(data,"name",80),slug=slugify(field(data,"slug",80)||name);
    if(name.length<2||!slug) throw new ManageError("Enter a category name and URL slug.");
    const values={name,slug,active:data.has("active")};
    if(id) await db.category.update({where:{id},data:values});
    else await db.category.create({data:values});
    return;
  }
  if(action==="seller") {
    const status=field(data,"status");
    if(!["pending","approved","suspended"].includes(status)) throw new ManageError("Select a valid seller status.");
    await db.seller.update({where:{id},data:{status}});
    return;
  }
  if(action==="voucher") {
    const code=field(data,"code",30).toUpperCase();
    if(!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new ManageError("Enter a voucher code using letters, numbers, underscores or hyphens.");
    const startsAt=date(data,"startsAt"),endsAt=date(data,"endsAt");
    if(endsAt<=startsAt) throw new ManageError("The voucher must end after it starts.");
    const values={code,active:data.has("active"),startsAt,endsAt,amount:integer(data,"amount",1,100000),minSubtotal:integer(data,"minSubtotal",0,2000000)};
    if(id) await db.voucher.update({where:{code:id},data:values});
    else await db.voucher.create({data:values});
    return;
  }
  if(action==="deal") {
    if(data.has("clear")) {
      await db.product.update({where:{id},data:{dealPercent:null,dealStart:null,dealEnd:null}});
      return;
    }
    const dealStart=date(data,"dealStart"),dealEnd=date(data,"dealEnd");
    if(dealEnd<=dealStart) throw new ManageError("The deal must end after it starts.");
    await db.product.update({where:{id},data:{dealStart,dealEnd,dealPercent:integer(data,"dealPercent",1,90)}});
    return;
  }
  throw new ManageError("Unknown admin action.");
}
