"use client";

import type { ReactNode } from "react";
import { getColour, type PrintArea, type Product, type Side } from "@/lib/catalog";
import { artToLayer, inkFor, type Art, type Artwork, type Layer } from "@/lib/design";
import { getFont } from "@/lib/fonts";
import { useStore } from "@/lib/store";
import { Garment } from "./Garment";

export const areaTransform = (area: PrintArea) =>
  `translate(${area.cx - (area.w * area.scale) / 2} ${area.top}) scale(${area.scale})`;

export function LayerShape({ layer, hex, artwork }: { layer: Layer; hex: string; artwork?: Artwork }) {
  if (layer.type === "image") {
    if (!artwork) return null;
    return (
      <image
        href={(layer.removeBg && artwork.srcNoBg) || artwork.src}
        x={-layer.w / 2}
        y={-layer.h / 2}
        width={layer.w}
        height={layer.h}
        preserveAspectRatio="none"
      />
    );
  }
  const lines = layer.text.split("\n");
  const font = getFont(layer.font);
  const size = layer.h / (lines.length * font.line);
  return (
    <text
      textAnchor="middle"
      fontSize={size}
      fontWeight={font.weight}
      fill={layer.color === "auto" ? inkFor(hex) : layer.color}
      style={{ fontFamily: font.family, whiteSpace: "pre", userSelect: "none" }}
    >
      {lines.map((line, i) => (
        <tspan key={i} x="0" y={-layer.h / 2 + size * ((i + 0.5) * font.line + 0.35)}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export function ProductPreview({
  product,
  colour,
  side = "front",
  layers = [],
  art,
  settle,
  overlay,
  ...rest
}: {
  product: Product;
  colour: string;
  side?: Side;
  layers?: Layer[];
  /** Shown at the default position when there is no finished design. */
  art?: Art | null;
  settle?: string;
  overlay?: ReactNode;
  viewBox?: string;
  label?: string;
  className?: string;
}) {
  const artworks = useStore((s) => s.artworks);
  const area = product.areas[side];
  const { hex } = getColour(product, colour);
  const shown = area && art && side === "front" ? [artToLayer(art, area)] : layers;
  return (
    <Garment kind={product.kind} side={side} hex={hex} overlay={overlay} {...rest}>
      {area && (
        <g transform={areaTransform(area)}>
          <g key={settle} className={settle ? "settle" : undefined}>
            {shown.map((layer, i) => (
              <g key={art ? i : layer.id} transform={`translate(${layer.x} ${layer.y}) rotate(${layer.rotation})`}>
                <LayerShape
                  layer={layer}
                  hex={hex}
                  artwork={layer.type === "image" ? artworks[layer.artworkId] : undefined}
                />
              </g>
            ))}
          </g>
        </g>
      )}
    </Garment>
  );
}
