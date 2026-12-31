"use client";

import { useId, type ReactNode } from "react";
import { getColour, type PrintArea, type Product, type Side } from "@/lib/catalog";
import { arcOf, artToLayer, inkFor, printablePath, type Art, type Artwork, type Layer, type TextLayer } from "@/lib/design";
import { getFont } from "@/lib/fonts";
import type { MethodId } from "@/lib/price-list";
import { resolveOptions } from "@/lib/pricing";
import { getShape } from "@/lib/shapes";
import { useStore } from "@/lib/store";
import { Garment } from "./Garment";

export const areaTransform = (area: PrintArea) =>
  `translate(${area.cx - (area.w * area.scale) / 2} ${area.top}) scale(${area.scale})`;

export function LayerShape({ layer, hex, artwork }: { layer: Layer; hex: string; artwork?: Artwork }) {
  if (layer.type === "shape") {
    const shape = getShape(layer.shape);
    return (
      <g transform={`translate(${-layer.w / 2} ${-layer.h / 2}) scale(${layer.w / 100} ${layer.h / 100})`}>
        {shape.draw(layer.color === "auto" ? inkFor(hex) : layer.color, !!layer.filled)}
      </g>
    );
  }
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
  return <Words layer={layer} hex={hex} />;
}

function Words({ layer, hex }: { layer: TextLayer; hex: string }) {
  const id = useId();
  const font = getFont(layer.font);
  const curved = !!layer.curve && !!layer.run;
  const lines = layer.text.split("\n");
  const arc = curved ? arcOf(layer.run!, layer.curve!) : null;
  const size = arc ? layer.h / arc.h : layer.h / (lines.length * font.line);
  const shared = {
    textAnchor: "middle" as const,
    fontSize: size,
    fontWeight: font.weight,
    fill: layer.color === "auto" ? inkFor(hex) : layer.color,
    style: { fontFamily: font.family, whiteSpace: "pre" as const, userSelect: "none" as const },
    ...(layer.outline && { stroke: layer.outline, strokeWidth: size * 0.09, strokeLinejoin: "round" as const, paintOrder: "stroke" }),
  };
  if (arc) {
    const r = arc.r * size;
    // The circle's centre sits below the letters for an arch, above them for a hanging curve.
    const cy = arc.up ? -layer.h / 2 + arc.outer * size : layer.h / 2 - arc.outer * size;
    const d = arc.up
      ? `M0 ${cy + r}A${r} ${r} 0 0 1 0 ${cy - r}A${r} ${r} 0 0 1 0 ${cy + r}`
      : `M0 ${cy - r}A${r} ${r} 0 0 0 0 ${cy + r}A${r} ${r} 0 0 0 0 ${cy - r}`;
    return (
      <>
        <path id={id} d={d} fill="none" />
        <text {...shared}>
          <textPath href={`#${id}`} startOffset="50%">{layer.text.replace(/\s*\n\s*/g, " ")}</textPath>
        </text>
      </>
    );
  }
  return (
    <text {...shared}>
      {lines.map((line, i) => (
        <tspan key={i} x="0" y={-layer.h / 2 + size * ((i + 0.5) * font.line + 0.35)}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/** Raised, lit threads for embroidery; one metal tone, cut in, for engraving. Sizes are in millimetres. */
function Finish({ id, method }: { id: string; method: MethodId }) {
  if (method === "embroidery")
    return (
      <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.18 1.5" numOctaves="2" seed="4" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -1.05" result="t" />
        <feComposite in="t" in2="SourceAlpha" operator="in" result="threads" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="0.8" result="soft" />
        <feSpecularLighting in="soft" surfaceScale="2.2" specularConstant="0.75" specularExponent="16" lightingColor="#fff" result="lit">
          <feDistantLight azimuth="235" elevation="48" />
        </feSpecularLighting>
        <feComposite in="lit" in2="SourceAlpha" operator="in" result="shine" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="b" />
        <feOffset in="b" dx="0.5" dy="0.9" result="o" />
        <feComponentTransfer in="o" result="shadow"><feFuncR type="linear" slope="0" /><feFuncG type="linear" slope="0" /><feFuncB type="linear" slope="0" /><feFuncA type="linear" slope="0.45" /></feComponentTransfer>
        <feComponentTransfer in="threads" result="grain"><feFuncA type="linear" slope="0.42" /></feComponentTransfer>
        <feComponentTransfer in="shine" result="gloss"><feFuncA type="linear" slope="0.55" /></feComponentTransfer>
        <feMerge>
          <feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /><feMergeNode in="grain" /><feMergeNode in="gloss" />
        </feMerge>
      </filter>
    );
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .74  0 0 0 0 .75  0 0 0 0 .78  0 0 0 1 0" result="metal" />
      <feOffset in="SourceAlpha" dx="0.12" dy="0.16" result="o" />
      <feComposite in="SourceAlpha" in2="o" operator="out" result="edge" />
      <feComponentTransfer in="edge" result="cut"><feFuncR type="linear" slope="0" /><feFuncG type="linear" slope="0" /><feFuncB type="linear" slope="0" /><feFuncA type="linear" slope="0.5" /></feComponentTransfer>
      <feMerge><feMergeNode in="metal" /><feMergeNode in="cut" /></feMerge>
    </filter>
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
  method,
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
  /** Print method to imitate. The visitor's current choice when left out. */
  method?: MethodId;
  viewBox?: string;
  label?: string;
  className?: string;
  small?: boolean;
  lazy?: boolean;
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const artworks = useStore((s) => s.artworks);
  const options = useStore((s) => s.options[product.slug]);
  const area = product.areas[side];
  const { hex } = getColour(product, colour);
  const shown = area && art && side === "front" ? [artToLayer(art, area)] : layers;
  const print = method ?? resolveOptions(product, options).method.id;
  const printable = area && shown.length ? printablePath(area) : null;
  const finish = (print === "embroidery" || print === "engraving") && shown.length > 0;
  return (
    <Garment kind={product.kind} side={side} hex={hex} overlay={overlay} {...rest}>
      {area && (
        <g transform={areaTransform(area)}>
          {finish && <Finish id={id} method={print} />}
          {/* Nothing prints on buttons or a zip, so the preview leaves those parts out. */}
          {printable && <clipPath id={`${id}p`}><path d={printable} clipRule="evenodd" /></clipPath>}
          <g clipPath={printable ? `url(#${id}p)` : undefined}>
          <g key={settle} className={settle ? "settle" : undefined} filter={finish ? `url(#${id})` : undefined}>
            {shown.map((layer, i) => (
              <g key={art ? i : layer.id} data-layer={layer.id} transform={`translate(${layer.x} ${layer.y}) rotate(${layer.rotation})`}>
                <LayerShape
                  layer={layer}
                  hex={hex}
                  artwork={layer.type === "image" ? artworks[layer.artworkId] : undefined}
                />
              </g>
            ))}
          </g>
          </g>
        </g>
      )}
    </Garment>
  );
}
