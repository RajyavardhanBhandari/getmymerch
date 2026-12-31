import { asset } from "./assets";
import type { GarmentKind, Side } from "./catalog";
import { pictureOf } from "./surfaces";

export const productImage = (kind: GarmentKind, side: Side, layer: "mask" | "shade" | "shadow", small?: boolean) =>
  asset(`/products/${kind}-${pictureOf(kind, side).side}-${layer}${small && layer !== "shadow" ? "-sm" : ""}.webp`);
