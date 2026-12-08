import Link from "next/link";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/presentation";
import { signIn,signOut } from "./actions";
export const metadata={title:"Account"};
export default async function Account({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const [account,{error}]=await Promise.all([currentAccount(),searchParams]);
  const orders=account?.role==="buyer"?await db.order.findMany({where:{buyerId:account.id},orderBy:{createdAt:"desc"}}):[];
  return <div className="shell inner-page"><div className="panel auth-panel stack">{account?<><h1>Your account</h1><p>{account.name} · {account.email}</p>{account.role==="seller"&&<Link className="button primary" href="/seller/dashboard">Seller dashboard</Link>}{account.role==="admin"&&<Link className="button primary" href="/admin">Admin dashboard</Link>}{account.role==="buyer"&&<><Link className="button secondary" href="/account/addresses">Saved addresses</Link><h2>Your orders</h2>{orders.length?<ul className="stack">{orders.map(order=><li key={order.id}><Link className="text-link" href={"/orders/"+order.reference}>{order.reference}</Link> · {money(order.total)}</li>)}</ul>:<p>You haven’t placed any orders yet.</p>}</>}<form action={signOut}><button className="button secondary">Sign out</button></form></>:<><h1>Sign in</h1><p>Access your orders or manage your Bazaar Lane store.</p>{error&&<p role="alert" className="error-note">The email or password was incorrect.</p>}<form action={signIn} className="stack"><label>Email address<input type="email" name="email" required autoComplete="username"/></label><label>Password<input name="password" type="password" required autoComplete="current-password"/></label><button className="button primary">Sign in</button></form>{process.env.SHOW_DEMO_ACCOUNTS==="true"&&<details><summary>Local demo accounts</summary><p>Admin: admin@bazaar.test</p><p>Seller: seller1@bazaar.test</p><p>Buyer: buyer@bazaar.test</p><p>Password: <code>BazaarDemo!26</code></p></details>}</>}</div></div>;
}
