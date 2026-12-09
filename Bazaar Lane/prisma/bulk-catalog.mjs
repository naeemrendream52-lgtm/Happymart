import { departmentCatalog } from "./department-catalog.mjs";

export const bulkProductCount=10_000;
const editions=100;
const batchSize=200;
const slug=(value)=>value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

export async function seedBulkCatalog(db) {
  const families=departmentCatalog.flatMap(department=>department.products);
  if(families.length*editions!==bulkProductCount) throw new Error("The bulk catalog must contain exactly "+bulkProductCount+" listings.");
  const reusable=await db.product.findMany({
    where:{slug:{in:families.map(item=>slug(item.name))}},
    select:{slug:true,brand:true,categoryId:true,sellerId:true},
  });
  const parents=new Map(reusable.map(product=>[product.slug,product]));
  const listings=families.flatMap(item=>{
    const image="/catalog/"+item.image+".webp";
    const parent=parents.get(slug(item.name));
    if(!parent) throw new Error("Missing base demo product for "+image);
    return Array.from({length:editions},(_,position)=>{
      const edition=position+1;
      const model="BL-"+item.image+"-"+String(edition).padStart(3,"0");
      const suffix=item.image+"-"+edition;
      const product={
        id:"bulk-product-"+suffix,slug:"bulk-"+slug(item.name)+"-"+String(edition).padStart(3,"0"),
        name:item.name+" — "+model,brand:parent.brand,image,categoryId:parent.categoryId,sellerId:parent.sellerId,
        description:item.description+" Demo catalog model "+model+".",
        specs:JSON.stringify([...item.specs,"Model: "+model,"Photography: Representative image of the product family"]),
      };
      const variant={
        id:"bulk-variant-"+suffix,productId:product.id,label:item.variant,price:item.price+position*10,
        stock:position%23===22?0:item.stock+(position%13),
      };
      return {product,variant};
    });
  });

  for(let start=0;start<listings.length;start+=batchSize) {
    const batch=listings.slice(start,start+batchSize);
    await db.$transaction(async tx=>{
      const present=new Set((await tx.product.findMany({
        where:{id:{in:batch.map(entry=>entry.product.id)}},select:{id:true},
      })).map(product=>product.id));
      const missing=batch.filter(entry=>!present.has(entry.product.id));
      if(missing.length) {
        await tx.product.createMany({data:missing.map(entry=>entry.product)});
        await tx.variant.createMany({data:missing.map(entry=>entry.variant)});
      }
    });
  }
}
