import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/auth";
import { reconcileCardEvent } from "@/lib/commerce";
export async function POST(request:Request) {
  const secret=process.env.STRIPE_WEBHOOK_SECRET;
  if(!secret || !process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_")) return new Response(null,{status:404});
  const parts=(request.headers.get("stripe-signature")??"").split(",");
  const timestamp=parts.find(part=>part.startsWith("t="))?.slice(2);
  if(!timestamp||!/^\d+$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300) return new Response(null,{status:400});
  const body=await request.text();
  if(body.length>500000) return new Response(null,{status:413});
  const digest=createHmac("sha256",secret).update(timestamp+"."+body).digest("hex");
  if(!parts.some(part=>part.startsWith("v1=")&&safeEqual(part.slice(3),digest))) return new Response(null,{status:400});
  try {
    const event=JSON.parse(body);
    if(event.livemode===false&&["checkout.session.completed","checkout.session.expired"].includes(event.type)) await reconcileCardEvent(event.data.object);
    return Response.json({received:true});
  } catch(error) {
    console.error(error);
    return new Response(null,{status:500});
  }
}
