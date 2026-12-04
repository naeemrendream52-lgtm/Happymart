import { Cart } from "@/components/purchase";
import { homeCatalog } from "@/lib/catalog";
import { catalogImage } from "@/lib/presentation";
export const metadata={title:"Your cart"};
export default async function CartPage() {
  const {deals,featured}=await homeCatalog();
  const picks=[...deals,...featured];
  const first=picks[0];
  const samples=[first,picks.find(item=>item.product.sellerId!==first?.product.sellerId)].flatMap(item=>{
    if(!item) return [];
    const {product}=item,v=product.variants.find(variant=>variant.stock>0);
    return v?[{id:v.id,name:product.name,variant:v.label,slug:product.slug,seller:product.seller.name,image:catalogImage(product.image),stock:v.stock,price:item.price,quantity:1,selected:true}]:[];
  });
  return <Cart samples={samples}/>;
}
