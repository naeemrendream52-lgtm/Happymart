"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="shell page-space"><div className="panel empty-state">
      <h2>Something went wrong</h2><p>Try again or return to the shop.</p>
      <div className="flex flex-wrap justify-center gap-3"><button type="button" className="button" onClick={reset}>Try again</button><Link href="/shop" className="button button-outline">Back to shop</Link></div>
    </div></div>
  );
}

