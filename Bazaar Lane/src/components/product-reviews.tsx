import Link from "next/link";
import { Star } from "lucide-react";
import { publicReviews } from "@/lib/reviews";
import { formatPakistanDateTime } from "@/lib/presentation";

export function Rating({value,precision=0}:{value:number;precision?:number}) {
  return <span className="review-rating"><Star size={16} fill="currentColor" aria-hidden="true"/>{value.toFixed(precision)} out of 5</span>;
}

export function ProductReviews({summary,slug,page}:{summary:Awaited<ReturnType<typeof publicReviews>>;slug:string;page:number}) {
  const {count,average,reviews,hasNext}=summary;
  function pageLink(number:number) {return "/product/"+slug+"?reviews="+number+"#reviews";}
  return <section id="reviews" className="panel stack product-reviews" aria-labelledby="reviews-title">
    <div className="section-head"><h2 id="reviews-title">Customer reviews</h2>{average!==null&&<Rating value={average} precision={1}/>}</div>
    {count===0?<p>No verified reviews yet.</p>:<p>{count} verified {count===1?"review":"reviews"}</p>}
    {reviews.map(review=><article className="review-entry stack" key={review.id}>
      <div className="shipment-title"><strong>Verified buyer</strong><Rating value={review.rating}/></div>
      <time className="muted" dateTime={review.createdAt.toISOString()}>{formatPakistanDateTime(review.createdAt)}</time>
      <p className="review-comment">{review.comment}</p>
    </article>)}
    {page>1&&!reviews.length&&count>0&&<p>This review page is empty. <Link className="text-link" href={pageLink(1)}>See the latest reviews</Link></p>}
    {(page>1||hasNext)&&<nav className="compare-actions" aria-label="Review pages">
      {page>1&&<Link className="button secondary" href={pageLink(page-1)}>Newer reviews</Link>}
      {hasNext&&<Link className="button secondary" href={pageLink(page+1)}>Older reviews</Link>}
    </nav>}
  </section>;
}
