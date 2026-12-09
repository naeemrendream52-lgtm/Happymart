import { ManageError,sellerAction } from "@/lib/manage";
import { MediaError } from "@/lib/s3";
export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {return Response.json(await sellerAction(request));}
  catch(error) {
    if(error instanceof ManageError||error instanceof MediaError) return Response.json({error:error.message},{status:error.status});
    console.error(error);
    return Response.json({error:"Could not save the change. Try again."},{status:503});
  }
}
