import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { db } from "@/lib/db";
type Query=Record<string,string|string[]|undefined>;
export default async function Category({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Query>}) {
  const {slug}=await params;
  const category=await db.category.findFirst({where:{slug,active:true}});
  if (!category) notFound();
  return <Listing params={await searchParams} path={"/category/"+slug} title={category.name} scope={{category:slug}}/>;
}
