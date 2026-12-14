import "server-only";
import { Resend } from "resend";
import type { Order, OrderItem } from "@/db/schema";
import { formatMoney, regionInfo, type Region } from "./region";
import { getSettings } from "./settings";

const FROM = process.env.EMAIL_FROM || "T&B Liquid Gold <contact@uxilitypro.com>";
const BURGUNDY = "#7c2234";

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function send(message: { to: string[]; subject: string; html: string; replyTo?: string }) {
  const to = message.to.filter(Boolean);
  if (!to.length) return;
  if (!process.env.RESEND_API_KEY) {
    console.log(`[email not sent — RESEND_API_KEY missing] to=${to.join(",")} subject="${message.subject}"`);
    return;
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: FROM, ...message, to });
  if (error) throw new Error(error.message);
}

function splitEmails(value: string | undefined) {
  return (value ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter((e) => e.includes("@"));
}

/** Who gets told about orders/messages: Israel inbox always, US inbox too for US orders. */
export async function notifyRecipients(region: Region, mode: "order" | "contact"): Promise<string[]> {
  const s = await getSettings();
  const il = splitEmails(s.notifyEmailsIL || process.env.PERSONAL_EMAIL);
  const us = splitEmails(s.notifyEmailsUS || process.env.US_PERSONAL_EMAIL);
  if (mode === "contact") return region === "US" && us.length ? us : il;
  return [...new Set(region === "US" ? [...il, ...us] : il)];
}

function trackButton(order: Order) {
  const siteUrl = (process.env.SITE_URL || "").replace(/\/$/, "");
  if (!siteUrl) return "";
  const href = `${siteUrl}/order/${encodeURIComponent(order.number)}?key=${encodeURIComponent(order.token)}`;
  return `<p style="text-align:center;margin:26px 0 6px"><a href="${href}" style="display:inline-block;background:${BURGUNDY};color:#fffdf8;text-decoration:none;padding:12px 26px;border-radius:999px;font-size:14px;letter-spacing:.04em">Track your order</a></p>`;
}

function shell(title: string, subtitle: string, body: string) {
  return `<div style="background:#f7f1e6;padding:28px 12px;font-family:Georgia,'Times New Roman',serif;color:#2b1d17">
  <div style="max-width:600px;margin:0 auto;background:#fffdf8;border:1px solid #eadfcb;border-radius:14px;overflow:hidden">
    <div style="background:${BURGUNDY};color:#fbf3e4;text-align:center;padding:26px 20px">
      <div style="letter-spacing:.28em;font-size:11px;text-transform:uppercase;opacity:.8">T&amp;B Liquid Gold</div>
      <div style="font-size:26px;margin-top:8px">${esc(title)}</div>
      <div style="font-size:14px;margin-top:6px;opacity:.85;font-family:Arial,sans-serif">${subtitle}</div>
    </div>
    <div style="padding:26px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55">${body}</div>
    <div style="padding:18px 28px;border-top:1px solid #eadfcb;font-family:Arial,sans-serif;font-size:12px;color:#8a7767;text-align:center">
      Flavored creamed honey, handcrafted in Israel · tandbeeliquidgold@gmail.com
    </div>
  </div></div>`;
}

function row(label: string, value: string) {
  return value ? `<tr><td style="padding:3px 14px 3px 0;color:#8a7767;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:3px 0">${esc(value)}</td></tr>` : "";
}

function orderBody(order: Order, items: OrderItem[], forAdmin: boolean) {
  const region = order.region as Region;
  const money = (n: number) => formatMoney(n, region);
  const lines = items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0e7d6"><strong>${i.quantity} × ${esc(i.name)}</strong>${
          i.flavors ? `<div style="color:#8a7767;font-size:13px">${esc(i.flavors)}</div>` : ""
        }</td>
        <td style="padding:10px 0;border-bottom:1px solid #f0e7d6;text-align:right;white-space:nowrap">${money(i.lineTotal)}</td>
      </tr>`,
    )
    .join("");
  const totals = `
    <tr><td style="padding-top:10px;color:#8a7767">Items</td><td style="padding-top:10px;text-align:right">${money(order.subtotal - order.discount)}</td></tr>
    ${order.discount ? `<tr><td style="color:#8a7767">Includes ${order.promoPercent}% off (${esc(order.promoCode)})</td><td style="text-align:right">−${money(order.discount)}</td></tr>` : ""}
    <tr><td style="color:#8a7767">${order.isPickup ? "Pickup" : "Delivery"}</td><td style="text-align:right">${order.deliveryFee ? money(order.deliveryFee) : order.deliveryLabel ? "Free" : "—"}</td></tr>
    <tr><td style="padding-top:6px;font-size:17px"><strong>Total</strong></td><td style="padding-top:6px;text-align:right;font-size:17px"><strong>${money(order.total)}</strong></td></tr>`;

  const building = [order.apartment && `Apt ${order.apartment}`, order.floor && `Floor ${order.floor}`, order.entryCode && `Code ${order.entryCode}`]
    .filter(Boolean)
    .join(" · ");
  const cityLine = [order.city, order.state, order.zip].filter(Boolean).join(", ");
  const delivery = `<table style="font-size:14px;border-collapse:collapse">
      ${row(order.isPickup ? "Pickup" : "Delivery", order.deliveryLabel)}
      ${row("Recipient", order.recipientName)}
      ${row("Address", [order.address, building, cityLine].filter(Boolean).join("\n"))}
      ${row("Recipient phone", order.recipientPhone)}
      ${row("Seminary / yeshiva", order.institution)}
    </table>`.replace(/\n/g, "<br>");
  const customer = `<table style="font-size:14px;border-collapse:collapse">
      ${row("Name", order.customerName)}${row("Email", order.customerEmail)}${row("Phone", order.customerPhone)}
    </table>`;
  const h = (t: string) => `<h3 style="font-family:Georgia,serif;font-weight:normal;font-size:18px;color:${BURGUNDY};margin:26px 0 8px">${t}</h3>`;
  const note = (t: string) => `<div style="background:#f7f1e6;border-radius:10px;padding:12px 14px;white-space:pre-wrap">${esc(t)}</div>`;

  return `
    ${forAdmin ? "" : `<p>Dear ${esc(order.customerName.trim())},</p><p>Thank you for your order! We're getting it ready with lots of love. Here are the details:</p>`}
    <table style="width:100%;border-collapse:collapse;font-size:15px">${lines}${totals}</table>
    ${order.giftNote ? h("Gift note") + note(order.giftNote) : ""}
    ${order.comments ? h("Comments") + note(order.comments) : ""}
    ${order.deliveryLabel || order.recipientName ? h(order.isPickup ? "Pickup" : "Delivery") + delivery : ""}
    ${h("Customer")}${customer}
    ${
      order.institution && !forAdmin
        ? `<p style="font-size:13px;color:#8a7767;margin-top:18px">If the student is unreachable, packages are delivered to the school's office, reception or guard, or given to a fellow student. We cannot accept responsibility once a package has been delivered to the institution.</p>`
        : ""
    }
    ${forAdmin ? "" : `<p style="margin-top:22px">Questions? Just reply to this email or message us on <a href="${regionInfo[region].whatsapp}" style="color:${BURGUNDY}">WhatsApp</a>.</p>`}`;
}

export async function sendOrderEmails(order: Order, items: OrderItem[]) {
  const siteUrl = process.env.SITE_URL || "";
  const tasks: Promise<void>[] = [];
  if (order.customerEmail) {
    tasks.push(
      send({
        to: [order.customerEmail],
        subject: `Your T&B Liquid Gold order ${order.number}`,
        html: shell("Thank you for your order", `Order ${esc(order.number)}`, orderBody(order, items, false) + trackButton(order)),
      }),
    );
  }
  const admins = await notifyRecipients(order.region as Region, "order");
  tasks.push(
    send({
      to: admins,
      replyTo: order.customerEmail || undefined,
      subject: `New order ${order.number} — ${order.customerName} (${formatMoney(order.total, order.region as Region)})`,
      html: shell(
        "New order received",
        `Order ${esc(order.number)}${siteUrl ? ` · <a href="${siteUrl}/admin/orders/${order.id}" style="color:#fbf3e4">open in admin</a>` : ""}`,
        orderBody(order, items, true),
      ),
    }),
  );
  const results = await Promise.allSettled(tasks);
  const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
  if (failed) throw failed.reason;
}

/** "Your order is on its way / ready for pickup" */
export async function sendStatusEmail(order: Order, headline: string, message: string) {
  if (!order.customerEmail) return;
  await send({
    to: [order.customerEmail],
    subject: `${headline} — order ${order.number}`,
    html: shell(headline, `Order ${esc(order.number)}`, `<p>Dear ${esc(order.customerName.trim())},</p><p>${esc(message)}</p>${trackButton(order)}<p>Thank you for choosing T&amp;B Liquid Gold!</p>`),
  });
}

export async function sendContactEmails(m: { name: string; email: string; phone: string; body: string; region: Region; topic: string }) {
  const to = await notifyRecipients(m.region, "contact");
  await send({
    to,
    replyTo: m.email,
    subject: `New ${m.topic === "general" ? "" : m.topic + " "}message from ${m.name}`,
    html: shell(
      "New message",
      "From the website contact form",
      `<table style="font-size:14px;border-collapse:collapse">${row("Name", m.name)}${row("Email", m.email)}${row("Phone", m.phone)}${row("Shop", regionInfo[m.region].name)}</table>
       <div style="background:#f7f1e6;border-radius:10px;padding:12px 14px;white-space:pre-wrap;margin-top:14px">${esc(m.body)}</div>`,
    ),
  });
  await send({
    to: [m.email],
    subject: "Thank you for contacting T&B Liquid Gold",
    html: shell("Thank you for reaching out", "We received your message", `<p>Dear ${esc(m.name)},</p><p>Thank you for getting in touch. We'll get back to you shortly.</p>`),
  });
}
