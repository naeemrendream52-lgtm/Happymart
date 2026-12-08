import "server-only";
import { currentAccount } from "./auth";
import { db } from "./db";
import { field,ManageError } from "./manage";
import { returnReasons } from "./return-options";

export async function requestReturn(data:FormData) {
  const account=await currentAccount();
  if(account?.role!=="buyer") throw new ManageError("Sign in as a buyer to request a return.",403);

  const id=field(data,"id");
  const item=await db.orderItem.findFirst({
    where:{id,shipment:{status:"Delivered",order:{buyerId:account.id}}},
    select:{id:true,quantity:true},
  });
  if(!item) throw new ManageError("Only delivered items from your own orders can be returned.",403);

  const reason=String(data.get("reason")??"").trim();
  const details=String(data.get("details")??"").trim();
  const rawQuantity=String(data.get("quantity")??"").trim();
  const quantity=Number(rawQuantity);
  if(!/^\d+$/.test(rawQuantity)||!Number.isSafeInteger(quantity)||quantity<1||quantity>item.quantity) {
    throw new ManageError("Choose a quantity between 1 and "+item.quantity+".");
  }
  if(!Object.hasOwn(returnReasons,reason)) throw new ManageError("Choose a return reason.");
  if(details.length<10||details.length>1000) throw new ManageError("Describe the issue in 10 to 1,000 characters.");

  const request=await db.returnRequest.upsert({
    where:{orderItemId:item.id},
    create:{orderItemId:item.id,quantity,reason,details},
    update:{},
  });
  if(request.quantity!==quantity||request.reason!==reason||request.details!==details) {
    throw new ManageError("A return has already been requested for this order item.",409);
  }
}
