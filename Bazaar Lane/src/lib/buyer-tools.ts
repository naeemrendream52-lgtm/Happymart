import "server-only";
import { currentAccount } from "./auth";
import { db } from "./db";
import { field,ManageError } from "./manage";
import { isCity,catalogImage } from "./presentation";
import { validDeliveryPhone } from "./delivery";
import { activeDeal,productPrice,publicProduct } from "./catalog";

export const addressList=(buyerId:string)=>db.deliveryAddress.findMany({
  where:{buyerId},orderBy:[{preferred:"desc"},{createdAt:"asc"},{id:"asc"}],
  select:{id:true,label:true,name:true,phone:true,address:true,city:true,preferred:true},
});

export async function manageAddress(data:FormData) {
  const account=await currentAccount();
  if(account?.role!=="buyer") throw new ManageError("Sign in as a buyer to manage delivery addresses.",403);
  const buyerId=account.id,id=field(data,"id"),action=field(data,"action");
  const owner={id,buyerId};
  if(action==="delete") {
    if(!(await db.deliveryAddress.deleteMany({where:owner})).count) throw new ManageError("Address unavailable.",404);
    return;
  }
  if(action==="prefer") {
    await db.$transaction(async tx=>{
      await tx.deliveryAddress.updateMany({where:{buyerId,preferred:true},data:{preferred:false}});
      if(!(await tx.deliveryAddress.updateMany({where:owner,data:{preferred:true}})).count) throw new ManageError("Address unavailable.",404);
    });
    return;
  }
  if(action!=="save") throw new ManageError("Unknown address action.");
  const label=field(data,"label",40),name=field(data,"name",100),phone=field(data,"phone",30),address=field(data,"address",250),city=field(data,"city",30);
  if(!label||name.length<2||address.length<8||!validDeliveryPhone(phone)||!isCity(city)) {
    throw new ManageError("Enter a label, recipient name, valid phone number, street address and delivery city.");
  }
  const values={label,name,phone,address,city};
  if(id) {
    if(!(await db.deliveryAddress.updateMany({where:owner,data:values})).count) throw new ManageError("Address unavailable.",404);
  } else {
    await db.$transaction(async tx=>{
      if(await tx.deliveryAddress.count({where:{buyerId}})>=12) throw new ManageError("Remove an address before adding another.");
      await tx.deliveryAddress.create({data:{...values,buyerId}});
    });
  }
}

export async function reorder(reference:string) {
  const account=await currentAccount();
  if(account?.role!=="buyer") throw new ManageError("Sign in as a buyer to buy items again.",403);
  const original=await db.orderItem.findMany({
    where:{shipment:{order:{reference,buyerId:account.id}}},
    select:{variantId:true,quantity:true},
  });
  if(!original.length) throw new ManageError("Order unavailable.",404);
  const quantities=new Map<string,number>();
  for(const item of original) quantities.set(item.variantId,(quantities.get(item.variantId)??0)+item.quantity);
  const variants=await db.variant.findMany({
    where:{id:{in:[...quantities.keys()]},stock:{gt:0},product:publicProduct},
    include:{product:{include:{seller:true}}},
  });
  const at=new Date();
  const lines=variants.map(({id,label,price,stock,product})=>({
    id,variant:label,name:product.name,slug:product.slug,seller:product.seller.name,image:catalogImage(product.image),
    price:productPrice(price,activeDeal(product,at)),stock,quantity:quantities.get(id)??0,selected:true,
  }));
  return {lines,skipped:quantities.size-lines.length};
}
