"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

let moving: typeof import("@/lib/motion") | undefined;

/** Starts the page's motion once the browser is idle. The cart and the studio stay still. */
export function Motion() {
  const path = usePathname();
  const before = useRef(path);

  useLayoutEffect(() => {
    if (before.current === path) return;
    before.current = path;
    if (!path.startsWith("/cart")) moving?.wipe();
  }, [path]);

  useEffect(() => {
    if (path.startsWith("/cart")) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const go = async () => {
      moving ??= await import("@/lib/motion");
      if (!gone) stop = moving.start(document, { stamps: true });
    };
    // Safari has no requestIdleCallback.
    const idle = typeof requestIdleCallback === "function";
    const wait = idle ? requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 200);
    return () => {
      gone = true;
      if (idle) cancelIdleCallback(wait); else clearTimeout(wait);
      stop?.();
    };
  }, [path]);
  return null;
}
