"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { linkedTo, saveDesign, useAccount } from "@/lib/account/client";
import type { Product } from "@/lib/catalog";
import type { Design } from "@/lib/design";
import type { Options } from "@/lib/pricing";
import { Sheet } from "../app/Sheet";
import { wordsFor } from "../checkout/usePayment";
import { SignIn } from "./SignIn";

type Props = { product: Product; colour: string; options: Options; design: Design };

/** The studio's Save button. The design already stays in this browser; this puts it in the account. */
export function SaveDesign(props: Props) {
  const [open, setOpen] = useState(false);
  const empty = !props.design.front.length && !props.design.back.length;
  return (
    <>
      <button type="button" aria-haspopup="dialog" disabled={empty} onClick={() => setOpen(true)} className="flex min-h-11 items-center gap-1.5 rounded-control px-2.5 font-medium hover:bg-black/8 disabled:text-ink/30 disabled:hover:bg-transparent">
        <Bookmark size={19} aria-hidden /> Save
      </button>
      {open && <Sheet title="Save this design" onClose={() => setOpen(false)}><div className="pt-2"><Panel {...props} /></div></Sheet>}
    </>
  );
}

const firstWords = (d: Design) => [...d.front, ...d.back].flatMap((l) => (l.type === "text" ? [l.text.replace(/\s+/g, " ").trim()] : []))[0];

function Panel({ product, colour, options, design }: Props) {
  const { status } = useAccount();
  const [linked, setLinked] = useState(() => linkedTo(product.slug));
  const [name, setName] = useState(() => (linked?.name ?? firstWords(design) ?? product.name).slice(0, 60));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");

  const save = async (id?: string) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try { setSaved((await saveDesign({ slug: product.slug, colour, options, design }, name, id)).name); } catch (e) {
      setProblem(wordsFor(e));
      // A design that was saved before its pictures failed is finished by the next try, not made twice.
      setLinked(linkedTo(product.slug));
    }
    setBusy(false);
  };

  if (status === "loading") return <p className="text-quiet">Loading…</p>;
  if (status === "closed") return <p>Accounts are not open yet. Your design stays in this browser until they are.</p>;
  if (status === "out") return <><p className="mb-5">Sign in to open this design on any phone or computer. It stays in this browser either way.</p><SignIn /></>;
  if (saved)
    return (
      <div role="status">
        <p><strong className="font-semibold">{saved}</strong> is in your account. Changes you make now are kept there when you save again.</p>
        <Link href="/account/" className="btn btn-primary mt-5 w-full">See your designs</Link>
      </div>
    );
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(linked?.id); }}>
      <label htmlFor="design-name" className="mb-1.5 block font-medium">Name</label>
      <input id="design-name" className="field min-h-13" maxLength={60} value={name} disabled={busy} enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
      {problem && <p role="alert" className="mt-3 rounded-control border-l-4 border-danger bg-soft p-3">{problem}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary mt-4 min-h-13 w-full">{busy ? "Saving…" : linked ? `Save changes to ${linked.name}` : "Save design"}</button>
      {linked && !busy && <button type="button" className="btn btn-quiet mt-3 w-full" onClick={() => void save()}>Save as a new design</button>}
    </form>
  );
}
