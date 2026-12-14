import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { messages, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "../_components/nav";
import { logout } from "../login/actions";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [[{ newOrders }], [{ unread }]] = await Promise.all([
    db.select({ newOrders: sql<number>`count(*)::int` }).from(orders).where(eq(orders.status, "new")),
    db.select({ unread: sql<number>`count(*)::int` }).from(messages).where(eq(messages.read, false)),
  ]);

  return (
    <div className="min-h-dvh bg-cream">
      <AdminNav counts={{ newOrders, unread }} name={admin.name} logout={logout} />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}
