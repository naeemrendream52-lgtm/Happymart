import { ManageError } from "@/lib/manage";
import { saveReview } from "@/lib/reviews";

export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {
    await saveReview(await request.formData());
    return Response.json({ok:true});
  } catch(error) {
    if(error instanceof ManageError) return Response.json({error:error.message},{status:error.status});
    console.error(error);
    return Response.json({error:"Could not save your review. Try again."},{status:503});
  }
}
