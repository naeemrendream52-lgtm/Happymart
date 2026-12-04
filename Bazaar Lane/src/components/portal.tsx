import Link from "next/link";
export function AdminDenied({title,message}:{title:string;message:string}) {
  return <div className="shell inner-page"><div className="panel empty"><h1>{title}</h1><p>{message}</p><Link href="/account" className="button primary">Go to account</Link></div></div>;
}
export function pakistanTime(date:Date|null) {
  return date?new Date(date.getTime()+5*3600000).toISOString().slice(0,16):"";
}
