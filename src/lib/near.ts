import { useEffect, useRef, useState, type RefObject } from "react";

// One observer for every picture that waits until it is close to the screen.
const waiting = new Map<Element, Set<() => void>>();
let watch: IntersectionObserver | undefined;

function whenNear(el: Element, tell: () => void) {
  watch ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      watch!.unobserve(target);
      waiting.get(target)?.forEach((f) => f());
      waiting.delete(target);
    }
  }, { rootMargin: "500px 0px" });
  const all = waiting.get(el) ?? new Set();
  waiting.set(el, all.add(tell));
  watch.observe(el);
  return () => {
    all.delete(tell);
    if (!all.size) { waiting.delete(el); watch!.unobserve(el); }
  };
}

/**
 * False until the element is about half a screen away. Rows that move or scroll sideways
 * carry data-near, so their contents load together instead of popping in at the edge.
 */
export function useNear<T extends Element>(on: boolean): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(!on);
  useEffect(() => {
    if (near || !ref.current) return;
    return whenNear(ref.current.closest("[data-near]") ?? ref.current, () => setNear(true));
  }, [near]);
  return [ref, near];
}
