import { ManageForm } from "./manage-form";

type ReviewDraft={rating:number;comment:string;status:string;revision:number};

export function ReviewForm({itemId,name,review}:{itemId:string;name:string;review?:ReviewDraft}) {
  const status=review?.status==="published"?"Published":review?.status==="hidden"?"Hidden by moderation":"Awaiting moderation";
  return <details className="order-review">
    <summary>{review?"Edit review":"Review"} for {name}</summary>
    {review&&<p className="muted">{status}</p>}
    <ManageForm endpoint="reviews" action="save" id={itemId} label="Submit review">
      <label>
        <span id={"rating-"+itemId}>Rating</span>
        <select name="rating" aria-labelledby={"rating-"+itemId} defaultValue={review?.rating??""} required>
          <option value="" disabled>Choose a rating</option>
          {[5,4,3,2,1].map(rating=><option value={rating} key={rating}>{rating} {rating===1?"star":"stars"}</option>)}
        </select>
      </label>
      <label>Your review<textarea name="comment" minLength={10} maxLength={1000} defaultValue={review?.comment} required/></label>
      <p className="muted">Reviews are checked before publication. Your name stays private.</p>
    </ManageForm>
  </details>;
}
