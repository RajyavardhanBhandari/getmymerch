"use client";

import { Check, Copy, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getProduct } from "@/lib/catalog";
import type { OrderView } from "@/lib/checkout";
import { readArtwork, removeBackground } from "@/lib/images";
import { useHash } from "@/lib/nav";
import { confirmPayment, downloadFile, orderLink, readOrderLink, rememberOrder, savedOrders, type OrderKey } from "@/lib/order/client";
import { formatPrice } from "@/lib/pricing";
import { getState, update, useStore } from "@/lib/store";
import { ProductPreview } from "../ProductPreview";
import { Message } from "./CheckoutView";
import { Items, Totals } from "./Summary";
import { clearPaid, usePayment, wordsFor } from "./usePayment";

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Puts back pictures this browser no longer has, such as when the link is opened on another phone. */
async function restorePictures(key: OrderKey, order: OrderView) {
  const layers = order.items.flatMap((i) => [...i.design.front, ...i.design.back]);
  for (const file of order.files) {
    if (!file.uploaded || getState().artworks[file.id]) continue;
    const art = await readArtwork(await downloadFile(key, file));
    const cleared = layers.some((l) => l.type === "image" && l.artworkId === file.id && l.removeBg);
    const ready = { ...art, id: file.id, name: file.name, ...(cleared && { srcNoBg: await removeBackground(art.src) }) };
    update((s) => ({ artworks: { ...s.artworks, [file.id]: ready } }));
  }
}

export function OrderPage() {
  const hash = useHash();
  const ready = useStore((s) => s.ready);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [key, setKey] = useState<OrderKey | null>(null);
  const [others, setOthers] = useState<OrderKey[]>([]);
  const [lost, setLost] = useState("");
  const [picturesGone, setPicturesGone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const saved = savedOrders();
    const open = readOrderLink(hash) ?? (hash ? null : (saved[0] ?? null));
    // Asking to confirm also finds a payment that finished after the page was closed.
    const look = async (tries: number): Promise<void> => {
      if (!open) throw new Error("none");
      const found = await confirmPayment(open);
      if (!live) return;
      clearPaid(found);
      setKey(open); setOrder(found); setLost(""); rememberOrder(open);
      setOthers(saved.filter((k) => k.number !== open.number));
      if (tries === 0) void restorePictures(open, found).catch(() => live && setPicturesGone(true));
      if (found.status !== "paid" && tries < 6) timer = setTimeout(() => void look(tries + 1).catch(() => undefined), 4000 * 1.5 ** tries);
    };
    look(0).catch((e: unknown) => {
      if (live) setLost(open ? wordsFor(e) : hash ? "This order link is not complete. Open the whole link you saved." : "Orders you place in this browser appear here.");
    });
    return () => { live = false; clearTimeout(timer); };
  }, [hash, ready]);

  if (lost) return <Message title="No order to show" text={lost} link={["/shop/", "Shop products"]} />;
  if (!order || !key) return <Message title="Your order" text="Loading…" busy />;
  return <OrderDetails key={order.number} {...{ order, orderKey: key, others, picturesGone, onChange: setOrder }} />;
}

function OrderDetails({ order, orderKey, others, picturesGone, onChange }: {
  order: OrderView; orderKey: OrderKey; others: OrderKey[]; picturesGone: boolean; onChange: (o: OrderView) => void;
}) {
  const paid = order.status === "paid";
  const { pay, step, sheet } = usePayment();
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState<"yes" | "no" | "">("");
  const { contact } = order;

  const again = async () => {
    setProblem("");
    try {
      const after = await pay(orderKey, order);
      onChange(after);
      if (after.status !== "paid" && !after.paymentProblem) setProblem("Payment was not finished. You can try again.");
    } catch (e) { setProblem(wordsFor(e)); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(new URL(orderLink(orderKey), location.href).href); setCopied("yes"); } catch { setCopied("no"); }
  };

  return (
    <div className="pb-20">
      {paid ? <Celebration order={order} /> : (
        <section className="bg-soft">
          <div className="wrap py-10 md:py-14">
            <h1>Payment not finished</h1>
            <p className="mt-4 max-w-[52ch] text-lg">{order.paymentProblem ?? "We have your order, but no payment has reached us yet."} Order {order.number} is saved.</p>
            {problem && <p role="alert" className="mt-4 rounded-control border-l-4 border-danger bg-white p-4">{problem}</p>}
            <button type="button" disabled={!!step} onClick={again} className="btn btn-primary mt-6 min-h-14 w-full text-lg disabled:!bg-blue/80 disabled:!text-white sm:w-auto sm:px-8">
              {step ? <><LoaderCircle size={20} className="animate-spin" aria-hidden />{step}</> : `Pay ${formatPrice(order.total)}`}
            </button>
          </div>
        </section>
      )}
      {sheet}
      <div className="wrap mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <section>
          <h2 className="mb-5 !text-2xl">What you ordered</h2>
          <div className="rounded-panel bg-soft p-4 md:p-6"><Items items={order.items} /></div>
          {picturesGone && <p className="mt-3 text-sm text-quiet">Your uploaded pictures are saved with the order, but could not be shown here.</p>}
        </section>
        <div className="space-y-9">
          <section>
            <h2 className="mb-4 !text-2xl">{paid ? "Paid" : "To pay"}</h2>
            <Totals {...order} />
            {order.paidAt && <p className="mt-3 text-sm text-quiet">{date.format(new Date(order.paidAt))}</p>}
          </section>
          <section>
            <h2 className="mb-3 !text-2xl">Delivering to</h2>
            <address className="not-italic">
              {contact.name}<br />{contact.address}{contact.area && <>, {contact.area}</>}<br />{contact.city} {contact.pin}<br />{contact.state}<br />
              <span className="text-quiet">{contact.phone}, {contact.email}</span>
            </address>
          </section>
          <section>
            <h2 className="mb-2 !text-2xl">Keep this link</h2>
            <p className="text-quiet">It opens this order on any phone or computer. Anyone who has it can see your address.</p>
            <button type="button" onClick={copy} className="btn btn-quiet mt-4 w-full sm:w-auto">
              {copied === "yes" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{copied === "yes" ? "Link copied" : "Copy order link"}
            </button>
            {copied === "no" && <p role="alert" className="mt-2 text-sm">Copying is blocked here. Copy the address from the top of the browser.</p>}
          </section>
          {others.length > 0 && (
            <nav aria-labelledby="other-orders">
              <h2 id="other-orders" className="mb-1 !text-2xl">Other orders</h2>
              <ul>{others.map((k) => <li key={k.number}><a href={`#${k.number}.${k.token}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{k.number}</a></li>)}</ul>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

/** The customer's own product drops into a stitched ring, which then sews itself shut. */
function Celebration({ order }: { order: OrderView }) {
  const item = order.items[0]!;
  const product = getProduct(item.slug);
  const side = item.design.front.length ? "front" : "back";
  return (
    <section className="overflow-hidden bg-blue text-white">
      <div className="wrap grid items-center gap-2 py-8 md:grid-cols-2 md:gap-10 md:py-12">
        <div className="relative mx-auto aspect-square w-full max-w-[19rem] md:order-2 md:max-w-md">
          <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden>
            <defs><mask id="sewn-ring"><circle cx="100" cy="100" r="92" fill="none" stroke="#fff" strokeWidth="8" pathLength="1" className="ring-sew" /></mask></defs>
            <circle cx="100" cy="100" r="84" fill="#fff" />
            <circle cx="100" cy="100" r="92" fill="none" stroke="var(--color-orange)" strokeWidth="3" strokeDasharray="9 5.4" strokeLinecap="round" mask="url(#sewn-ring)" />
          </svg>
          {product && <ProductPreview method={item.options.method} product={product} colour={item.colour} side={side} layers={item.design[side]} className="drop-in absolute inset-[13%] size-[74%]" label={`${item.product} with your design`} />}
          <span aria-hidden className="tick-in absolute right-[7%] bottom-[9%] grid size-16 place-items-center rounded-full bg-lime text-ink md:size-20">
            <svg viewBox="0 0 24 24" className="size-9 md:size-11"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="tick-draw" /></svg>
          </span>
        </div>
        <div>
          <h1>Your order is in</h1>
          <p className="mt-4 text-lg">Thank you, {order.contact.name}. Your payment of {formatPrice(order.total)} went through{order.test ? " as a test. No money moved and nothing will be delivered" : ""}.</p>
          <p className="mt-6">Order number<br /><span className="font-display text-3xl font-semibold tracking-wide">{order.number}</span></p>
          <Link href="/shop/" className="btn mt-7 bg-white text-ink">Design something else</Link>
        </div>
      </div>
    </section>
  );
}
