import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-3 text-6xl">This jar is empty.</h1>
        <p className="mt-4 text-muted">The page you're looking for isn't here — it may have moved.</p>
        <Link href="/" className="btn btn-primary btn-lg mt-8">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
