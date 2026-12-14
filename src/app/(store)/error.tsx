"use client";

import Link from "next/link";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page max-w-xl py-24 text-center">
      <p className="eyebrow">Something went sticky</p>
      <h1 className="mt-3 text-5xl">We couldn't load this page</h1>
      <p className="mt-4 text-muted">Please try again — and if it keeps happening, message us and we'll help you order directly.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/contact" className="btn btn-outline">
          Contact us
        </Link>
      </div>
    </div>
  );
}
