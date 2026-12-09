import { manageAddress } from "@/lib/buyer-tools";
import { ManageError } from "@/lib/manage";

export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {
    await manageAddress(await request.formData());
    return Response.json({ok:true});
  } catch(error) {
    if(error instanceof ManageError) return Response.json({error:error.message},{status:error.status});
    console.error(error);
    return Response.json({error:"Could not save the address change. Try again."},{status:503});
  }
}
