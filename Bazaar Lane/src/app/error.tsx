"use client";
export default function ErrorPage({reset}:{reset:()=>void}) { return <div className="shell inner-page"><div className="panel empty" role="alert"><h1>Something went wrong</h1><p>We couldn’t load this page. Try again in a moment.</p><button className="button primary" onClick={reset}>Try again</button></div></div>; }
