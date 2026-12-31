import { useLayoutEffect } from "react";

// Remembers the pages opened in this visit, so the Back button on phones always has somewhere
// to go. Going forward slides in through the page transitions in globals.css. Browsers skip
// those on the way back to restore the page at once, so that slide is made here.

const pages: string[] = [];
let lastTap = -1000;
let goingBack = false;
let listening = false;

function listen() {
  if (listening) return;
  listening = true;
  addEventListener("click", () => { lastTap = performance.now(); }, true);
  addEventListener("popstate", (e) => {
    if (performance.now() - lastTap < 400) return; // a link, not the browser's own back button
    // Swiping back on an iPhone already slides the page, so ours stays out of the way.
    goingBack = !(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition;
  });
}

/** Call with the current path. Returns a function that goes back one page. */
export function useTrail(path: string, router: { back: () => void; push: (to: string) => void }) {
  useLayoutEffect(() => {
    listen();
    if (pages.at(-1) === path) return;
    if (pages.at(-2) === path) pages.pop();
    else pages.push(path);
    if (goingBack && innerWidth < 768 && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      document.querySelector("main")?.animate([{ transform: "translateX(-28%)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(0.25, 0.8, 0.3, 1)" });
    goingBack = false;
  }, [path]);
  return () => {
    goingBack = true;
    if (pages.length > 1) router.back();
    else router.push(path.startsWith("/studio/") ? path.replace("/studio/", "/products/") : path === "/shop/" || path === "/cart/" ? "/" : "/shop/");
  };
}
