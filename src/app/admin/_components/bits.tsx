import type { ReactNode } from "react";
import type { Order } from "@/db/schema";
import { readyLabel, statusLabel } from "@/lib/order-status";

export function PageHeader({
  title,
  intro,
  actions,
  eyebrow,
}: {
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="text-[2rem] leading-none sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-[0.95rem] text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

const statusBadge: Record<string, string> = {
  pending: "badge",
  new: "badge badge-burgundy",
  preparing: "badge badge-gold",
  ready: "badge badge-blue",
  completed: "badge badge-green",
  cancelled: "badge badge-red",
};

export function StatusBadge({ order }: { order: Pick<Order, "status" | "isPickup" | "region" | "paymentStatus"> }) {
  const label = order.status === "ready" ? readyLabel(order.isPickup, order.region) : statusLabel[order.status];
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={statusBadge[order.status] ?? "badge"}>{label}</span>
      {order.paymentStatus === "refunded" && <span className="badge badge-red">Refunded</span>}
      {order.paymentStatus === "unpaid" && order.status !== "pending" && order.status !== "cancelled" && (
        <span className="badge badge-red">Not paid</span>
      )}
    </span>
  );
}

export function RegionFlag({ region }: { region: string }) {
  return (
    <span className="badge" title={region === "US" ? "USA shop" : "Israel shop"}>
      {region === "US" ? "USA" : "Israel"}
    </span>
  );
}

export function Thumb({ src, alt = "", size = 48, fit = "contain" }: { src: string; alt?: string; size?: number; fit?: string }) {
  return (
    <span
      className="photo-tile block shrink-0 rounded-lg"
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className={`size-full ${fit === "cover" ? "object-cover" : "object-contain"}`} />
      ) : null}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="card px-6 py-12 text-center text-muted">{children}</div>;
}

export function Section({ title, children, aside }: { title: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-2xl">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
