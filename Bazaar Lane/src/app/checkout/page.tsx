import { Checkout } from "@/components/purchase";
import { cardEnabled } from "@/lib/commerce";
import { currentAccount } from "@/lib/auth";
import { addressList } from "@/lib/buyer-tools";
export const metadata={title:"Checkout"};
export default async function CheckoutPage({searchParams}:{searchParams:Promise<{buy?:string}>}) {
  const [account,{buy}]=await Promise.all([currentAccount(),searchParams]);
  const buyer=account?.role==="buyer"?{name:account.name,email:account.email,addresses:await addressList(account.id)}:undefined;
  return <Checkout buy={buy==="1"} card={cardEnabled()} account={buyer}/>;
}
