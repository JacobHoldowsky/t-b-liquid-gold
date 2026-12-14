"use client";

import { useEffect } from "react";
import { ArrowLeft, Printer } from "lucide-react";

export function PrintBar({ backHref }: { backHref: string }) {
  useEffect(() => {
    // Give fonts a moment, then open the print dialog automatically.
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="no-print flex items-center justify-between gap-3 border-b border-line bg-cream px-4 py-3">
      <a href={backHref} className="btn btn-ghost btn-sm">
        <ArrowLeft className="size-4" /> Back to order
      </a>
      <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
        <Printer className="size-4" /> Print
      </button>
    </div>
  );
}
