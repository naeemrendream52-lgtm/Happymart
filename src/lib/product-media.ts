export const maximumImageBytes=5*1024*1024;
export const supportedImageTypes="image/jpeg,image/png,image/webp";
const mediaPattern=/^\/api\/product-media\/([a-z0-9]{5,40})\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp)$/;

export function productMediaPath(sellerId:string,filename:string) {
  return "/api/product-media/"+sellerId+"/"+filename;
}

export function parseProductMediaPath(path:string) {
  const match=mediaPattern.exec(path);
  return match?{sellerId:match[1],filename:match[2],key:"products/"+match[1]+"/"+match[2]}:null;
}
