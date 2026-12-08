import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPakistanDateTime } from "@/lib/presentation";
import { returnReasonLabel,returnStatusLabel,returnStatuses,type ReturnStatus } from "@/lib/return-options";

export const metadata={title:"Seller returns"};

export default async function SellerReturns({searchParams}:{searchParams:Promise<{status?:string;page?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") return <AdminDenied title="Seller returns" message="An approved seller account is required."/>;
  const query=await searchParams;
  const requestedStatus=typeof query.status==="string"?query.status:"";
  const status=Object.hasOwn(returnStatuses,requestedStatus)?requestedStatus as ReturnStatus:"requested";
  const requested=typeof query.page==="string"?Number(query.page):1;
  const page=Number.isSafeInteger(requested)?Math.max(1,Math.min(requested,10000)):1;
  const pageSize=20;
  const requests=await db.returnRequest.findMany({
    where:{status,orderItem:{shipment:{sellerId:account.sellerId}}},
    include:{orderItem:{select:{product:true,variantName:true,shipment:{select:{order:{select:{reference:true}}}}}}},
    orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:(page-1)*pageSize,take:pageSize+1,
  });
  function pageLink(number:number) {return "/seller/dashboard/returns?"+new URLSearchParams({status,page:String(number)});}
  return <div className="shell inner-page">
    <p className="crumb"><Link href="/seller/dashboard">Back to seller dashboard</Link></p>
    <div className="page-intro"><h1>Seller returns</h1><p>Review requests and record when returned items arrive.</p></div>
    <nav className="portal-links review-filters" aria-label="Return statuses">
      {Object.entries(returnStatuses).map(([key,label])=><Link href={"/seller/dashboard/returns?status="+key} aria-current={status===key?"page":undefined} className={"button "+(status===key?"primary":"secondary")} key={key}>{label}</Link>)}
    </nav>
    <div className="stack">
      {!requests.length&&<div className="panel empty"><h2>No returns in this view</h2><p>Choose another status to see more.</p></div>}
      {requests.slice(0,pageSize).map(request=><article className="panel stack" aria-label={request.orderItem.product} key={request.id}>
        <div className="shipment-title"><h2>{request.orderItem.product}</h2><span className="status-pill">{returnStatusLabel(request.status)}</span></div>
        <p className="muted">{request.orderItem.shipment.order.reference} · {request.orderItem.variantName} · Qty {request.quantity}</p>
        <p><strong>{returnReasonLabel(request.reason)}</strong><br/><time className="muted" dateTime={request.updatedAt.toISOString()}>{formatPakistanDateTime(request.updatedAt)}</time></p>
        <p className="review-comment">{request.details}</p>
        {request.response&&<p className="review-comment"><strong>Seller response</strong><br/>{request.response}</p>}
        {status==="requested"&&<ManageForm endpoint="seller" action="return-status" id={request.id} label="Save return decision">
          <label><span id={"decision-"+request.id}>Decision</span><select name="status" aria-labelledby={"decision-"+request.id} defaultValue="" required>
            <option value="" disabled>Choose a decision</option><option value="approved">Approve</option><option value="declined">Decline</option>
          </select></label>
          <label>Message to buyer<textarea name="response" maxLength={1000} required placeholder="Include return instructions or a reason for declining."/></label>
        </ManageForm>}
        {status==="approved"&&<ManageForm endpoint="seller" action="return-status" id={request.id} label="Mark return received">
          <input type="hidden" name="status" value="received"/>
        </ManageForm>}
      </article>)}
    </div>
    {(page>1||requests.length>pageSize)&&<nav className="compare-actions inventory-pagination" aria-label="Return pages">
      {page>1&&<Link className="button secondary" href={pageLink(page-1)}>Previous</Link>}
      {requests.length>pageSize&&<Link className="button secondary" href={pageLink(page+1)}>Next</Link>}
    </nav>}
  </div>;
}
