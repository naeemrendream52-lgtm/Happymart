import "server-only";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand,GetObjectCommand,PutObjectCommand,S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { maximumImageBytes,parseProductMediaPath,productMediaPath } from "./product-media";

export class MediaError extends Error {
  constructor(message:string,public status=400) { super(message); }
}

export const s3Enabled=()=>Boolean(process.env.S3_BUCKET?.trim()&&process.env.AWS_REGION?.trim());

let client:S3Client|undefined;
function storage() {
  if(!s3Enabled()) throw new MediaError("Product photo uploads are unavailable until S3 is configured.",503);
  const endpoint=process.env.S3_ENDPOINT?.trim()||undefined;
  client??=new S3Client({region:process.env.AWS_REGION,endpoint,forcePathStyle:Boolean(endpoint)});
  return {client,bucket:process.env.S3_BUCKET!.trim()};
}

function recognizedImage(bytes:Buffer) {
  return (bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)
    ||bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    ||(bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP");
}

export async function uploadProductPhoto(sellerId:string,file:File) {
  if(!file.size||file.size>maximumImageBytes) throw new MediaError("Choose a photo up to 5 MB.",413);
  const bytes=Buffer.from(await file.arrayBuffer());
  if(!recognizedImage(bytes)) throw new MediaError("Choose a valid JPEG, PNG, or WebP photo.");
  let photo:Buffer;
  try {
    photo=await sharp(bytes,{limitInputPixels:20_000_000})
      .autoOrient().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:84}).toBuffer();
  } catch {
    throw new MediaError("This photo could not be decoded. Use a valid JPEG, PNG, or WebP under 20 megapixels.");
  }
  const path=productMediaPath(sellerId,randomUUID()+".webp");
  const media=parseProductMediaPath(path);
  if(!media) throw new MediaError("Product photo storage is unavailable.",503);
  const {client,bucket}=storage();
  await client.send(new PutObjectCommand({Bucket:bucket,Key:media.key,Body:photo,ContentType:"image/webp",
    ServerSideEncryption:"AES256",IfNoneMatch:"*"}),{abortSignal:AbortSignal.timeout(10000)});
  return path;
}

export async function getProductPhoto(key:string,signal:AbortSignal) {
  const {client,bucket}=storage();
  return client.send(new GetObjectCommand({Bucket:bucket,Key:key}),{abortSignal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
}

export async function discardProductPhoto(path:string) {
  const media=parseProductMediaPath(path);
  if(!media) return;
  const {client,bucket}=storage();
  await client.send(new DeleteObjectCommand({Bucket:bucket,Key:media.key}),{abortSignal:AbortSignal.timeout(5000)});
}
