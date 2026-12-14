import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/auth";
import { findOrders, readOrderFilter } from "@/lib/admin/order-filter";
import { itemsByOrder } from "@/lib/admin/queries";
import { formatDateTime } from "@/lib/admin/format";
import { readyLabel, statusLabel } from "@/lib/order-status";

function cell(value: unknown): string {
  let text = String(value ?? "");
  // Stop spreadsheet programs from treating customer text as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  if (!(await getAdmin())) return new NextResponse("Please sign in", { status: 401 });
  const filter = readOrderFilter(Object.fromEntries(request.nextUrl.searchParams));
  const list = await findOrders(filter, 5000);
  const items = await itemsByOrder(list.map((o) => o.id));

  const header = [
    "Order", "Date", "Status", "Payment", "Shop", "Customer", "Email", "Phone", "Items", "Items total", "Discount", "Promo code",
    "Delivery", "Delivery fee", "Total", "Currency", "Recipient", "Recipient phone", "Address", "Apartment", "Floor", "Entry code",
    "City", "State", "Zip", "Seminary / yeshiva", "Gift note", "Comments", "Private notes", "Source",
  ];
  const rows = list.map((o) => [
    o.number,
    formatDateTime(o.createdAt),
    o.status === "ready" ? readyLabel(o.isPickup, o.region) : statusLabel[o.status],
    o.paymentStatus,
    o.region === "US" ? "USA" : "Israel",
    o.customerName,
    o.customerEmail,
    o.customerPhone,
    (items.get(o.id) ?? []).map((i) => `${i.quantity} x ${i.name}${i.flavors ? ` (${i.flavors})` : ""}`).join("; "),
    ((o.subtotal - o.discount) / 100).toFixed(2),
    (o.discount / 100).toFixed(2),
    o.promoCode,
    o.deliveryLabel,
    (o.deliveryFee / 100).toFixed(2),
    (o.total / 100).toFixed(2),
    o.currency,
    o.recipientName,
    o.recipientPhone,
    o.address,
    o.apartment,
    o.floor,
    o.entryCode,
    o.city,
    o.state,
    o.zip,
    o.institution,
    o.giftNote,
    o.comments,
    o.internalNotes,
    o.source === "test" ? "practice" : o.source,
  ]);
  // BOM so Excel opens Hebrew text correctly.
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tb-orders-${filter.tab}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
