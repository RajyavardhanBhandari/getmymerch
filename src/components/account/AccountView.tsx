"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { deleteDesign, loadPictures, myDesigns, myOrders, openDesign, signOut, useAccount } from "@/lib/account/client";
import { getColour, getProduct } from "@/lib/catalog";
import type { Customer, OrderView, SavedDesign } from "@/lib/checkout";
import { useNear } from "@/lib/near";
import { restorePictures } from "@/lib/order/again";
import { orderLink, savedOrders } from "@/lib/order/client";
import { formatPrice } from "@/lib/pricing";
import { saveNow, useStore } from "@/lib/store";
import { Sheet } from "../app/Sheet";
import { wordsFor } from "../checkout/usePayment";
import { ProductPreview } from "../ProductPreview";
import { ReorderButton } from "./ReorderButton";
import { SignIn } from "./SignIn";

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" });

export function AccountView() {
  const ready = useStore((s) => s.ready);
  const { status, customer } = useAccount();
  if (!ready || status === "loading") return <div className="wrap min-h-[60vh] py-14" aria-busy><h1>Your account</h1><p className="mt-4 text-quiet">Loading…</p></div>;
  if (status === "in") return <Mine key={customer!.email} customer={customer!} />;
  return (
    <div className="wrap grid min-h-[60vh] content-start gap-10 py-10 md:grid-cols-2 md:gap-16 md:py-16">
      <div>
        <h1>Your designs and orders, on every device</h1>
        <p className="mt-4 max-w-[46ch] text-lg text-quiet">Save a design here and open it on another phone. Order the same thing again in one tap.</p>
        {savedOrders().length > 0 && <p className="mt-6">Orders you placed in this browser join your account when you sign in. <Link href="/order/" className="font-semibold underline underline-offset-4">See your latest order</Link></p>}
      </div>
      <div className="w-full max-w-md md:justify-self-end">
        {status === "closed" ? <p className="rounded-panel bg-soft p-6">Accounts are not open yet. Your designs and cart are saved in this browser.</p> : <SignIn />}
      </div>
    </div>
  );
}

function Mine({ customer }: { customer: Customer }) {
  const [designs, setDesigns] = useState<SavedDesign[] | null>(null);
  const [orders, setOrders] = useState<{ order: OrderView; token: string }[] | null>(null);
  const [problem, setProblem] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([myDesigns(), myOrders()]).then(([d, o]) => { if (live) { setDesigns(d); setOrders(o); } }, (e: unknown) => live && setProblem(wordsFor(e)));
    return () => { live = false; };
  }, [round]);

  return (
    <div className="wrap min-h-[60vh] pt-10 pb-20 md:pt-14">
      <h1>Your account</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 text-quiet">
        <span className="break-all">{customer.email}</span>
        <button type="button" onClick={() => signOut().catch((e: unknown) => setProblem(wordsFor(e)))} className="min-h-11 font-semibold text-ink underline underline-offset-4">Sign out</button>
      </div>
      {problem && (
        <p role="alert" className="mt-4 flex flex-wrap items-center gap-x-4 rounded-control border-l-4 border-danger bg-soft px-4 py-2">
          {problem}
          <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { setProblem(""); setRound(round + 1); }}>Try again</button>
        </p>
      )}

      <section className="mt-10" aria-labelledby="designs">
        <h2 id="designs" className="!text-3xl">Saved designs</h2>
        {!designs ? <p className="mt-3 text-quiet">{problem ? "" : "Loading…"}</p> : designs.length ? (
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
            {designs.map((d) => <DesignCard key={d.id} design={d} onGone={() => setDesigns((all) => all!.filter((x) => x.id !== d.id))} />)}
          </ul>
        ) : (
          <p className="mt-3 max-w-[52ch] text-quiet">Nothing saved yet. Press Save in the design studio, and the design will be here on every device. <Link href="/studio/classic-t-shirt/" className="font-semibold text-ink underline underline-offset-4">Start a design</Link></p>
        )}
      </section>

      <section className="mt-14" aria-labelledby="orders">
        <h2 id="orders" className="!text-3xl">Orders</h2>
        {!orders ? <p className="mt-3 text-quiet">{problem ? "" : "Loading…"}</p> : orders.length ? (
          <ul className="mt-5 border-t border-line">{orders.map((o) => <OrderRow key={o.order.number} {...o} />)}</ul>
        ) : <p className="mt-3 text-quiet">Orders you place while signed in appear here.</p>}
      </section>
    </div>
  );
}

function DesignCard({ design, onGone }: { design: SavedDesign; onGone: () => void }) {
  const router = useRouter();
  const [ref, near] = useNear<HTMLLIElement>(true);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");
  const product = getProduct(design.slug);
  const side = design.design.front.length ? "front" : "back";
  useEffect(() => { if (near) void loadPictures(design).catch(() => undefined); }, [near, design]);

  const open = async () => {
    setBusy(true);
    setProblem("");
    try { await openDesign(design); await saveNow(); router.push(`/studio/${design.slug}/`); } catch (e) { setProblem(wordsFor(e)); setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await deleteDesign(design.id); onGone(); } catch (e) { setAsking(false); setProblem(wordsFor(e)); setBusy(false); }
  };
  return (
    <li ref={ref} className="min-w-0">
      <button type="button" disabled={busy || !product} onClick={open} className="block w-full text-left">
        <span className="relative block rounded-panel bg-soft p-2">
          {product && near ? <ProductPreview small method={design.options.method} product={product} colour={getColour(product, design.colour).id} side={side} layers={design.design[side]} className="aspect-square w-full" label={`${design.name}, ${product.name}`} /> : <span className="block aspect-square" />}
          {product && near && side === "front" && design.design.back.length > 0 && <ProductPreview small method={design.options.method} product={product} colour={getColour(product, design.colour).id} side="back" layers={design.design.back} className="absolute right-1.5 bottom-1.5 size-2/5 rounded-control border border-line bg-white p-0.5" label="Its back" />}
        </span>
        <span className="mt-2 block truncate font-semibold">{design.name}</span>
      </button>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-sm text-quiet">{busy ? "Opening…" : (product?.name ?? "No longer sold")}</span>
        <button type="button" disabled={busy} aria-label={`Delete ${design.name}`} onClick={() => setAsking(true)} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-control hover:bg-soft"><Trash2 size={18} aria-hidden /></button>
      </div>
      {problem && <p role="alert" className="text-sm font-medium text-danger">{problem}</p>}
      {asking && (
        <Sheet title={`Delete ${design.name}?`} onClose={() => setAsking(false)}>
          <p>It goes from your account on every device. Your orders and cart keep their own copy.</p>
          <button type="button" disabled={busy} onClick={remove} className="btn mt-5 w-full bg-danger text-white">{busy ? "Deleting…" : "Delete design"}</button>
          <button type="button" disabled={busy} onClick={() => setAsking(false)} className="btn btn-quiet mt-3 w-full">Keep it</button>
        </Sheet>
      )}
    </li>
  );
}

function OrderRow({ order, token }: { order: OrderView; token: string }) {
  const [ref, near] = useNear<HTMLLIElement>(true);
  const key = { number: order.number, token };
  useEffect(() => { if (near) void restorePictures({ number: order.number, token }, order).catch(() => undefined); }, [near, order, token]);
  const pieces = order.items.reduce((sum, i) => sum + i.qty, 0);
  return (
    <li ref={ref} className="grid gap-5 border-b border-line py-6 md:grid-cols-[1fr_auto] md:items-center">
      <div className="flex min-w-0 gap-4">
        <div className="flex shrink-0 gap-2">
          {order.items.flatMap((item) => (["front", "back"] as const).filter((side) => item.design[side].length).map((side) => ({ item, side }))).slice(0, 2).map(({ item, side }, i) => {
            const product = getProduct(item.slug);
            return <span key={i} className="block size-16 rounded-control bg-soft p-1 sm:size-20">{product && near && <ProductPreview small method={item.options.method} product={product} colour={item.colour} side={side} layers={item.design[side]} className="size-full" label={`${item.product}, ${side}`} />}</span>;
          })}
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{order.items[0]!.product}{order.items.length > 1 && ` and ${order.items.length - 1} more`}</p>
          <p className="text-quiet">{pieces} {pieces === 1 ? "piece" : "pieces"}, {formatPrice(order.total)}</p>
          <p className="text-sm text-quiet">{day.format(new Date(order.createdAt))}{order.status !== "paid" && ", not paid"}{order.test && ", test order"}</p>
          <Link href={orderLink(key)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{order.status === "paid" ? `Order ${order.number}` : "Finish paying"}</Link>
        </div>
      </div>
      {order.status === "paid" && <ReorderButton order={order} orderKey={key} />}
    </li>
  );
}
