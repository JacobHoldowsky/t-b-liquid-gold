"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import type { ActionState } from "@/lib/admin/format";
import { ActionButton, FormMessage } from "../../../_components/ui";
import {
  cancelOrder, deleteOrder, markPaidByHand, markRefunded, reopenOrder, resendConfirmation, setOrderStatus,
} from "../actions";

export function NextStep({
  id,
  next,
  label,
  canEmail,
  emailHint,
}: {
  id: number;
  next: OrderStatus;
  label: string;
  canEmail: boolean;
  emailHint: string;
}) {
  const [pending, start] = useTransition();
  const [email, setEmail] = useState(canEmail);
  const [state, setState] = useState<ActionState>(null);
  return (
    <div>
      <button
        type="button"
        className="btn btn-primary btn-lg w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setState(await setOrderStatus(id, next, canEmail && email));
          })
        }
      >
        {pending ? <Loader2 className="size-5 animate-spin" /> : null}
        {label}
        <ArrowRight className="size-5" />
      </button>
      {canEmail && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="mt-0.5 size-5 accent-burgundy" />
          <span>{emailHint}</span>
        </label>
      )}
      <div className="mt-2 min-h-5">
        <FormMessage state={state?.message || state?.ok === false ? state : null} />
      </div>
    </div>
  );
}

export function StepBack({ id, to, label }: { id: number; to: OrderStatus; label: string }) {
  return (
    <ActionButton action={() => setOrderStatus(id, to, false)} className="text-sm text-muted underline underline-offset-4 hover:text-burgundy">
      {label}
    </ActionButton>
  );
}

export function MarkPaid({ id, hasEmail }: { id: number; hasEmail: boolean }) {
  const [email, setEmail] = useState(false);
  return (
    <div className="rounded-xl border border-[#e6c3c3] bg-[#fbeaea] p-4">
      <p className="font-medium text-[#7d1f1f]">This order hasn&apos;t been paid yet.</p>
      <p className="mt-1 text-sm text-[#7d1f1f]/80">When the money arrives (cash, Bit, transfer), mark it here. Counted items come off your stock at that point.</p>
      {hasEmail && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="mt-0.5 size-5 accent-burgundy" />
          <span>Email the customer their order confirmation</span>
        </label>
      )}
      <div className="mt-3">
        <ActionButton action={() => markPaidByHand(id, email)} className="btn btn-primary btn-sm">
          Mark as paid
        </ActionButton>
      </div>
    </div>
  );
}

export function CancelOrder({ id, paid, countsStock }: { id: number; paid: boolean; countsStock: boolean }) {
  const [open, setOpen] = useState(false);
  const [restock, setRestock] = useState(true);
  if (!open)
    return (
      <button type="button" className="btn btn-danger btn-sm" onClick={() => setOpen(true)}>
        Cancel order
      </button>
    );
  return (
    <div className="w-full rounded-xl border border-[#e6c3c3] bg-[#fbeaea] p-4">
      <p className="font-medium text-[#7d1f1f]">Cancel this order?</p>
      <p className="mt-1 text-sm text-[#7d1f1f]/80">
        It moves to the Cancelled list. {paid ? "This does not give the money back — refund the customer in Stripe (or however they paid)." : ""}
      </p>
      {paid && countsStock && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5 size-5 accent-burgundy" />
          <span>Put the items back in stock</span>
        </label>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton action={() => cancelOrder(id, paid && countsStock && restock)} className="btn btn-danger btn-sm">
          Yes, cancel it
        </ActionButton>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Keep order
        </button>
      </div>
    </div>
  );
}

export function MoreActions({
  id,
  canResend,
  canRefund,
  canDelete,
  cancelled,
}: {
  id: number;
  canResend: boolean;
  canRefund: boolean;
  canDelete: boolean;
  cancelled: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canResend && (
        <ActionButton action={() => resendConfirmation(id)} confirm="Send the order confirmation email again (to the customer and to you)?">
          Send confirmation again
        </ActionButton>
      )}
      {canRefund && (
        <ActionButton
          action={() => markRefunded(id)}
          confirm="Record this order as refunded? This only makes a note here — the money itself is returned in Stripe."
        >
          Record as refunded
        </ActionButton>
      )}
      {cancelled && (
        <ActionButton action={() => reopenOrder(id)} confirm="Re-open this order? Stock won't be changed.">
          Re-open order
        </ActionButton>
      )}
      {canDelete && (
        <ActionButton action={() => deleteOrder(id)} className="btn btn-danger btn-sm" confirm="Delete this order for good? This can't be undone.">
          Delete
        </ActionButton>
      )}
    </div>
  );
}
