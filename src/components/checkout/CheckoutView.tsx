"use client";

import { ChevronDown, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { priceCart } from "@/lib/cart";
import { EMPTY_CONTACT, STATES, checkContact, deliveryFor, totalOf, type CheckoutState, type Contact, type Discount } from "@/lib/checkout";
import { getAccount } from "@/lib/account/client";
import { OrderError, checkoutState, createOrder, filesFor, keepAddress, linkPending, orderLink, quoteDiscount, readAddress, rememberOrder, requestIdFor } from "@/lib/order/client";
import { DELIVERY } from "@/lib/price-list";
import { formatPrice } from "@/lib/pricing";
import { getState, useStore } from "@/lib/store";
import { describeOptions } from "../OptionCards";
import { SignInNote } from "../account/SignIn";
import { DiscountField } from "./DiscountField";
import { Items, Totals } from "./Summary";
import { usePayment, wordsFor } from "./usePayment";

const CODE = "getmymerch-code";
type Errors = Partial<Record<keyof Contact, string>>;

export function CheckoutView() {
  const router = useRouter();
  const ready = useStore((s) => s.ready);
  const cart = useStore((s) => s.cart);
  const [state, setState] = useState<CheckoutState | null>(null);
  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [discount, setDiscount] = useState<(Discount & { subtotal: number }) | null>(null);
  const [leaving, setLeaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const { pay, step, setStep, sheet } = usePayment();
  const busy = !!step || leaving;

  useEffect(() => {
    void checkoutState().then(async (s) => {
      const typed = readAddress();
      const customer = s.open && !typed ? await getAccount() : null;
      setContact({ ...EMPTY_CONTACT, ...(typed ?? customer?.contact ?? (customer && { email: customer.email })) });
      setState(s);
    });
  }, []);

  const { lines, groups, total: subtotal, pieces } = priceCart(cart);
  const delivery = deliveryFor(subtotal);
  const total = totalOf(subtotal, discount?.off);
  const blocked = groups.some((g) => g.overLimit || g.qty < g.min) || lines.some((l) => !l.qty);

  const pickDiscount = (d: Discount | null) => {
    setDiscount(d && { ...d, subtotal });
    try { if (d) sessionStorage.setItem(CODE, d.code); else sessionStorage.removeItem(CODE); } catch { /* it stays on screen */ }
  };
  // A code added earlier in this visit comes back, and follows the cart if another tab changes it.
  useEffect(() => {
    if (!state?.open || !subtotal || discount?.subtotal === subtotal) return;
    let code = discount?.code;
    try { code ??= sessionStorage.getItem(CODE) ?? undefined; } catch { /* no code */ }
    if (!code) return;
    let live = true;
    quoteDiscount(code, subtotal).then((d) => live && setDiscount({ ...d, subtotal }), () => {
      if (!live) return;
      setDiscount(null);
      try { sessionStorage.removeItem(CODE); } catch { /* nothing to clear */ }
    });
    return () => { live = false; };
  }, [state, subtotal, discount]);

  const set = (key: keyof Contact, value: string) => {
    const next = { ...contact, [key]: value };
    setContact(next);
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
    keepAddress(next);
  };
  const showErrors = (found: Errors) => {
    setErrors(found);
    const first = (Object.keys(EMPTY_CONTACT) as (keyof Contact)[]).find((k) => found[k]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setProblem("");
    const checked = checkContact(contact);
    if (!checked.ok) return showErrors(checked.errors);
    setStep("Saving your order");
    try {
      const now = getState();
      const contents = {
        contact: checked.contact, total, ...(discount && { discountCode: discount.code }), files: await filesFor(now.cart, now.artworks),
        lines: now.cart.map(({ slug, colour, options, design, sizes, names }) => ({ slug, colour, options, design, sizes, ...(names && { names }) })),
      };
      const requestId = await requestIdFor(contents, now.cart.map((l) => l.id));
      const { order, token } = await createOrder({ requestId, ...contents });
      const key = { number: order.number, token };
      linkPending(order.number);
      rememberOrder(key);
      const after = await pay(key, order);
      if (after.status === "paid") {
        setLeaving(true);
        try { sessionStorage.removeItem(CODE); } catch { /* nothing to clear */ }
        router.push(orderLink(key));
      } else setProblem(after.paymentProblem ? `${after.paymentProblem} Your cart is safe, so you can try again.` : "Payment was not finished. Your cart is safe, so you can try again.");
    } catch (e) {
      setStep("");
      if (e instanceof OrderError && e.fields) showErrors(e.fields);
      if (e instanceof OrderError && e.code === "bad_discount") pickDiscount(null);
      setProblem(wordsFor(e));
    }
  };

  if (!ready || !state || leaving) return <Message title="Checkout" text={leaving ? "Opening your order…" : "Loading…"} busy />;
  if (!lines.length) return <Message title="Your cart is empty" text="Design something first, then come back to pay." link={["/shop/", "Shop products"]} />;
  if (!state.open) return <Message title="Payment is not open yet" text="Your designs and cart are saved in this browser. You can order here once online payment opens." link={["/cart/", "Back to your cart"]} />;
  if (blocked) return <Message title="Your cart needs a change" text="One item has a quantity that cannot be ordered online. Your cart shows which one." link={["/cart/", "Back to your cart"]} />;

  const items = lines.map((l) => ({ ...l, product: l.product.name, optionNames: describeOptions(l.product, l.options) }));
  const field = (key: keyof Contact, label: string, input: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field {...{ label, error: errors[key], name: key }}>
      {(props) => <input {...props} {...input} className="field min-h-13 aria-invalid:border-danger" value={contact[key]} onChange={(e) => set(key, e.target.value)} />}
    </Field>
  );
  const sums = (
    <>
      <Totals {...{ subtotal, delivery, total, discount: discount?.off, discountCode: discount?.code }} />
      <DiscountField {...{ subtotal, value: discount, disabled: busy, onChange: pickDiscount }} />
      <FreeFrom subtotal={subtotal} />
    </>
  );
  const action = (
    <button type="submit" form="checkout" disabled={busy} className="btn btn-primary min-h-14 w-full px-4 text-lg disabled:!bg-blue/80 disabled:!text-white">
      {busy ? <><LoaderCircle size={20} className="animate-spin" aria-hidden />{step}</> : `Pay ${formatPrice(total)}`}
    </button>
  );

  return (
    <div className="wrap pt-6 pb-52 md:pt-12 lg:grid lg:grid-cols-[1.4fr_1fr] lg:gap-16 lg:pb-20">
      <form ref={form} id="checkout" noValidate onSubmit={submit}>
        <h1 className="!text-4xl md:!text-5xl">Checkout</h1>
        {state.test && <p className="mt-4 rounded-control bg-lime px-4 py-2.5 font-medium">Test mode. No money moves and nothing is delivered.</p>}

        <details className="group mt-6 rounded-panel bg-soft lg:hidden">
          <summary className="flex min-h-14 list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden">
            {pieces} {pieces === 1 ? "piece" : "pieces"} in your order
            <ChevronDown size={20} aria-hidden className="ml-auto transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line p-4"><Items items={items} /></div>
        </details>

        <fieldset disabled={busy} className="mt-9 grid gap-5">
          <legend className="mb-5 font-display text-2xl font-semibold">Contact</legend>
          <SignInNote onSignedIn={(c) => { if (!contact.address) { const next = { ...(c.contact ?? { ...contact, email: c.email }) }; setContact(next); keepAddress(next); setErrors({}); } }} />
          {field("name", "Full name", { autoComplete: "name", autoCapitalize: "words", enterKeyHint: "next" })}
          <div className="grid gap-5 sm:grid-cols-2">
            {field("phone", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", enterKeyHint: "next" })}
            {field("email", "Email", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", enterKeyHint: "next" })}
          </div>
        </fieldset>

        <fieldset disabled={busy} className="mt-10 grid gap-5">
          <legend className="mb-5 font-display text-2xl font-semibold">Delivery address</legend>
          {field("address", "House or flat number, street", { autoComplete: "address-line1", enterKeyHint: "next" })}
          {field("area", "Area or landmark (optional)", { autoComplete: "address-line2", enterKeyHint: "next" })}
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {field("pin", "PIN code", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 7, enterKeyHint: "next" })}
            {field("city", "City or town", { autoComplete: "address-level2", enterKeyHint: "done" })}
          </div>
          <Field label="State" name="state" error={errors.state}>
            {(props) => (
              <select {...props} autoComplete="address-level1" className="field min-h-13 aria-invalid:border-danger" value={contact.state} onChange={(e) => set("state", e.target.value)}>
                <option value="">Choose a state</option>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
          </Field>
        </fieldset>
        <div className="mt-10 lg:hidden">{sums}</div>
      </form>

      <aside className="hidden self-start rounded-panel bg-soft p-7 lg:sticky lg:top-24 lg:block">
        <h2 className="mb-5 md:text-2xl">Your order</h2>
        <div className="-mr-3 max-h-[42vh] overflow-y-auto pr-3"><Items items={items} /></div>
        <div className="mt-6 border-t border-line pt-5">{sums}</div>
        {problem && <p role="alert" className="mt-5 rounded-control border-l-4 border-danger bg-white p-4">{problem}</p>}
        <div className="mt-6">{action}</div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        {problem && <p role="alert" className="mb-3 border-l-4 border-danger pl-3 text-[0.9375rem]">{problem}</p>}
        {action}
      </div>
      <p role="status" className="sr-only">{step}</p>
      {sheet}
    </div>
  );
}

const FreeFrom = ({ subtotal }: { subtotal: number }) =>
  subtotal < DELIVERY.freeFrom * 100 ? <p className="mt-3 text-sm text-quiet">Delivery is free from {formatPrice(DELIVERY.freeFrom * 100)}. Add {formatPrice(DELIVERY.freeFrom * 100 - subtotal)} more to reach it.</p> : null;

type FieldProps = { id: string; name: string; "aria-invalid": boolean; "aria-describedby"?: string };
function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: (props: FieldProps) => React.ReactNode }) {
  const id = `checkout-${name}`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {children({ id, name, "aria-invalid": !!error, ...(error && { "aria-describedby": `${id}-error` }) })}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Message({ title, text, link, busy }: { title: string; text: string; link?: [string, string]; busy?: boolean }) {
  return (
    <div className="wrap min-h-[60vh] py-14" aria-busy={busy}>
      <h1>{title}</h1>
      <p className="mt-4 max-w-[52ch] text-lg text-quiet">{text}</p>
      {link && <Link href={link[0]} className="btn btn-primary mt-7">{link[1]}</Link>}
    </div>
  );
}
