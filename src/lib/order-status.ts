import type { OrderStatus } from "@/db/schema";

export const statusLabel: Record<OrderStatus, string> = {
  pending: "Unpaid",
  new: "New",
  preparing: "Preparing",
  ready: "On its way",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Wording that depends on pickup vs delivery. */
export function readyLabel(isPickup: boolean, region: string) {
  if (isPickup) return "Ready for pickup";
  return region === "US" ? "Shipped" : "Out for delivery";
}

/** The natural next step for an order, used for the big button in the admin. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case "new":
      return "preparing";
    case "preparing":
      return "ready";
    case "ready":
      return "completed";
    default:
      return null;
  }
}

/** Orders Batya still has to do something about. */
export const OPEN_STATUSES: OrderStatus[] = ["new", "preparing", "ready"];
