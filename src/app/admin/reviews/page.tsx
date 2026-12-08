import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPakistanDateTime } from "@/lib/presentation";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { Rating } from "@/components/product-reviews";

export const metadata={title:"Review moderation"};

const filters={pending:"Awaiting moderation",published:"Published",hidden:"Hidden"} as const;

export default async function ReviewModeration({searchParams}:{searchParams:Promise<{status?:string;page?:string}>}) {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="admin") return <AdminDenied title="Review moderation" message="An administrator account is required."/>;
  const query=await searchParams;
  const status=query.status==="published"||query.status==="hidden"?query.status:"pending";
  const requested=typeof query.page==="string"?Number(query.page):1;
  const page=Number.isSafeInteger(requested)?Math.max(1,Math.min(10000,requested)):1;
  const pageSize=20;
  const reviews=await db.productReview.findMany({
    where:{status},orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:(page-1)*pageSize,take:pageSize+1,
    include:{product:{select:{name:true}}},
  });
  function pageLink(number:number) {return "/admin/reviews?"+new URLSearchParams({status,page:String(number)});}
  return <div className="shell inner-page">
    <p className="crumb"><Link href="/admin">Back to admin dashboard</Link></p>
    <div className="page-intro"><h1>Review moderation</h1><p>Publish or hide product reviews submitted by verified buyers.</p></div>
    <nav className="portal-links review-filters" aria-label="Review status">
      {Object.entries(filters).map(([key,label])=><Link href={"/admin/reviews?status="+key} aria-current={status===key?"page":undefined} className={"button "+(status===key?"primary":"secondary")} key={key}>{label}</Link>)}
    </nav>
    <div className="stack">
      {reviews.length===0&&<div className="panel empty"><h2>No reviews in this view</h2><p>Choose another review status to see more.</p></div>}
      {reviews.slice(0,pageSize).map(review=><article className="panel review-entry stack" key={review.id} aria-label={review.product.name}>
        <div className="shipment-title"><h2>{review.product.name}</h2><Rating value={review.rating}/></div>
        <time className="muted" dateTime={review.updatedAt.toISOString()}>{formatPakistanDateTime(review.updatedAt)}</time>
        <p className="review-comment">{review.comment}</p>
        <div className="compare-actions">
          {status!=="published"&&<ManageForm key={review.revision+"-publish"} endpoint="admin" action="moderate-review" id={review.id} label="Publish review">
            <input type="hidden" name="revision" value={review.revision}/><input type="hidden" name="status" value="published"/>
          </ManageForm>}
          {status!=="hidden"&&<ManageForm key={review.revision+"-hide"} endpoint="admin" action="moderate-review" id={review.id} label="Hide review">
            <input type="hidden" name="revision" value={review.revision}/><input type="hidden" name="status" value="hidden"/>
          </ManageForm>}
        </div>
      </article>)}
      {(page>1||reviews.length>pageSize)&&<nav className="compare-actions" aria-label="Moderation pages">
        {page>1&&<Link className="button secondary" href={pageLink(page-1)}>Previous</Link>}
        {reviews.length>pageSize&&<Link className="button secondary" href={pageLink(page+1)}>Next</Link>}
      </nav>}
    </div>
  </div>;
}
