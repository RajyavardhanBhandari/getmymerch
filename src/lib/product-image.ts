import { asset } from "./assets";
import type { GarmentKind, Side } from "./catalog";

export const productImage = (kind: GarmentKind, side: Side, layer: "mask" | "shade" | "shadow", small?: boolean) =>
  asset(`/products/${kind}-${side}-${layer}${small && layer !== "shadow" ? "-sm" : ""}.webp`);
