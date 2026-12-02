"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return <section className="admin-panel empty-state">
    <h1 className="admin-title">The catalog couldn’t load</h1>
    <p>Try loading the portal again.</p>
    <button className="button" type="button" onClick={reset}>Try again</button>
  </section>;
}
