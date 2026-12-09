export const savedLimit=100;
export const historyLimit=6;
export const compareLimit=4;

export const isProductId=(value:unknown):value is string=>typeof value==="string"&&/^[a-z0-9_-]{5,64}$/i.test(value);

export type ProductCard = {
  id:string;
  slug:string;
  name:string;
  image:string;
  sellerName:string;
  sellerSlug:string;
  price:number;
  base:number;
  discount:number;
  soldOut:boolean;
  categoryName:string;
  specifications:string[];
  availableVariants:string[];
};
