"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/format";

/**
 * A form that sends its fields to a server action and shows "Saved" or the
 * error next to the button. Typed values are kept if something goes wrong.
 */
export function ActionForm({
  action,
  children,
  className,
  submitLabel = "Save",
  submitClass = "btn btn-primary",
  resetOnSuccess = false,
  confirm: confirmMessage,
  footer,
}: {
  action: (data: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  submitLabel?: ReactNode;
  submitClass?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
  footer?: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state?.ok) return;
    const t = setTimeout(() => setState(null), 3500);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        const data = new FormData(e.currentTarget);
        start(async () => {
          try {
            const result = await action(data);
            setState(result ?? { ok: true });
            if ((result?.ok ?? true) && resetOnSuccess) ref.current?.reset();
          } catch (err) {
            if (isRedirect(err)) throw err;
            setState({ ok: false, message: "Something went wrong. Please try again." });
          }
        });
      }}
    >
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className={submitClass} disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {submitLabel}
        </button>
        {footer}
        <FormMessage state={state} />
      </div>
    </form>
  );
}

function isRedirect(err: unknown) {
  return typeof err === "object" && err !== null && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null;
  if (state.ok)
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-leaf" role="status">
        <Check className="size-4" /> {state.message ?? "Saved"}
      </span>
    );
  return (
    <span className="text-sm font-medium text-[#a12626]" role="alert">
      {state.message ?? "Something went wrong."}
    </span>
  );
}

/** On/off switch that saves immediately. */
export function Toggle({
  checked,
  action,
  label,
  size = "md",
  tone = "green",
  disabled,
}: {
  checked: boolean;
  action: (value: boolean) => Promise<unknown>;
  label: string;
  size?: "md" | "lg";
  tone?: "green" | "red";
  disabled?: boolean;
}) {
  const [value, setValue] = useState(checked);
  const [pending, start] = useTransition();
  useEffect(() => setValue(checked), [checked]);
  const big = size === "lg";
  const on = tone === "red" ? "bg-[#b23a3a]" : "bg-leaf";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        const next = !value;
        setValue(next);
        start(async () => {
          try {
            await action(next);
          } catch {
            setValue(!next);
          }
        });
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors ${big ? "h-8 w-14" : "h-7 w-12"} ${
        value ? on : "bg-[#d9cdb9]"
      } ${pending ? "opacity-70" : ""}`}
    >
      <span
        className={`inline-block rounded-full bg-white shadow transition-transform ${big ? "size-6" : "size-5"} ${
          value ? (big ? "translate-x-7" : "translate-x-6") : "translate-x-1"
        }`}
      />
    </button>
  );
}

/** Button that runs a server action, optionally after an "are you sure?". */
export function ActionButton({
  action,
  confirm: confirmMessage,
  children,
  className = "btn btn-outline btn-sm",
  title,
}: {
  action: () => Promise<unknown>;
  confirm?: string;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        title={title}
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirmMessage && !window.confirm(confirmMessage)) return;
          setError("");
          start(async () => {
            try {
              const result = (await action()) as ActionState | void;
              if (result && result.ok === false) setError(result.message ?? "That didn't work.");
            } catch (err) {
              if (isRedirect(err)) throw err;
              setError("That didn't work. Please try again.");
            }
          });
        }}
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {children}
      </button>
      {error && (
        <span className="text-sm text-[#a12626]" role="alert">
          {error}
        </span>
      )}
    </>
  );
}

/** Checkbox styled as a labelled row, for use inside forms. */
export function CheckRow({
  name,
  defaultChecked,
  label,
  hint,
  onChange,
}: {
  name: string;
  defaultChecked?: boolean;
  label: ReactNode;
  hint?: ReactNode;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        onChange={(e) => onChange?.(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 rounded border-line accent-burgundy"
      />
      <span>
        <span className="block text-[0.95rem] font-medium leading-snug">{label}</span>
        {hint && <span className="hint mt-0.5 block">{hint}</span>}
      </span>
    </label>
  );
}
