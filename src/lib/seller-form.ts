import "server-only";
import { maximumImageBytes } from "./product-media";
import { MediaError } from "./s3";

export async function readSellerForm(request:Request) {
  const max=maximumImageBytes+64*1024;
  if(Number(request.headers.get("content-length"))>max) throw new MediaError("The form is too large. Photos can be up to 5 MB.",413);
  const reader=request.body?.getReader();
  if(!reader) throw new MediaError("The seller form is empty.");
  const chunks:Uint8Array[]=[];
  let length=0;
  try {
    for(;;) {
      const part=await reader.read();
      if(part.done) break;
      length+=part.value.byteLength;
      if(length>max) {
        void reader.cancel().catch(()=>{});
        throw new MediaError("The form is too large. Photos can be up to 5 MB.",413);
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes=new Uint8Array(length);
  let offset=0;
  for(const chunk of chunks) {
    bytes.set(chunk,offset);
    offset+=chunk.byteLength;
  }
  try {
    return await new Response(bytes,{headers:{"Content-Type":request.headers.get("content-type")??""}}).formData();
  } catch {
    throw new MediaError("The seller form could not be read.");
  }
}
