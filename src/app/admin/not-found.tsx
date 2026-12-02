import Link from "next/link";

export default function AdminNotFound() {
  return <div className="admin-panel empty-state">
    <h1 className="admin-title">Listing not found</h1>
    <p>Choose an existing listing from the catalog.</p>
    <Link className="button" href="/admin">Back to product listings</Link>
  </div>;
}
