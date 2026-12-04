import { Checkout } from "@/components/purchase";
import { cardEnabled } from "@/lib/commerce";
import { currentAccount } from "@/lib/auth";
export const metadata={title:"Checkout"};
export default async function CheckoutPage({searchParams}:{searchParams:Promise<{buy?:string}>}) {
  const [account,{buy}]=await Promise.all([currentAccount(),searchParams]);
  return <Checkout buy={buy==="1"} card={cardEnabled()} account={account?.role==="buyer"?{name:account.name,email:account.email}:undefined}/>;
}
