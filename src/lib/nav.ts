"use client";

import { useSyncExternalStore } from "react";

const subscribe = (fn: () => void) => {
  addEventListener("hashchange", fn);
  return () => removeEventListener("hashchange", fn);
};

/** The part of the address after #, without the #. */
export const useHash = () =>
  useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");
