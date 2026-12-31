"use client";

import { useEffect, useRef, useState } from "react";
import type { OrderView, PaymentStart } from "@/lib/checkout";
import { formatPrice } from "@/lib/pricing";
import { DEMO, OrderError, confirmPayment, startPayment, takePaidLines, uploadFile, type OrderKey } from "@/lib/order/client";
import { payWithRazorpay } from "@/lib/order/razorpay-window";
import { getState, saveNow, update } from "@/lib/store";

type Answer = { paymentId: string; signature: string } | null;
type Sheet = { start: PaymentStart; done: (answer: Answer) => void };

/** Empties the cart of what was just paid for. Anything added since stays. */
export function clearPaid(order: OrderView) {
  if (order.status !== "paid") return;
  const lines = takePaidLines(order.number);
  if (lines.length) update((s) => ({ cart: s.cart.filter((l) => !lines.includes(l.id)) }));
}

/** Sends the pictures, opens the payment window and confirms the result. Used by checkout and by "try again" on an order. */
export function usePayment() {
  const [step, setStep] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const pay = async (key: OrderKey, order: OrderView): Promise<OrderView> => {
    try {
      if (order.status === "paid") { clearPaid(order); return order; }
      const waiting = order.files.filter((f) => !f.uploaded);
      for (const [i, file] of waiting.entries()) {
        setStep(waiting.length > 1 ? `Sending picture ${i + 1} of ${waiting.length}` : "Sending your picture");
        await uploadFile(key, file.id, getState().artworks[file.id]);
      }
      setStep("Opening payment");
      const start = await startPayment(key);
      setStep("Waiting for payment");
      const answer = DEMO ? await new Promise<Answer>((done) => setSheet({ start, done })) : await payWithRazorpay(start, order);
      setSheet(null);
      setStep("Checking your payment");
      // A closed window can still hide a payment that went through, so this always asks.
      const after = await confirmPayment(key, answer ?? {});
      clearPaid(after);
      await saveNow();
      return after;
    } finally {
      setSheet(null);
      setStep("");
    }
  };
  return { pay, step, setStep, sheet: sheet && <TestPayment {...sheet} /> };
}

/** Stands in for Razorpay's window in previews. */
function TestPayment({ start, done }: Sheet) {
  const box = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { box.current?.showModal(); }, []);
  const choose = async (works: boolean) => {
    if (process.env.NEXT_PUBLIC_DEMO_CHECKOUT !== "1") return;
    setBusy(true);
    const { demoPay } = await import("@/lib/order/demo");
    done(await demoPay(start.providerOrderId, start.amount, works));
  };
  return (
    <dialog ref={box} className="sheet" aria-labelledby="test-pay" onCancel={(e) => { e.preventDefault(); if (!busy) done(null); }}>
      <p className="stitch mb-5 w-16" aria-hidden />
      <h2 id="test-pay" className="text-2xl md:text-3xl">Test payment</h2>
      <p className="mt-2 text-quiet">No money moves. In the finished store, Razorpay opens here with UPI, cards and net banking.</p>
      <p className="mt-6 font-display text-5xl font-semibold tabular-nums">{formatPrice(start.amount)}</p>
      <div className="mt-6 grid gap-3">
        <button type="button" disabled={busy} className="btn btn-primary min-h-14" onClick={() => choose(true)}>Pay with test money</button>
        <button type="button" disabled={busy} className="btn btn-quiet" onClick={() => choose(false)}>Try a declined payment</button>
        <button type="button" disabled={busy} className="min-h-12 font-semibold" onClick={() => done(null)}>Close without paying</button>
      </div>
    </dialog>
  );
}

export const wordsFor = (e: unknown) => (e instanceof OrderError ? e.message : "Something went wrong. Try again in a minute.");
