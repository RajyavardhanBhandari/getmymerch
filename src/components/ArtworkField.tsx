"use client";

import { ImageUp, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { Art, Artwork } from "@/lib/design";
import { ACCEPTED, readArtwork } from "@/lib/images";
import { addArtwork, update, useStore } from "@/lib/store";
import { textAspect } from "@/lib/text";
import { UploadError } from "@/lib/upload-error";

export function useUpload(onAdded: (artwork: Artwork) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async (file?: File | null) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const artwork = await readArtwork(file);
      await addArtwork(artwork, file);
      onAdded(artwork);
    } catch (e) {
      setError(e instanceof UploadError ? e.message : "That file could not be added. Try another one.");
    } finally {
      setBusy(false);
    }
  };
  return { add, busy, error, setError };
}

export const artFromUpload = (artwork: Artwork): Art => ({
  type: "image",
  artworkId: artwork.id,
  removeBg: !!artwork.srcNoBg,
  aspect: artwork.w / artwork.h,
});

export function UploadButton({ upload, className = "btn btn-quiet", children }: {
  upload: ReturnType<typeof useUpload>;
  className?: string;
  children: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={className} disabled={upload.busy} onClick={() => input.current?.click()}>
        <ImageUp size={20} aria-hidden />
        {upload.busy ? "Adding…" : children}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        aria-label="Artwork file"
        onChange={(e) => {
          void upload.add(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}

/** Sets the artwork that follows the visitor around the shop. */
export function ArtworkField({ upload }: { upload: ReturnType<typeof useUpload> }) {
  const id = useId();
  const art = useStore((s) => s.art);
  const artworks = useStore((s) => s.artworks);
  const ready = useStore((s) => s.ready);
  const latest = useRef("");

  const type = async (text: string) => {
    latest.current = text;
    if (!text.trim()) return update(() => ({ art: null }));
    const aspect = await textAspect(text, "space");
    // Typing is faster than measuring; only the newest text counts.
    if (latest.current === text) update(() => ({ art: { type: "text", text, font: "space", color: "auto", aspect } }));
  };

  return (
    <div>
      {art?.type === "image" ? (
        <div className="flex min-h-12 items-center gap-3 rounded-control border border-ink/30 bg-white py-1 pr-1 pl-3.5">
          <span className="min-w-0 flex-1 truncate font-medium">{artworks[art.artworkId]?.name ?? "Your artwork"}</span>
          <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-control px-3 font-semibold hover:bg-soft" onClick={() => update(() => ({ art: null }))}>
            <X size={18} aria-hidden /> Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <label htmlFor={id} className="sr-only">Type a name or a few words</label>
            <TextInput key={String(ready)} id={id} start={art?.type === "text" ? art.text : ""} onText={type} />
          </div>
          <UploadButton upload={upload} className="btn btn-quiet shrink-0 max-sm:px-3.5">Add your logo</UploadButton>
        </div>
      )}
      <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{upload.error}</p>
    </div>
  );
}

function TextInput({ id, start, onText }: { id: string; start: string; onText: (text: string) => void }) {
  const [text, setText] = useState(start);
  return (
    <input
      id={id}
      className="field"
      value={text}
      maxLength={24}
      autoComplete="off"
      placeholder="Type a name"
      onChange={(e) => {
        setText(e.target.value);
        onText(e.target.value);
      }}
    />
  );
}
