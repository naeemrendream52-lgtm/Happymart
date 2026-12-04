import { currentAccount } from "@/lib/auth";
import { CommerceError, placeOrder } from "@/lib/commerce";
export async function POST(request:Request) {
  if (request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {
    const account=await currentAccount();
    return Response.json(await placeOrder(await request.json(),account?.role==="buyer"?account.id:undefined));
  } catch(error) {
    if (!(error instanceof CommerceError)) console.error(error);
    return Response.json({error:error instanceof CommerceError?error.message:"Checkout is temporarily unavailable. Retry the same checkout."},{status:error instanceof CommerceError?409:503});
  }
}
