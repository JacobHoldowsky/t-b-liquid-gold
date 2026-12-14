"use client";

import { Minus, Plus } from "lucide-react";
import clsx from "clsx";

export function Qty({
  value,
  onChange,
  min = 1,
  max,
  small,
  label = "Quantity",
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number | null;
  small?: boolean;
  label?: string;
}) {
  const size = small ? "h-8 w-8" : "h-11 w-11";
  return (
    <div
      role="group"
      aria-label={label}
      className={clsx("inline-flex items-center rounded-full border border-line bg-white", small ? "text-sm" : "")}
    >
      <button
        type="button"
        aria-label="One less"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        className={clsx(size, "grid place-items-center rounded-full text-ink hover:bg-sand disabled:opacity-30")}
      >
        <Minus size={small ? 14 : 16} />
      </button>
      <span aria-live="polite" className={clsx("text-center tabular-nums font-medium", small ? "w-7" : "w-9")}>
        {value}
      </span>
      <button
        type="button"
        aria-label="One more"
        onClick={() => onChange(value + 1)}
        disabled={max != null && value >= max}
        className={clsx(size, "grid place-items-center rounded-full text-ink hover:bg-sand disabled:opacity-30")}
      >
        <Plus size={small ? 14 : 16} />
      </button>
    </div>
  );
}
