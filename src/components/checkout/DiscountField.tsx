"use client";

import { Tag, X } from "lucide-react";
import { useId, useState } from "react";
import type { Discount } from "@/lib/checkout";
import { quoteDiscount } from "@/lib/order/client";
import { formatPrice } from "@/lib/pricing";
import { wordsFor } from "./usePayment";

/** Lives inside the checkout form's page, so Enter here adds the code and never pays. */
export function DiscountField({ subtotal, value, disabled, onChange }: {
  subtotal: number; value: Discount | null; disabled: boolean; onChange: (d: Discount | null) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const apply = async () => {
    if (busy) return;
    if (!code.trim()) return setError("Enter a discount code.");
    setBusy(true);
    setError("");
    try {
      onChange(await quoteDiscount(code, subtotal));
      setCode("");
      setOpen(false);
    } catch (e) { setError(wordsFor(e)); }
    setBusy(false);
  };

  if (value)
    return (
      <div role="status" className="mt-4 flex min-h-12 items-center gap-2.5 rounded-control bg-lime pl-4">
        <Tag size={18} aria-hidden />
        <span className="min-w-0 truncate"><strong className="font-semibold">{value.code}</strong> takes {formatPrice(value.off)} off</span>
        <button type="button" disabled={disabled} aria-label={`Remove code ${value.code}`} onClick={() => onChange(null)} className="ml-auto grid size-12 shrink-0 place-items-center rounded-control"><X size={18} aria-hidden /></button>
      </div>
    );
  if (!open)
    return <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"><Tag size={18} aria-hidden /> Add a discount code</button>;
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-1.5 block font-medium">Discount code</label>
      <div className="flex gap-2">
        <input
          id={id} autoFocus value={code} disabled={busy || disabled} maxLength={30} autoCapitalize="characters" autoComplete="off" spellCheck={false} enterKeyHint="done"
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className="field min-w-0 uppercase aria-invalid:border-danger"
          onChange={(e) => { setCode(e.target.value); setError(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }}
        />
        <button type="button" disabled={busy || disabled} onClick={apply} className="btn btn-quiet shrink-0">{busy ? "Checking…" : "Apply"}</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
