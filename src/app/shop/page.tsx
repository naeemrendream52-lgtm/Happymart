import { Listing } from "@/components/listing";
export const metadata={title:"Shop"};
type Query=Record<string,string|string[]|undefined>;
export default async function Shop({searchParams}:{searchParams:Promise<Query>}) {
  const query=await searchParams;
  return <Listing params={query} path="/shop" title={query.q?"Search results":"Shop the bazaar"} subtitle="Shop tech, style, home and everyday essentials from local sellers."/>;
}
