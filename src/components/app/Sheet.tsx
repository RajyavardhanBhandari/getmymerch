"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";

/**
 * A panel that slides up from the bottom on phones and opens as a box on larger screens.
 * On a phone it follows the finger: drag its top edge down to put it away.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
    heading.current?.focus({ preventScroll: true }); // the title is read out first, not "Close"
  }, []);

  /** Slides out before it is taken off the page. */
  const leave = () => {
    const el = box.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onClose();
    const from = getComputedStyle(el).transform;
    void el.animate([{ transform: from }, innerWidth < 640 ? { transform: "translateY(100%)" } : { transform: "translateY(16px)", opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" }).finished.then(onClose, onClose);
  };
  const drag = {
    onPointerDown: (e: PointerEvent) => {
      if (innerWidth >= 640 || (e.target as Element).closest("button")) return;
      start.current = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      if (start.current !== null) box.current!.style.transform = `translateY(${Math.max(0, e.clientY - start.current)}px)`;
    },
    onPointerUp: (e: PointerEvent) => {
      if (start.current === null) return;
      const far = e.clientY - start.current;
      start.current = null;
      if (far > 90) leave();
      else box.current!.style.transform = "";
    },
    onPointerCancel: () => { start.current = null; box.current!.style.transform = ""; },
  };

  return (
    <dialog
      ref={box} aria-labelledby={id} className="sheet panel"
      onCancel={(e) => { e.preventDefault(); leave(); }}
      onClick={(e) => { if (e.target === e.currentTarget) leave(); }}
    >
      <div className="flex max-h-[86dvh] flex-col">
        <div {...drag} className="shrink-0 touch-none px-5 pt-2.5 pb-2 select-none sm:px-7 sm:pt-6">
          <span aria-hidden className="mx-auto mb-1.5 block h-1.5 w-11 rounded-full bg-ink/20 sm:hidden" />
          <div className="flex items-center justify-between gap-4">
            <h2 id={id} ref={heading} tabIndex={-1} className="text-2xl outline-none md:text-2xl">{title}</h2>
            <button type="button" aria-label="Close" onClick={leave} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-soft"><X aria-hidden /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-7">{children}</div>
      </div>
    </dialog>
  );
}
