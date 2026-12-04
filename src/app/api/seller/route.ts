import { ManageError,sellerAction } from "@/lib/manage";
export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {return Response.json(await sellerAction(await request.formData()));}
  catch(error) {
    if(!(error instanceof ManageError)) console.error(error);
    return Response.json({error:error instanceof ManageError?error.message:"Could not save the change. Try again."},{status:error instanceof ManageError?error.status:503});
  }
}
