import { CompareProducts } from "@/components/compare-products";

export const metadata={title:"Compare products"};

export default function ComparePage() {
  return <div className="shell inner-page">
    <div className="page-intro"><h1>Compare products</h1><p>Compare the prices, stock and specifications of up to four products.</p></div>
    <CompareProducts/>
  </div>;
}
