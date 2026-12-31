"use client";

import { useId, useState, type ReactNode } from "react";
import { asset } from "@/lib/assets";
import type { GarmentKind, Side } from "@/lib/catalog";
import { useNear } from "@/lib/near";

// Products are 3D renders made for this store. Each view has two pictures: a mask with
// the outline, and a shade layer with folds, stitching, highlights and fixed parts such
// as metal lids. Colour goes through the mask, artwork sits on it, and the shade layer
// goes on top, so light falls across the print. Pictures are 1000-unit squares and share
// their geometry with the print areas in the catalogue.

const FULL_VIEW = "0 0 1000 1000";


export const productImage = (kind: GarmentKind, side: Side, layer: "mask" | "shade" | "shadow", small?: boolean) =>
  asset(`/products/${kind}-${side}-${layer}${small && layer !== "shadow" ? "-sm" : ""}.webp`);

export function Garment({
  kind,
  side = "front",
  hex,
  children,
  overlay,
  viewBox = FULL_VIEW,
  label,
  className,
  small,
  lazy,
}: {
  kind: GarmentKind;
  side?: Side;
  hex: string;
  children?: ReactNode;
  /** Drawn above everything, such as the studio's handles. */
  overlay?: ReactNode;
  viewBox?: string;
  label?: string;
  className?: string;
  /** Lighter pictures for cards and thumbnails. */
  small?: boolean;
  /** Draws nothing until it is close to the screen, so the first view loads quickly. */
  lazy?: boolean;
}) {
  const [ref, near] = useNear<SVGSVGElement>(!!lazy);
  // A new colour spreads through the fabric from the hem up, over the one before it.
  const [dye, setDye] = useState({ hex, was: "" });
  if (dye.hex !== hex) setDye({ hex, was: dye.hex });
  const id = useId().replace(/[^\w-]/g, "");
  const picture = (layer: "mask" | "shade" | "shadow") => (
    <image href={productImage(kind, side, layer, small)} width="1000" height="1000" pointerEvents="none" />
  );
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      overflow={viewBox === FULL_VIEW ? "visible" : "hidden"}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {near && (
        <>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
            {picture("mask")}
          </mask>
          {picture("shadow")}
          <g mask={`url(#${id})`}>
            <rect width="1000" height="1000" fill={dye.was || hex} />
            {dye.was && <circle key={hex} cx="500" cy="900" r="1150" fill={hex} className="dye" />}
            {children}
          </g>
          {picture("shade")}
        </>
      )}
      {overlay}
    </svg>
  );
}
