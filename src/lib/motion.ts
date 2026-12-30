// Everything that moves on the shop pages. It loads after the page is ready to use, so it
// never delays the first view, and it only ever changes transforms, opacity and clipping.
// Elements opt in with data attributes; docs/motion.md lists them.

const CALM = "(prefers-reduced-motion: reduce)";
export const wantsCalm = () => matchMedia(CALM).matches;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** How far an element has travelled, 0 to 1. */
export function progressOf(kind: string | undefined, top: number, height: number, screen: number, scrolled = 0) {
  if (kind === "leave") return clamp(scrolled / (scrolled + top + height)); // from the top of the page until it has gone
  if (kind === "pin") return clamp(-top / Math.max(1, height - screen)); // through a tall section
  return clamp((screen - top) / (screen + height)); // from entering at the bottom to leaving at the top
}

/** Hands scroll progress to CSS as --p, only for what is on screen. */
function followScroll(root: ParentNode) {
  const seen = new Set<HTMLElement>();
  let frame = 0;
  let last = scrollY;
  const draw = () => {
    frame = 0;
    // Read every position first, then write, so the browser lays the page out once.
    const moves = [...seen].map((el) => {
      const { top, height } = el.getBoundingClientRect();
      return [el, progressOf(el.dataset.scroll, top, height, innerHeight, scrollY)] as const;
    });
    for (const [el, p] of moves) el.style.setProperty("--p", p.toFixed(4));
    const speed = Math.min(5, Math.abs(scrollY - last) / 14);
    last = scrollY;
    root.querySelectorAll<HTMLElement>("[data-marquee]").forEach((el) => {
      if (el.dataset.marquee !== "on") return;
      el.getAnimations().forEach((a) => { a.playbackRate = 1 + speed; });
    });
    if (speed) ask();
  };
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) seen.add(target as HTMLElement);
      else seen.delete(target as HTMLElement);
    }
    ask();
  }, { rootMargin: "10% 0px" });
  root.querySelectorAll("[data-scroll]").forEach((el) => watch.observe(el));
  // Marquees rest while they are off screen.
  const rest = new IntersectionObserver((entries) => {
    for (const e of entries) (e.target as HTMLElement).dataset.marquee = e.isIntersecting ? "on" : "off";
  });
  root.querySelectorAll("[data-marquee]").forEach((el) => rest.observe(el));
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  return () => {
    watch.disconnect(); rest.disconnect(); cancelAnimationFrame(frame);
    removeEventListener("scroll", ask); removeEventListener("resize", ask);
  };
}

/** Lifts things into place once. Anything already on screen is left alone, so nothing blinks. */
function rise(root: ParentNode) {
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      watch.unobserve(target);
      (target as HTMLElement).dataset.rise = "done";
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  const waiting = [...root.querySelectorAll<HTMLElement>("[data-rise]:not([data-rise=done])")].filter((el) => el.getBoundingClientRect().top > innerHeight);
  for (const el of waiting) { el.dataset.rise = "wait"; watch.observe(el); }
  return () => { watch.disconnect(); for (const el of waiting) el.dataset.rise = "done"; };
}

/** Turns [data-tilt] towards a mouse. Touch screens have no hover, so they skip it. */
function tilt() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  let el: HTMLElement | null = null;
  let frame = 0;
  let x = 0, y = 0;
  const level = () => { el?.style.removeProperty("--tx"); el?.style.removeProperty("--ty"); };
  const draw = () => {
    frame = 0;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--tx", clamp((x - r.left) / r.width).toFixed(3));
    el.style.setProperty("--ty", clamp((y - r.top) / r.height).toFixed(3));
  };
  const move = (e: PointerEvent) => {
    const next = (e.target as Element).closest?.<HTMLElement>("[data-tilt]") ?? null;
    if (next !== el) { level(); el = next; }
    x = e.clientX; y = e.clientY;
    if (el) frame ||= requestAnimationFrame(draw);
  };
  document.addEventListener("pointermove", move, { passive: true });
  return () => { level(); cancelAnimationFrame(frame); document.removeEventListener("pointermove", move); };
}

const PIECES = [
  "M8 3 2 7l2 4 2-1v11h12V10l2 1 2-4-6-4c-1 3-7 3-8 0Z", // T-shirt
  "M3 15a9 8 0 0 1 18 0l1 2c-6 2-14 2-20 0Z", // cap
  "M4 5h12v3h2a3 3 0 0 1 0 8h-2v3H4ZM16 10v4h2a1 1 0 0 0 0-4Z", // mug
  "M12 2l3 7 7 .6-5.400 4.700L18.500 22 12 18l-6.500 4 1.900-7.700L2 9.600 9 9Z", // star
  "M6 3h12v3l-3 1v10l3 1v3H6v-3l3-1V7L6 6Z", // thread spool
];
const INKS = ["#2563EB", "#FF6B35", "#B7F34A"];
const CONTROLS = "a,button,input,select,textarea,label,summary,dialog,canvas,iframe,[role=slider],[data-quiet]";
const SVG = "http://www.w3.org/2000/svg";

/** A click on empty space stamps a ring of stitches and throws a few small pieces of merch. */
function stamp() {
  let busy = 0;
  const click = (e: MouseEvent) => {
    const on = e.target as Element;
    if (e.button || busy > 3 || on.closest(CONTROLS) || !on.closest("main,footer") || getSelection()?.toString()) return;
    busy++;
    const box = document.createElement("div");
    box.className = "stamp";
    box.setAttribute("aria-hidden", "true");
    box.style.translate = `${e.clientX}px ${e.clientY}px`;
    const draw = (d: string, size: number, look: Record<string, string>) => {
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", String(size));
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", d);
      for (const [k, v] of Object.entries(look)) path.setAttribute(k, v);
      svg.append(path);
      box.append(svg);
      return svg;
    };
    draw("M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20", 96, { fill: "none", stroke: "#FF6B35", "stroke-width": "1", "stroke-dasharray": "2.4 1.6" })
      .animate([{ transform: "scale(.1)", opacity: 1 }, { transform: "scale(1.15) rotate(70deg)", opacity: 0 }], { duration: 620, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" });
    const turn = Math.random() * 6.28;
    const flights = PIECES.map((d, i) => {
      const angle = turn + (i / PIECES.length) * 6.28;
      const far = 62 + Math.random() * 46;
      const dx = Math.cos(angle) * far, dy = Math.sin(angle) * far;
      const spin = (Math.random() - 0.5) * 420;
      return draw(d, 24 + Math.random() * 10, { fill: INKS[i % INKS.length]!, "fill-rule": "evenodd" }).animate([
        { transform: "scale(.2)", opacity: 1, easing: "cubic-bezier(.15,.8,.35,1)" },
        { transform: `translate(${dx}px,${dy - 26}px) rotate3d(.4,1,.3,${spin}deg)`, opacity: 1, offset: 0.5, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: `translate(${dx * 1.25}px,${dy + 90}px) rotate3d(.4,1,.3,${spin * 1.8}deg) scale(.7)`, opacity: 0 },
      ], { duration: 950 + Math.random() * 250, fill: "forwards" }).finished;
    });
    document.body.append(box);
    void Promise.allSettled(flights).then(() => { box.remove(); busy--; });
  };
  document.addEventListener("click", click);
  return () => document.removeEventListener("click", click);
}

/** A squeegee pass over the new page. */
export function wipe() {
  if (wantsCalm()) return;
  const pass = document.createElement("div");
  pass.className = "wipe";
  pass.setAttribute("aria-hidden", "true");
  document.body.append(pass);
  void pass.animate([{ transform: "none" }, { transform: "translateX(calc(100% + 40px))" }], { duration: 420, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished.finally(() => pass.remove());
}

export function start(root: ParentNode, { stamps }: { stamps: boolean }) {
  if (wantsCalm()) return () => {};
  const stops = [followScroll(root), rise(root), tilt(), ...(stamps ? [stamp()] : [])];
  return () => stops.forEach((stop) => stop());
}
