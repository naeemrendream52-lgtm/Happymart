import type { ReturnRequest } from "@prisma/client";
import { ManageForm } from "./manage-form";
import { returnReasonLabel,returnReasons,returnStatusLabel } from "@/lib/return-options";

export function ReturnForm({itemId,name,quantity,request}:{itemId:string;name:string;quantity:number;request:ReturnRequest|null}) {
  return <details className="order-review">
    <summary>{request?"Return status":"Request return"} for {name}</summary>
    {request?<div className="stack return-details">
      <span className="status-pill">{returnStatusLabel(request.status)}</span>
      <p>{request.quantity} {request.quantity===1?"unit":"units"} · {returnReasonLabel(request.reason)}</p>
      <p className="review-comment">{request.details}</p>
      {request.response&&<p className="review-comment"><strong>Seller response</strong><br/>{request.response}</p>}
    </div>:<ManageForm endpoint="returns" action="request" id={itemId} label="Submit return request">
      <label>Quantity to return<input name="quantity" type="number" min={1} max={quantity} defaultValue={1} required/></label>
      <label><span id={"return-reason-"+itemId}>Reason for return</span><select name="reason" aria-labelledby={"return-reason-"+itemId} defaultValue="" required>
        <option value="" disabled>Choose a reason</option>
        {Object.entries(returnReasons).map(([key,label])=><option value={key} key={key}>{label}</option>)}
      </select></label>
      <label>Describe the issue<textarea name="details" minLength={10} maxLength={1000} required/></label>
    </ManageForm>}
  </details>;
}
