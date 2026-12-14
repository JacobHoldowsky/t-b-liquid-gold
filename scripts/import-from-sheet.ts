/**
 * One-time import of the live prices, stock, delivery options and promo codes
 * from the Google Sheet the old site used, so nothing drifts at switch-over.
 * Run it once, right before going live:  npm run db:import-sheet
 * (add --dry to only print what would change)
 */
import "dotenv/config";
import postgres from "postgres";

const SHEET_ID = "1PEnbPeZzaTyl7ckL_NgtqdJXOwXSeUVmgUcHRyX363I";
const dry = process.argv.includes("--dry");
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });

async function rows(sheet: string): Promise<Record<string, unknown>[]> {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheet)}`);
  if (!res.ok) throw new Error(`Google Sheets returned ${res.status} for ${sheet}`);
  const match = (await res.text()).match(/setResponse\(([\s\S]+)\);?\s*$/);
  if (!match) throw new Error("Unexpected Google Sheets response");
  const { table } = JSON.parse(match[1]);
  const headers: string[] = table.cols.map((c: { label: string }) => c.label);
  return table.rows.map((r: { c: ({ v: unknown } | null)[] }) => Object.fromEntries(headers.map((h, i) => [h, r.c?.[i]?.v ?? null])));
}
const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 100));
const bool = (v: unknown) => (typeof v === "boolean" ? v : typeof v === "string" ? v.toLowerCase() === "true" : null);

async function main() {
  for (const r of await rows("Products")) {
    const id = r["Product ID"] as string | null;
    if (!id) continue;
    const priceIL = num(r["Price IL"]), priceUS = num(r["Price US"]);
    const stockIL = bool(r["Stock IL"]), stockUS = bool(r["Stock US"]);
    const found = await sql`select slug, active_il, active_us from products where legacy_id = ${id}`;
    if (!found.length) { console.log(`?  ${id}: not in the new catalog — add it in the admin if still sold`); continue; }
    for (const p of found) {
      console.log(`✓  ${p.slug}: IL ${priceIL ?? "—"} / US ${priceUS ?? "—"}  stock IL ${stockIL} US ${stockUS}`);
      if (dry) continue;
      // Only touch the region(s) the product is actually sold in.
      if (p.active_il && priceIL != null) await sql`update products set price_il = ${priceIL} where slug = ${p.slug}`;
      if (p.active_us && priceUS != null) await sql`update products set price_us = ${priceUS} where slug = ${p.slug}`;
      if (stockIL != null) await sql`update products set sold_out_il = ${!stockIL} where slug = ${p.slug}`;
      if (stockUS != null) await sql`update products set sold_out_us = ${!stockUS} where slug = ${p.slug}`;
    }
  }
  const deliveries = (await rows("Deliveries")).filter((r) => r["Delivery ID"] && r.Label);
  if (deliveries.length && !dry) await sql`update delivery_options set active = false`;
  let order = 0;
  for (const r of deliveries) {
    const region = String(r.Region).toLowerCase() === "us" ? "US" : "IL";
    const price = (region === "US" ? num(r["Price US"]) : num(r["Price IL"])) ?? 0;
    const whatsapp = bool(r["WhatsApp Only"]) === true;
    console.log(`✓  delivery ${r["Delivery ID"]} (${region}) ${price}`);
    if (dry) continue;
    order += 10;
    await sql`
      insert into delivery_options (code, region, label, price, active, whatsapp_only, is_pickup, sort_order)
      values (${String(r["Delivery ID"])}, ${region}, ${String(r.Label)}, ${price}, ${bool(r.Active) === true}, ${whatsapp},
              ${price === 0 && !whatsapp}, ${order})
      on conflict (code) do update set label = excluded.label, price = excluded.price, active = excluded.active,
              whatsapp_only = excluded.whatsapp_only, sort_order = excluded.sort_order`;
  }
  for (const r of await rows("Promos")) {
    const code = String(r["Promo Code"] ?? "").trim();
    const percent = Number(r["Discount Percent"]);
    if (!code || !(percent > 0 && percent <= 100)) continue;
    console.log(`✓  promo ${code} ${percent}%`);
    if (dry) continue;
    await sql`insert into promo_codes (code, description, percent, active) values (${code}, ${String(r.Description ?? "")}, ${Math.round(percent)}, ${bool(r.Active) === true})
              on conflict (code) do update set percent = excluded.percent, active = excluded.active, description = excluded.description`;
  }
  await sql.end();
  console.log(dry ? "Dry run — nothing was changed." : "Import finished. Review Delivery in the admin (towns lists / pickup notes).");
}
main().catch((e) => { console.error(e); process.exit(1); });
