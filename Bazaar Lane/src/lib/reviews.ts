import "server-only";
import { db } from "./db";
import { currentAccount } from "./auth";
import { ManageError, field } from "./manage";

export async function saveReview(data:FormData) {
  const account=await currentAccount();
  if(account?.role!=="buyer") throw new ManageError("Sign in as a buyer to review a purchase.",403);

  const id=field(data,"id");
  const score=field(data,"rating");
  const comment=String(data.get("comment")??"").trim();
  if(!/^[1-5]$/.test(score)) throw new ManageError("Select a rating between one and five stars.");
  if(comment.length<10||comment.length>1000) throw new ManageError("Write a review between 10 and 1,000 characters.");

  const item=await db.orderItem.findFirst({
    where:{id,shipment:{status:"Delivered",order:{buyerId:account.id}}},
    select:{variant:{select:{productId:true}}},
  });
  if(!item) throw new ManageError("You can review only delivered products from your own orders.",403);

  const rating=Number(score);
  const key={buyerId:account.id,productId:item.variant.productId};
  const saved=await db.productReview.findUnique({where:{buyerId_productId:key},select:{rating:true,comment:true}});
  if(saved?.rating===rating&&saved.comment===comment) return;
  await db.productReview.upsert({
    where:{buyerId_productId:key},
    create:{...key,orderItemId:id,rating,comment},
    update:{rating,comment,status:"pending",revision:{increment:1}},
  });
}

const pageSize=6;

export async function publicReviews(productId:string,page:number) {
  const where={productId,status:"published"};
  const [stats,reviews]=await db.$transaction([
    db.productReview.aggregate({where,_avg:{rating:true},_count:true}),
    db.productReview.findMany({
      where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*pageSize,take:pageSize,
      select:{id:true,rating:true,comment:true,createdAt:true},
    }),
  ]);
  return {count:stats._count,average:stats._avg.rating,reviews,hasNext:page*pageSize<stats._count};
}
