import type { PrintArea, Product, Side } from "./catalog.ts";
import type { Backdrop } from "./pixels.ts";
import { SMALL_PRINT_CM2, type PrintSize } from "./price-list.ts";
import type { Options } from "./pricing.ts";

// A design is stored as data in real millimetres, so the shop cards, the studio,
// the cart and the future print file are all drawn from the same numbers.

type Placement = {
  id: string;
  /** Centre of the layer, in mm from the top-left of the print area. */
  x: number;
  y: number;
  /** Size before rotation, in mm. */
  w: number;
  h: number;
  /** Degrees, clockwise. */
  rotation: number;
};

export type ImageLayer = Placement & { type: "image"; artworkId: string; removeBg: boolean };

export type TextLayer = Placement & {
  type: "text";
  text: string;
  font: string;
  /** Hex colour, or "auto" for black or white depending on the garment. */
  color: string;
  outline?: string;
  /** Total bend in degrees. Above zero arches up, below zero hangs down. Curved text is one line. */
  curve?: number;
  /** Length of curved text divided by its letter size. */
  run?: number;
};

/** An icon or shape from lib/shapes, in one colour. */
export type ShapeLayer = Placement & { type: "shape"; shape: string; color: string; filled?: boolean };

export type Layer = ImageLayer | TextLayer | ShapeLayer;
export type Design = Record<Side, Layer[]>;

export const EMPTY_DESIGN: Design = { front: [], back: [] };

/** Artwork the visitor carries around the shop, before it is placed on a product. */
export type Art =
  | { type: "image"; artworkId: string; removeBg: boolean; aspect: number }
  | { type: "text"; text: string; font: string; color: string; aspect: number };

export type Artwork = {
  id: string;
  name: string;
  /** Reduced copy used on screen. The original file is stored separately, untouched. */
  src: string;
  /** Screen copy with a plain background removed, once asked for. */
  srcNoBg?: string;
  /** Pixel size of the original file. */
  w: number;
  h: number;
  vector: boolean;
  /** Share of the pixels that carry real detail. Left out when the file is sharp. */
  sharp?: number;
  /** What lies behind the artwork. */
  backdrop?: Backdrop;
  /** The page used, and how many the PDF has. */
  page?: number;
  pages?: number;
  /** The photo this was cut out of, and which part of it was kept, as shares of its size. */
  cutFrom?: { id: string; x: number; y: number; w: number; h: number };
};

export const newId = () => crypto.randomUUID();

const round = (n: number) => Math.round(n * 10) / 10;

export function boundsOf(layer: Pick<Placement, "w" | "h" | "rotation">) {
  const a = (layer.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(a));
  const sin = Math.abs(Math.sin(a));
  return { w: layer.w * cos + layer.h * sin, h: layer.w * sin + layer.h * cos };
}

/** Shrinks and moves a layer so that it always stays inside the print area. */
export function keepInside<T extends Placement>(layer: T, area: PrintArea): T {
  const full = boundsOf(layer);
  const shrink = Math.min(1, area.w / full.w, area.h / full.h);
  const halfW = (full.w * shrink) / 2;
  const halfH = (full.h * shrink) / 2;
  return {
    ...layer,
    w: layer.w * shrink,
    h: layer.h * shrink,
    x: Math.min(area.w - halfW, Math.max(halfW, layer.x)),
    y: Math.min(area.h - halfH, Math.max(halfH, layer.y)),
  };
}

/** Box and radius of curved text whose letters are one unit tall. */
export function arcOf(run: number, curve: number) {
  const bend = (Math.min(300, Math.max(10, Math.abs(curve))) * Math.PI) / 180;
  const up = curve > 0;
  // Letters rise 0.78 above the baseline and drop 0.24 below it.
  const r = Math.max(run / bend, up ? 0.3 : 0.9);
  const outer = r + (up ? 0.78 : 0.24);
  const inner = Math.max(0, r - (up ? 0.24 : 0.78));
  const half = Math.min(Math.PI, run / r / 2);
  const w = 2 * outer * (half < Math.PI / 2 ? Math.sin(half) : 1) + 0.1;
  const h = outer - (half < Math.PI / 2 ? inner : outer) * Math.cos(half);
  return { r, outer, half, w, h, up };
}

/** Keeps a whole group of layers together while moving it to a different print area. */
export function fitLayers(layers: Layer[], to: PrintArea, fresh = true): Layer[] {
  if (!layers.length) return [];
  const boxes = layers.map((l) => ({ ...boundsOf(l), x: l.x, y: l.y }));
  const left = Math.min(...boxes.map((b) => b.x - b.w / 2));
  const right = Math.max(...boxes.map((b) => b.x + b.w / 2));
  const top = Math.min(...boxes.map((b) => b.y - b.h / 2));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h / 2));
  const place = placeAt(to, (right - left) / (bottom - top), "centre");
  const k = place.w / (right - left);
  return layers.map((l) => ({
    ...l,
    id: fresh ? newId() : l.id,
    x: place.x + (l.x - (left + right) / 2) * k,
    y: place.y + (l.y - (top + bottom) / 2) * k,
    w: l.w * k,
    h: l.h * k,
  }));
}

export type Preset = "chest" | "centre" | "full";

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "chest", label: "Left chest" },
  { id: "centre", label: "Centre" },
  { id: "full", label: "Full size" },
];

/** Small print areas (a cap, a polo chest) have no separate chest position. */
export const presetsFor = (area: PrintArea, side: Side) =>
  PRESETS.filter((p) => p.id !== "chest" || (side === "front" && area.w >= 280 && area.w < 400 && area.h >= 350));

export function placeAt(area: PrintArea, aspect: number, preset: Preset) {
  const fit = (maxW: number, maxH: number) => {
    const w = Math.min(maxW, maxH * aspect);
    return { w, h: w / aspect };
  };
  if (preset === "chest") {
    const size = fit(90, 90);
    // The wearer's left is on the right as we look at the garment.
    return { ...size, x: area.w - 60, y: 60, rotation: 0 };
  }
  if (preset === "full") {
    const size = fit(area.w, area.h);
    return { ...size, x: area.w / 2, y: size.h / 2, rotation: 0 };
  }
  // Small areas on pens, badges and mugs have little to spare, so artwork fills more of them.
  const snug = area.h < 100;
  const size = area.round ? fit(area.w * 0.86, area.h * 0.62) : fit(area.w * (snug ? 0.92 : 0.8), area.h * (snug ? 0.86 : 0.6));
  // Tall areas look right with the artwork at chest height, not in the exact middle.
  const y = area.h > 300 ? Math.max(size.h / 2, area.h * 0.34) : area.h / 2;
  return { ...size, x: area.w / 2, y, rotation: 0 };
}

export function artToLayer(art: Art, area: PrintArea, preset: Preset = "centre"): Layer {
  const { aspect, ...content } = art;
  return { id: newId(), ...content, ...placeAt(area, aspect, preset) };
}

/** Pixels across that carry real detail. A blurry picture has fewer than its size suggests. */
const detail = (artwork: Artwork) => artwork.w * (artwork.sharp ?? 1);

/** Resolution of the original file at its printed size. */
export function printDpi(layer: Placement, artwork: Artwork) {
  return Math.floor(detail(artwork) / (layer.w / 25.4));
}

export type FileQuality = "vector" | "great" | "soft" | "low";

export function qualityOf(layer: Placement, artwork: Artwork): FileQuality {
  if (artwork.vector) return "vector";
  const dpi = printDpi(layer, artwork);
  return dpi >= 200 ? "great" : dpi >= 120 ? "soft" : "low";
}

/** Largest width, in mm, that still prints at the given resolution. */
export const maxWidthAt = (artwork: Artwork, dpi: number) => Math.floor((detail(artwork) / dpi) * 25.4);

/** Swaps a photo for the subject cut out of it, or back, without moving the subject. */
export function swapCut(layer: ImageLayer, to: Artwork, part: NonNullable<Artwork["cutFrom"]>, back: boolean): ImageLayer {
  const w = back ? layer.w / part.w : layer.w * part.w;
  const h = back ? layer.h / part.h : layer.h * part.h;
  const [fullW, fullH] = back ? [w, h] : [layer.w, layer.h];
  const dx = (part.x + part.w / 2 - 0.5) * fullW * (back ? -1 : 1);
  const dy = (part.y + part.h / 2 - 0.5) * fullH * (back ? -1 : 1);
  const a = (layer.rotation * Math.PI) / 180;
  return {
    ...layer, artworkId: to.id, removeBg: false, w, h,
    x: layer.x + dx * Math.cos(a) - dy * Math.sin(a),
    y: layer.y + dx * Math.sin(a) + dy * Math.cos(a),
  };
}

/** Print size class of each printed side, from the box around everything on that side. */
export function printSizes(design: Design): PrintSize[] {
  return [design.front, design.back].filter((side) => side.length).map((side) => {
    const boxes = side.map((l) => ({ ...boundsOf(l), x: l.x, y: l.y }));
    const w = Math.max(...boxes.map((b) => b.x + b.w / 2)) - Math.min(...boxes.map((b) => b.x - b.w / 2));
    const h = Math.max(...boxes.map((b) => b.y + b.h / 2)) - Math.min(...boxes.map((b) => b.y - b.h / 2));
    return (w * h) / 100 <= SMALL_PRINT_CM2 + 0.01 ? "small" : "large";
  });
}

/** Identical artwork and placement, in the same quality and print method, gives one key, so its colours share a quantity price. */
export function designKey(product: Product, design: Design, options: Options) {
  const strip = (layers: Layer[]) =>
    layers.map((layer) => {
      const { id: _id, ...rest } = layer;
      void _id;
      return Object.entries(rest)
        .map(([k, v]) => [k, typeof v === "number" ? round(v) : v])
        .sort(([a], [b]) => (String(a) < String(b) ? -1 : 1));
    });
  return JSON.stringify([product.slug, options.quality, options.method, strip(design.front), strip(design.back)]);
}

/** Black or white, whichever reads better on the garment. */
export function inkFor(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#111111" : "#FFFFFF";
}
