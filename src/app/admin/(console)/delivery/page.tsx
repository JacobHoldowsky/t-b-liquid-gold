import { asc } from "drizzle-orm";
import { ChevronDown, Plus } from "lucide-react";
import { db } from "@/db";
import { deliveryOptions, type DeliveryOption } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { moneyInput } from "@/lib/admin/format";
import { formatMoney, regionInfo, type Region } from "@/lib/region";
import { PageHeader } from "../../_components/bits";
import { ActionButton, ActionForm, CheckRow, Toggle } from "../../_components/ui";
import { deleteDeliveryOption, saveDeliveryOption, setDeliveryActive } from "./actions";

export const metadata = { title: "Delivery" };

function Fields({ o, region }: { o?: DeliveryOption; region: Region }) {
  const uid = o ? `d${o.id}` : `new-${region}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {o && <input type="hidden" name="id" value={o.id} />}
      <input type="hidden" name="region" value={region} />
      <div>
        <label className="label" htmlFor={`${uid}-label`}>Name customers see</label>
        <input id={`${uid}-label`} name="label" className="field" defaultValue={o?.label} placeholder="e.g. Delivery to Jerusalem" maxLength={120} required />
      </div>
      <div>
        <label className="label" htmlFor={`${uid}-price`}>Price ({regionInfo[region].symbol})</label>
        <input id={`${uid}-price`} name="price" className="field" inputMode="decimal" defaultValue={o ? moneyInput(o.price) : ""} placeholder="0 = free" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${uid}-towns`}>Towns covered (optional)</label>
        <textarea id={`${uid}-towns`} name="towns" className="field" rows={2} defaultValue={o?.towns} placeholder="e.g. Ramat Beit Shemesh, Beit Shemesh, Tzur Hadassah" />
        <p className="hint mt-1">If you list towns, customers are asked to confirm theirs is one of them.</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${uid}-note`}>Note shown when chosen (optional)</label>
        <input id={`${uid}-note`} name="note" className="field" defaultValue={o?.note} placeholder="e.g. Pickup Sunday–Thursday, 9am–5pm" maxLength={500} />
      </div>
      <div className="sm:col-span-2">
        <CheckRow name="isPickup" defaultChecked={o?.isPickup} label="This is pickup" hint="Customers aren't asked for a delivery address." />
        <CheckRow name="whatsappOnly" defaultChecked={o?.whatsappOnly} label="Arrange by WhatsApp instead of paying online" hint="Use this for places where you need to quote the delivery yourself." />
      </div>
      <div>
        <label className="label" htmlFor={`${uid}-sort`}>Position in the list</label>
        <input id={`${uid}-sort`} name="sortOrder" className="field max-w-28" inputMode="numeric" defaultValue={o?.sortOrder ?? ""} placeholder="last" />
        <p className="hint mt-1">Lower numbers come first.</p>
      </div>
    </div>
  );
}

export default async function DeliveryPage() {
  await requireAdmin();
  const all = await db.select().from(deliveryOptions).orderBy(asc(deliveryOptions.sortOrder), asc(deliveryOptions.label));

  return (
    <div>
      <PageHeader title="Delivery" intro="The delivery and pickup choices customers see at checkout, with their prices. Switch one off to hide it for a while without losing it." />
      <div className="space-y-10">
        {(["IL", "US"] as const).map((region) => {
          const list = all.filter((o) => o.region === region);
          return (
            <section key={region}>
              <h2 className="mb-3 text-3xl">{region === "IL" ? "Israel shop" : "USA shop"}</h2>
              {list.length === 0 && <div className="card px-6 py-8 text-center text-muted">No delivery options yet. Add one below.</div>}
              <ul className="space-y-2">
                {list.map((o) => (
                  <li key={o.id} className={`card overflow-hidden ${o.active ? "" : "opacity-75"}`}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <div className="font-medium leading-snug">{o.label}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                            <span className="font-medium text-ink">{o.whatsappOnly ? "By WhatsApp" : o.price === 0 ? "Free" : formatMoney(o.price, region)}</span>
                            {o.isPickup && <span className="badge badge-blue">Pickup</span>}
                            {o.whatsappOnly && <span className="badge badge-gold">WhatsApp only</span>}
                            {!o.active && <span className="badge">Hidden</span>}
                          </div>
                        </div>
                        <span className="flex items-center gap-1 text-sm text-muted">
                          Edit <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                        </span>
                      </summary>
                      <div className="border-t border-line bg-cream/50 px-4 py-5">
                        <ActionForm
                          action={saveDeliveryOption}
                          footer={
                            <ActionButton
                              action={deleteDeliveryOption.bind(null, o.id)}
                              confirm={`Delete “${o.label}” for good? If you only want to hide it for now, use the switch instead.`}
                              className="btn btn-ghost btn-sm text-[#a12626]"
                            >
                              Delete
                            </ActionButton>
                          }
                        >
                          <Fields o={o} region={region} />
                        </ActionForm>
                      </div>
                    </details>
                    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-sm">
                      <span className="text-muted">{o.active ? "Showing at checkout" : "Hidden from checkout"}</span>
                      <Toggle checked={o.active} label={`Show ${o.label} at checkout`} action={setDeliveryActive.bind(null, o.id)} />
                    </div>
                  </li>
                ))}
              </ul>
              <details className="card mt-3">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-medium text-burgundy [&::-webkit-details-marker]:hidden">
                  <Plus className="size-4" /> Add a delivery option for {region === "IL" ? "Israel" : "the USA"}
                </summary>
                <div className="border-t border-line px-4 py-5">
                  <ActionForm action={saveDeliveryOption} submitLabel="Add option" resetOnSuccess>
                    <Fields region={region} />
                  </ActionForm>
                </div>
              </details>
            </section>
          );
        })}
      </div>
    </div>
  );
}
