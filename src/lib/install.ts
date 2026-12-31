import { useSyncExternalStore } from "react";

// Android and desktop Chrome offer an install window that a page may open once, on a tap.
// Safari has none, so there we show where its own button is.

type InstallEvent = Event & { prompt: () => Promise<unknown> };

let offer: InstallEvent | null = null;
const tell = new Set<() => void>();
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as InstallEvent; tell.forEach((f) => f()); });
  addEventListener("appinstalled", () => { offer = null; tell.forEach((f) => f()); });
}
const subscribe = (f: () => void) => { tell.add(f); return () => { tell.delete(f); }; };

type Install = "installed" | "ready" | "safari" | "none";
function current(): Install {
  if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "installed";
  if (offer) return "ready";
  // iPads report themselves as Macs, but Macs have no touch screen.
  return /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "safari" : "none";
}

export const useInstall = () => useSyncExternalStore(subscribe, current, (): Install => "none");
export const install = () => void offer?.prompt();
