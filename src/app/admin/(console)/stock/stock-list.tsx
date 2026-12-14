"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Thumb } from "../../_components/bits";
import { ActionButton, ActionForm, Toggle } from "../../_components/ui";
import { addFlavor, removeFlavor, renameFlavor, setFlavorActive, setSoldOut, setStock } from "./actions";

export type StockRow = {
  id: number; name: string; imageUrl: string; imageFit: string; category: string;
  soldOut: boolean; stock: number | null; lowStockAt: number; minQty: number;
};

function Row({ row, region }: { row: StockRow; region: string }) {
  const [soldOut, setSold] = useState(row.soldOut);
  const [stock, setStockValue] = useState<number | null>(row.stock);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    clearTimeout(timer.current);
    clearTimeout(savedTimer.current);
  }, []);

  function flash(ok: boolean) {
    setFailed(!ok);
    setSaved(ok);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1800);
  }
  async function run(fn: () => Promise<{ ok: boolean } | null>) {
    try {
      const r = await fn();
      flash(r?.ok !== false);
    } catch {
      flash(false);
    }
  }
  function changeStock(next: number | null, delay = 500) {
    setStockValue(next);
    clearTimeout(timer.current);
    // Wait a moment so tapping + five times saves once.
    timer.current = setTimeout(() => run(() => setStock(row.id, region, next)), delay);
  }

  const out = soldOut || (stock != null && stock < row.minQty);
  const low = !out && stock != null && stock <= row.lowStockAt;

  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-3 py-3.5 sm:px-4 ${out ? "bg-[#fbeaea]/50" : ""}`}>
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
        <Thumb src={row.imageUrl} fit={row.imageFit} size={52} />
        <div className="min-w-0">
          <div className="truncate font-medium leading-snug">{row.name}</div>
          <div className="mt-0.5 flex h-5 items-center gap-2 text-sm">
            {out ? <span className="badge badge-red">Sold out</span> : low ? <span className="badge badge-gold">Running low</span> : <span className="text-muted">Available</span>}
            {saved && (
              <span className="inline-flex items-center gap-0.5 text-leaf" role="status">
                <Check className="size-3.5" /> Saved
              </span>
            )}
            {failed && <span className="text-[#a12626]" role="alert">Not saved — try again</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-1 basis-64 items-center justify-between gap-4 sm:flex-none sm:basis-auto sm:justify-end">
        {stock == null ? (
          <button type="button" onClick={() => changeStock(0, 0)} className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-burgundy">
            Not counted · start counting
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-line bg-white">
              <button type="button" aria-label={`One less ${row.name}`} className="flex size-11 items-center justify-center rounded-full active:bg-sand" onClick={() => changeStock(Math.max(0, stock - 1))}>
                <Minus className="size-4" />
              </button>
              <input
                aria-label={`${row.name} in stock`}
                inputMode="numeric"
                value={stock}
                onChange={(e) => changeStock(Math.min(100000, Number(e.target.value.replace(/\D/g, "")) || 0), 800)}
                className="w-12 bg-transparent text-center text-lg font-medium tabular-nums outline-none"
              />
              <button type="button" aria-label={`One more ${row.name}`} className="flex size-11 items-center justify-center rounded-full active:bg-sand" onClick={() => changeStock(stock + 1)}>
                <Plus className="size-4" />
              </button>
            </div>
            <button type="button" onClick={() => changeStock(null, 0)} className="text-xs text-muted underline underline-offset-2 hover:text-burgundy" title="Stop counting this product">
              stop
              <br />
              counting
            </button>
          </div>
        )}
        <label className="flex shrink-0 items-center gap-2 text-sm font-medium">
          <span className={soldOut ? "text-[#a12626]" : "text-muted"}>Sold out</span>
          <Toggle
            checked={soldOut}
            size="lg"
            tone="red"
            label={`${row.name} sold out`}
            action={async (v) => {
              setSold(v);
              await run(() => setSoldOut(row.id, region, v));
            }}
          />
        </label>
      </div>
    </li>
  );
}

export function StockList({ rows, region }: { rows: StockRow[]; region: string }) {
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const state = (r: StockRow) => (r.soldOut || (r.stock != null && r.stock < r.minQty) ? "out" : r.stock != null && r.stock <= r.lowStockAt ? "low" : "ok");
  const counts = { all: rows.length, low: rows.filter((r) => state(r) === "low").length, out: rows.filter((r) => state(r) === "out").length };
  const shown = rows.filter((r) => filter === "all" || state(r) === filter);
  const groups = [...new Set(shown.map((r) => r.category))];

  return (
    <div>
      <div className="mb-4 flex gap-1.5">
        {(
          [
            ["all", "Everything"],
            ["low", "Running low"],
            ["out", "Sold out"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium ${filter === key ? "border-burgundy bg-burgundy text-paper" : "border-line bg-paper hover:border-burgundy"}`}
          >
            {label} <span className={filter === key ? "opacity-80" : "text-muted"}>{counts[key]}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 && <div className="card px-6 py-10 text-center text-muted">{filter === "low" ? "Nothing is running low." : filter === "out" ? "Nothing is sold out." : "No products are listed in this shop yet."}</div>}
      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g}>
            <h2 className="mb-2 text-xl">{g}</h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {shown.filter((r) => r.category === g).map((r) => (
                <Row key={`${region}-${r.id}`} row={r} region={region} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export type FlavorRow = { id: number; name: string; activeIL: boolean; activeUS: boolean };

function FlavorItem({ f }: { f: FlavorRow }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(f.name);
  const [error, setError] = useState("");
  async function save() {
    const r = await renameFlavor(f.id, name);
    if (r && !r.ok) return setError(r.message ?? "Couldn't rename.");
    setError("");
    setEditing(false);
  }
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 sm:px-4">
      <div className="min-w-0 flex-1 basis-40">
        {editing ? (
          <div className="flex items-center gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} className="field" aria-label="Flavor name" autoFocus />
            <button type="button" onClick={save} className="btn btn-primary btn-sm">Save</button>
          </div>
        ) : (
          <span className="font-medium">{f.name}</span>
        )}
        {error && <div className="text-sm text-[#a12626]">{error}</div>}
      </div>
      <div className="flex items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-muted">Israel</span>
          <Toggle checked={f.activeIL} label={`${f.name} available in Israel`} action={(v) => setFlavorActive(f.id, "IL", v)} />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-muted">USA</span>
          <Toggle checked={f.activeUS} label={`${f.name} available in USA`} action={(v) => setFlavorActive(f.id, "US", v)} />
        </label>
        <button type="button" aria-label={`Rename ${f.name}`} onClick={() => setEditing((e) => !e)} className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
          <Pencil className="size-4" />
        </button>
        <ActionButton
          action={() => removeFlavor(f.id)}
          confirm={`Remove “${f.name}” from the flavor list? (To hide it for a while, use the switches instead.)`}
          className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-[#a12626]"
          title={`Remove ${f.name}`}
        >
          <Trash2 className="size-4" />
        </ActionButton>
      </div>
    </li>
  );
}

export function FlavorList({ flavors }: { flavors: FlavorRow[] }) {
  return (
    <div>
      <ul className="card divide-y divide-line overflow-hidden">
        {flavors.map((f) => (
          <FlavorItem key={f.id} f={f} />
        ))}
      </ul>
      <ActionForm action={addFlavor} resetOnSuccess submitLabel="Add flavor" submitClass="btn btn-outline" className="mt-4 [&>div:last-child]:mt-2">
        <label className="label" htmlFor="new-flavor">Add a new flavor</label>
        <input id="new-flavor" name="name" className="field max-w-xs" placeholder="e.g. Maple" maxLength={60} />
      </ActionForm>
    </div>
  );
}
