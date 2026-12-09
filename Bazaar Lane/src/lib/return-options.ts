export const returnReasons={
  damaged:"Damaged on arrival",
  wrong:"Wrong item received",
  description:"Item differs from the listing",
  fit:"Size or fit issue",
  other:"Other",
} as const;

export const returnStatuses={
  requested:"Awaiting seller",
  approved:"Approved",
  declined:"Declined",
  received:"Return received",
} as const;

export type ReturnStatus=keyof typeof returnStatuses;
export type ReturnReason=keyof typeof returnReasons;

export function returnStatusLabel(status:string) {
  return returnStatuses[status as ReturnStatus]??status;
}

export function returnReasonLabel(reason:string) {
  return returnReasons[reason as ReturnReason]??reason;
}
