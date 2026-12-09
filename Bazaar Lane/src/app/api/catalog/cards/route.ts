import { catalogCards } from "@/lib/catalog";
import { isProductId, savedLimit } from "@/lib/product-card";

export async function POST(request:Request) {
  const payload:unknown=await request.json().catch(()=>null);
  if(!Array.isArray(payload)||payload.length>savedLimit||!payload.every(isProductId)) {
    return Response.json({error:"Invalid product list."},{status:400});
  }
  return Response.json(await catalogCards([...new Set(payload)]),{headers:{"Cache-Control":"private, no-store"}});
}
