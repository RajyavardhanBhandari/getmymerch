"use client";

import { Download, Share2 } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/lib/catalog";
import type { Design } from "@/lib/design";
import { canShareFiles, drawMockup } from "@/lib/mockup";
import { getState } from "@/lib/store";

/** Saves a picture of the design, or opens the phone's share sheet, so someone else can approve it. */
export function Mockup({ product, design, colour }: { product: Product; design: Design; colour: string }) {
  const [state, setState] = useState<"" | "busy" | "saved" | "failed">("");
  const share = canShareFiles();
  const name = `${product.slug}-mockup.png`;

  const make = async (act: (blob: Blob) => Promise<void> | void) => {
    setState("busy");
    try {
      await act(await drawMockup(product, design, colour, getState().artworks));
      setState("saved");
    } catch (e) {
      // Closing the share sheet is not a failure.
      setState(e instanceof DOMException && e.name === "AbortError" ? "" : "failed");
    }
  };
  const save = (blob: Blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  return (
    <div>
      <div className="flex gap-3">
        <button type="button" className="btn btn-quiet flex-1" disabled={state === "busy"} onClick={() => void make(save)}>
          <Download size={19} aria-hidden /> {state === "busy" ? "Drawing…" : "Save picture"}
        </button>
        {share && (
          <button type="button" className="btn btn-quiet flex-1" disabled={state === "busy"} onClick={() => void make((blob) => navigator.share({ files: [new File([blob], name, { type: "image/png" })], title: product.name }))}>
            <Share2 size={19} aria-hidden /> Share
          </button>
        )}
      </div>
      <p role="status" className="mt-2 text-sm text-quiet">
        {state === "saved" ? "Done. Send it to anyone who needs to approve the design."
          : state === "failed" ? "The picture could not be made. Try again."
          : "Send a picture for approval before you order."}
      </p>
    </div>
  );
}
