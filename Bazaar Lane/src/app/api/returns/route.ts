import { ManageError } from "@/lib/manage";
import { requestReturn } from "@/lib/returns";

export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {
    await requestReturn(await request.formData());
    return Response.json({ok:true});
  } catch(error) {
    if(error instanceof ManageError) return Response.json({error:error.message},{status:error.status});
    console.error(error);
    return Response.json({error:"Could not submit your return. Try again."},{status:503});
  }
}
