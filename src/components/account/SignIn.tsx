"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { sendCode, signIn, useAccount } from "@/lib/account/client";
import type { Customer } from "@/lib/checkout";
import { DEMO } from "@/lib/order/client";
import { Sheet } from "../app/Sheet";
import { wordsFor } from "../checkout/usePayment";

/** Email, then the code sent there. There is no password, and a new address simply makes an account. */
export function SignIn({ onDone }: { onDone?: (customer: Customer) => void }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const attempt = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try { await work(); } catch (e) { setProblem(wordsFor(e)); }
    setBusy(false);
  };
  const ask = () => attempt(async () => { await sendCode(email); setSent(true); setCode(""); setWait(60); });
  const check = (value: string) => attempt(async () => { const customer = await signIn(email, value); onDone?.(customer); });
  const submit = (e: FormEvent) => { e.preventDefault(); void (sent ? check(code) : ask()); };
  const field = { "aria-invalid": !!problem, "aria-describedby": problem ? `${id}-problem` : undefined, className: "field min-h-13 aria-invalid:border-danger" };

  return (
    // Checkout has its own form around the button that opens this, and must not hear this one.
    <form noValidate onSubmit={(e) => { e.stopPropagation(); submit(e); }}>
      {sent ? (
        <>
          <p className="mb-5">{DEMO ? <>No email is sent in this preview. The code is <strong className="font-semibold">123456</strong>.</> : <>We sent a code to <strong className="font-semibold break-all">{email.trim()}</strong>. It can take a minute, and may be in your spam folder.</>}</p>
          <label htmlFor={`${id}-code`} className="mb-1.5 block font-medium">Code from the email</label>
          <input
            {...field} key="code" id={`${id}-code`} autoFocus inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" maxLength={12} value={code}
            className={`${field.className} font-display text-2xl tracking-[0.3em] tabular-nums`}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, 10);
              setCode(next);
              setProblem("");
              if (next.length === 6 && code.length < 6) void check(next);
            }}
          />
        </>
      ) : (
        <>
          <label htmlFor={`${id}-email`} className="mb-1.5 block font-medium">Email</label>
          <input {...field} key="email" id={`${id}-email`} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" enterKeyHint="send" value={email} onChange={(e) => { setEmail(e.target.value); setProblem(""); }} />
        </>
      )}
      {problem && <p id={`${id}-problem`} role="alert" className="mt-1.5 text-sm font-medium text-danger">{problem}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary mt-4 min-h-13 w-full">{sent ? (busy ? "Checking…" : "Sign in") : busy ? "Sending…" : "Email me a code"}</button>
      {sent ? (
        <div className="mt-2 flex flex-wrap justify-between gap-x-5">
          <button type="button" disabled={busy || wait > 0} onClick={ask} className="min-h-11 font-semibold underline underline-offset-4 disabled:font-normal disabled:text-quiet disabled:no-underline">{wait ? `Send again in ${wait} s` : "Send a new code"}</button>
          <button type="button" disabled={busy} onClick={() => { setSent(false); setProblem(""); }} className="min-h-11 font-semibold underline underline-offset-4">Use another email</button>
        </div>
      ) : <p className="mt-3 text-sm text-quiet">No password needed. If you are new, this makes your account.</p>}
    </form>
  );
}

/** One quiet line at checkout. Nobody has to sign in to order. */
export function SignInNote({ onSignedIn }: { onSignedIn: (customer: Customer) => void }) {
  const { status, customer } = useAccount();
  const [open, setOpen] = useState(false);
  if (status === "in") return <p className="-mt-2 text-quiet">This order will be in your account, {customer!.email}.</p>;
  if (status !== "out") return null;
  return (
    <>
      <p className="-mt-2 text-quiet">Ordered before? <button type="button" onClick={() => setOpen(true)} className="min-h-11 font-semibold text-ink underline underline-offset-4">Sign in to fill this in</button></p>
      {open && createPortal(<Sheet title="Sign in" onClose={() => setOpen(false)}><div className="pt-2"><SignIn onDone={(c) => { setOpen(false); onSignedIn(c); }} /></div></Sheet>, document.body)}
    </>
  );
}
