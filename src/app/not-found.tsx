import Link from "next/link";

export default function NotFound() {
  return <div className="shell page-space"><h1 className="page-title">Page not found</h1><p className="page-intro mb-5">The page may have moved.</p><Link className="button" href="/shop">Browse the shop</Link></div>;
}

