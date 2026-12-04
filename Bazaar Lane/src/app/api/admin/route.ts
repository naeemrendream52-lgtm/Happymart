import { ManageError,adminAction } from "@/lib/manage";
export async function POST(request:Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site") return Response.json({error:"Request rejected."},{status:403});
  try {await adminAction(await request.formData());return Response.json({ok:true});}
  catch(error) {
    const conflict=(error as {code?:string}).code==="P2002";
    const message=error instanceof ManageError?error.message:conflict?"That slug or voucher code is already in use.":"Could not save the change. Try again.";
    if(!(error instanceof ManageError)&&!conflict) console.error(error);
    return Response.json({error:message},{status:error instanceof ManageError?error.status:conflict?409:503});
  }
}
