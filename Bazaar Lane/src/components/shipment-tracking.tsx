import { formatPakistanDateTime, shipmentStatuses } from "@/lib/presentation";

type Tracking = {
  status:string;
  packedAt:Date|null;
  shippedAt:Date|null;
  deliveredAt:Date|null;
  courier:string|null;
  trackingCode:string|null;
};

const milestones=["Order placed","Packed by seller","Handed to courier","Delivered to you"];

export function ShipmentTracking({shipment,placedAt}:{shipment:Tracking;placedAt:Date}) {
  const current=shipmentStatuses.findIndex(status=>status===shipment.status);
  if(current<0) return null;
  const times=[placedAt,shipment.packedAt,shipment.shippedAt,shipment.deliveredAt];
  return <div className="shipment-tracking stack">
    <ol className="tracking-steps" aria-label="Shipment progress">
      {milestones.map((label,index)=>{
        const time=times[index];
        return <li className={index<=current?"reached":undefined} aria-current={index===current?"step":undefined} key={label}>
          <span>{label}{index===current&&<span className="sr-only"> (current step)</span>}</span>
          {index<=current&&time&&<time dateTime={time.toISOString()}>{formatPakistanDateTime(time)}</time>}
        </li>;
      })}
    </ol>
    {shipment.courier&&shipment.trackingCode&&<p><strong>{shipment.courier}</strong> tracking number <code>{shipment.trackingCode}</code></p>}
  </div>;
}
