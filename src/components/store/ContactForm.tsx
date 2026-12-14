"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { sendContactAction, type ContactState } from "@/lib/store-actions";

export function ContactForm({ topic = "general", placeholder }: { topic?: "general" | "wholesale" | "corporate"; placeholder?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactAction, null);

  if (state?.ok) {
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center" role="status">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-leaf-soft text-leaf">
          <Check size={26} />
        </span>
        <p className="mt-5 font-display text-3xl">Message sent</p>
        <p className="mt-2 text-muted">Thank you for reaching out — we'll get back to you shortly.</p>
      </div>
    );
  }
  return (
    <form action={action} className="card space-y-4 p-6 md:p-8">
      <input type="hidden" name="topic" value={topic} />
      {/* Honeypot: hidden from people, irresistible to bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="c-name">Your name</label>
          <input id="c-name" name="name" className="field" required autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="c-email">Email</label>
          <input id="c-email" name="email" type="email" className="field" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">Phone</label>
          <input id="c-phone" name="phone" type="tel" className="field" autoComplete="tel" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="c-body">Message</label>
        <textarea id="c-body" name="body" className="field" rows={5} required placeholder={placeholder} />
      </div>
      {state?.error ? <p role="alert" className="text-sm text-[#b23a2c]">{state.error}</p> : null}
      <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader2 size={18} className="animate-spin" /> : null}
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
