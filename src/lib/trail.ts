import { useEffect } from "react";

// Remembers the pages opened in this visit, so the Back button on phones always has
// somewhere to go, and tells globals.css which way the next page should slide.

const pages: string[] = [];
let lastTap = -1000;
let listening = false;

/** Marks the next change of page. The mark clears itself once the slide is over. */
function mark(way: "back" | "still") {
  const root = document.documentElement;
  root.dataset.nav = way;
  setTimeout(() => { delete root.dataset.nav; }, 700);
}

function listen() {
  if (listening) return;
  listening = true;
  addEventListener("click", () => { lastTap = performance.now(); }, true);
  addEventListener("popstate", (e) => {
    if (performance.now() - lastTap < 400) return; // a link, not the browser's own back button
    // Swiping back on an iPhone already slides the page, so ours stays out of the way.
    mark((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition ? "still" : "back");
  });
}

/** Call with the current path. Returns a function that goes back one page. */
export function useTrail(path: string, router: { back: () => void; push: (to: string) => void }) {
  useEffect(() => {
    listen();
    if (pages.at(-1) === path) return;
    if (pages.at(-2) === path) pages.pop();
    else pages.push(path);
  }, [path]);
  return () => {
    mark("back");
    if (pages.length > 1) router.back();
    else router.push(path.startsWith("/studio/") ? path.replace("/studio/", "/products/") : path === "/shop/" || path === "/cart/" ? "/" : "/shop/");
  };
}
