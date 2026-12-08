import { reorder } from "@/lib/buyer-tools";
import { field,ManageError } from "@/lib/manage";

export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {
    return Response.json(await reorder(field(await request.formData(),"reference",60)),{headers:{"Cache-Control":"private, no-store"}});
  } catch(error) {
    if(error instanceof ManageError) return Response.json({error:error.message},{status:error.status});
    console.error(error);
    return Response.json({error:"Could not load items from this order. Try again."},{status:503});
  }
}
