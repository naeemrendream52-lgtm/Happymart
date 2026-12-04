import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { storefront } from "@/lib/catalog";
type Query=Record<string,string|string[]|undefined>;
export default async function Storefront({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Query>}) {
  const {slug}=await params;
  const seller=await storefront(slug);
  if (!seller) notFound();
  return <Listing params={await searchParams} path={"/seller/"+slug} title={seller.name} subtitle={seller.description} scope={{sellerId:seller.id}}/>;
}
