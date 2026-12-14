import { desc } from "drizzle-orm";
import { ChevronDown } from "lucide-react";
import { db } from "@/db";
import { promoCodes, type PromoCode } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/admin/format";
import { Empty, PageHeader, Section } from "../../_components/bits";
import { ActionButton, ActionForm, Toggle } from "../../_components/ui";
import { deletePromo, savePromo, setPromoActive } from "./actions";

export const metadata = { title: "Promo codes" };

const dayInIsrael = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(d);

function Fields({ p }: { p?: PromoCode }) {
  const uid = p ? `p${p.id}` : "new";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div>
        <label className="label" htmlFor={`${uid}-code`}>Code</label>
        <input id={`${uid}-code`} name="code" className="field uppercase" defaultValue={p?.code} placeholder="HONEY10" maxLength={30} autoCapitalize="characters" autoComplete="off" required />
      </div>
      <div>
        <label className="label" htmlFor={`${uid}-percent`}>Discount (%)</label>
        <input id={`${uid}-percent`} name="percent" className="field" inputMode="numeric" defaultValue={p?.percent} placeholder="10" required />
      </div>
      <div>
        <label className="label" htmlFor={`${uid}-exp`}>Last day it works (optional)</label>
        <input id={`${uid}-exp`} name="expiresAt" type="date" className="field" defaultValue={p?.expiresAt ? dayInIsrael(p.expiresAt) : ""} />
      </div>
      <div>
        <label className="label" htmlFor={`${uid}-desc`}>Note to yourself (optional)</label>
        <input id={`${uid}-desc`} name="description" className="field" defaultValue={p?.description} placeholder="e.g. For the shul newsletter" maxLength={200} />
      </div>
    </div>
  );
}

export default async function PromosPage() {
  await requireAdmin();
  const list = await db.select().from(promoCodes).orderBy(desc(promoCodes.createdAt));
  const now = new Date();

  return (
    <div>
      <PageHeader title="Promo codes" intro="Codes customers can type at checkout for a percentage off. The discount comes off the gifts only — never the delivery." />

      <Section title="Add a code">
        <ActionForm action={savePromo} submitLabel="Add code" resetOnSuccess>
          <Fields />
        </ActionForm>
      </Section>

      <h2 className="mb-3 mt-10 text-3xl">Your codes</h2>
      {list.length === 0 ? (
        <Empty>No promo codes yet.</Empty>
      ) : (
        <ul className="space-y-2">
          {list.map((p) => {
            const expired = p.expiresAt != null && p.expiresAt < now;
            return (
              <li key={p.id} className="card overflow-hidden">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-lg font-semibold tracking-wide">{p.code}</span>
                        <span className="badge badge-gold">{p.percent}% off</span>
                        {expired ? <span className="badge badge-red">Expired</span> : !p.active ? <span className="badge">Switched off</span> : null}
                      </div>
                      <div className="mt-1 text-sm text-muted">
                        Used {p.timesUsed} {p.timesUsed === 1 ? "time" : "times"}
                        {p.expiresAt ? ` · ${expired ? "ended" : "works until"} ${formatDate(p.expiresAt)}` : " · no end date"}
                        {p.description ? ` · ${p.description}` : ""}
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-sm text-muted">
                      Edit <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                    </span>
                  </summary>
                  <div className="border-t border-line bg-cream/50 px-4 py-5">
                    <ActionForm
                      action={savePromo}
                      footer={
                        <ActionButton action={deletePromo.bind(null, p.id)} confirm={`Delete the code ${p.code}? Customers won't be able to use it any more.`} className="btn btn-ghost btn-sm text-[#a12626]">
                          Delete
                        </ActionButton>
                      }
                    >
                      <Fields p={p} />
                    </ActionForm>
                  </div>
                </details>
                <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-sm">
                  <span className="text-muted">{p.active ? "Customers can use this code" : "Switched off"}</span>
                  <Toggle checked={p.active} label={`${p.code} active`} action={setPromoActive.bind(null, p.id)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
