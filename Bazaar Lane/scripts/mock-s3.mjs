import { createServer } from "node:http";

const bucket=process.env.S3_BUCKET;
const objects=new Map();
createServer(async (request,response)=>{
  if(request.url==="/health") {
    response.writeHead(200).end("ready");
    return;
  }
  const key=new URL(request.url,"http://127.0.0.1").pathname;
  if(!key.startsWith("/"+bucket+"/products/")||!request.headers.authorization?.startsWith("AWS4-HMAC-SHA256 ")) {
    response.writeHead(403).end();
    return;
  }
  if(request.method==="PUT") {
    const chunks=[];
    for await(const part of request) chunks.push(part);
    const photo=Buffer.concat(chunks);
    if(request.headers["content-type"]!=="image/webp"||request.headers["x-amz-server-side-encryption"]!=="AES256"||
      photo.toString("ascii",0,4)!=="RIFF"||photo.toString("ascii",8,12)!=="WEBP") {
      response.writeHead(400).end();
      return;
    }
    objects.set(key,photo);
    response.writeHead(200,{ETag:'"bazaar-test-object"'}).end();
    return;
  }
  if(request.method==="DELETE") {
    objects.delete(key);
    response.writeHead(204).end();
    return;
  }
  const photo=objects.get(key);
  if(request.method==="GET"&&photo) {
    response.writeHead(200,{"Content-Type":"image/webp","Content-Length":photo.length}).end(photo);
    return;
  }
  response.writeHead(404,{"Content-Type":"application/xml"}).end("<Error><Code>NoSuchKey</Code></Error>");
}).listen(3202,"127.0.0.1");
