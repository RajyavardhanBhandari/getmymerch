"use client";

import { LoaderCircle, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrderView } from "@/lib/checkout";
import { linesAgain, orderAgain } from "@/lib/order/again";
import type { OrderKey } from "@/lib/order/client";
import { formatPrice } from "@/lib/pricing";
import { saveNow } from "@/lib/store";
import { wordsFor } from "../checkout/usePayment";

/** One tap from an old order to a checkout that is already filled in. Prices are today's. */
export function ReorderButton({ order, orderKey }: { order: OrderView; orderKey: OrderKey }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { lines, gone, total } = linesAgain(order.number, order.items);
  const before = order.total + (order.discount ?? 0);

  if (!lines.length) return <p className="text-quiet">Nothing in this order is sold any more.</p>;
  const go = async () => {
    setBusy(true);
    setProblem("");
    try {
      const next = await orderAgain(orderKey, order);
      await saveNow();
      router.push(next);
    } catch (e) { setProblem(wordsFor(e)); setBusy(false); }
  };
  return (
    <div>
      <button type="button" disabled={busy} onClick={go} className="btn btn-primary w-full disabled:!bg-blue/80 disabled:!text-white sm:w-auto">
        {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <RotateCcw size={18} aria-hidden />}
        {busy ? "Getting it ready" : `Order again for ${formatPrice(total)}`}
      </button>
      {gone.length > 0 && <p className="mt-2 text-sm">No longer sold like this, so left out: {gone.join(", ")}.</p>}
      {!gone.length && total !== before && <p className="mt-2 text-sm text-quiet">Prices have changed since this order.</p>}
      {problem && <p role="alert" className="mt-2 text-sm font-medium text-danger">{problem}</p>}
    </div>
  );
}
