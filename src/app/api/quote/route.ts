import { db } from "@/lib/db";
import { CommerceError, quoteCart } from "@/lib/commerce";
export async function POST(request:Request) {
  try { return Response.json(await quoteCart(db,await request.json())); }
  catch (error) { return Response.json({error:error instanceof CommerceError?error.message:"We could not calculate your total. Try again."},{status:error instanceof CommerceError?400:503}); }
}
