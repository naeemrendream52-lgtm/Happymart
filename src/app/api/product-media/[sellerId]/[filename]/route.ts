import { currentAccount } from "@/lib/auth";
import { publicProduct } from "@/lib/catalog";
import { db } from "@/lib/db";
import { parseProductMediaPath,productMediaPath } from "@/lib/product-media";
import { getProductPhoto,s3Enabled } from "@/lib/s3";

export const runtime="nodejs";

export async function GET(request:Request,{params}:{params:Promise<{sellerId:string;filename:string}>}) {
  const {sellerId,filename}=await params;
  const image=productMediaPath(sellerId,filename);
  const media=parseProductMediaPath(image);
  if(!media||!s3Enabled()) return new Response(null,{status:404});
  const listing=await db.product.findFirst({where:{...publicProduct,image,sellerId},select:{id:true}});
  if(!listing) {
    const account=await currentAccount();
    if(account?.role!=="seller"||account.sellerId!==sellerId||account.seller?.status!=="approved") return new Response(null,{status:404});
  }
  try {
    const photo=await getProductPhoto(media.key,request.signal);
    if(!photo.Body) return new Response(null,{status:404});
    const headers=new Headers({"Content-Type":"image/webp","Cache-Control":"private, no-cache","X-Content-Type-Options":"nosniff"});
    if(photo.ContentLength!==undefined) headers.set("Content-Length",String(photo.ContentLength));
    return new Response(photo.Body.transformToWebStream(),{headers});
  } catch(error) {
    const status=(error as {$metadata?:{httpStatusCode?:number}}).$metadata?.httpStatusCode;
    if(status===404||status===403) return new Response(null,{status:404});
    console.error("Product media read failed.",(error as Error).name);
    return new Response(null,{status:503});
  }
}
