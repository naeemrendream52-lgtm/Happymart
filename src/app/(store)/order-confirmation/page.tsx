import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { CompleteCart } from "@/components/complete-cart";
import { displayMoney } from "@/lib/pricing";
import { demoCookie, readDemoReceipt, sessionPattern, stripeCookie, uuidPattern, verifyStripeReceipt } from "@/lib/orders";
import type { Receipt } from "@/lib/orders";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type OrderQuery = { demo?: string | string[]; session_id?: string | string[] };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<OrderQuery> }) {
  const params = await searchParams;
  const jar = await cookies();
  const demoId = typeof params.demo === "string" && uuidPattern.test(params.demo) ? params.demo : null;
  const sessionId = typeof params.session_id === "string" && sessionPattern.test(params.session_id) ? params.session_id : null;
  let receipt: Receipt | null = null;
  let status: "demo" | "paid" | "pending" | "missing" | "error" = "missing";

  if (demoId) {
    receipt = readDemoReceipt(demoId, jar.get(demoCookie(demoId))?.value);
    if (receipt) status = "demo";
  } else if (sessionId) {
    const id = jar.get(stripeCookie(sessionId))?.value;
    if (id) {
      try {
        const result = await verifyStripeReceipt(sessionId, id);
        status = result.status;
        if (result.status === "paid") receipt = result.receipt;
      } catch (error) {
        console.error("Stripe verification failed", error);
        status = "error";
      }
    }
  }

  if (!receipt) {
    const retry = sessionId && (status === "pending" || status === "error");
    const title = status === "pending" ? "Payment pending" : status === "error" ? "Payment verification unavailable" : "Order not found";
    return <div className="shell page-space confirmation">
      <h1 className="page-title">{title}</h1>
      <p className="page-intro">{retry ? "Stripe has yet to confirm this order. Check the payment status again in a moment." : "Open the order on the browser used for checkout. Order summaries are available for seven days."}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {retry && <a className="button" href={"/order-confirmation?session_id=" + sessionId}>Check payment status</a>}
        <Link className={retry ? "button button-outline" : "button"} href="/shop">Back to shop</Link>
      </div>
    </div>;
  }

  const demo = status === "demo";
  return (
    <div className="shell page-space confirmation">
      <CompleteCart id={receipt.id} ordered={receipt.items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity }))} />
      <CircleCheck size={36} className="mb-4 confirmation-mark" aria-hidden="true" />
      <h1 className="page-title">{demo ? "Demo order placed" : "Test payment confirmed"}</h1>
      <p className="page-intro">{demo ? "Your demo order is complete. No payment was taken." : "Stripe verified your payment in test mode."}</p>
      <div className="panel mt-6">
        <h2 className="summary-title">Order summary</h2>
        <p className="checkout-summary-note break-all">Order reference {receipt.id}</p>
        <ul className="mt-2">{receipt.items.map((item) => <li className="summary-line" key={item.productId + "/" + item.variantId}>
          <span>{item.name}<small className="checkout-summary-note block">{item.variant} · Qty {item.quantity}</small></span><span>{displayMoney(item.unitPrice * item.quantity, receipt.currency)}</span>
        </li>)}</ul>
        <p className="summary-line summary-total"><span>{demo ? "Demo total" : "Test total"} ({receipt.currency})</span><span>{displayMoney(receipt.total, receipt.currency)}</span></p>
      </div>
      <Link className="button mt-6" href="/shop">Continue shopping</Link>
    </div>
  );
}

