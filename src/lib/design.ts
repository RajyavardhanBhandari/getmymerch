import type { PrintArea, PrintZone, Product, Rect, Side } from "./catalog.ts";
import type { Backdrop } from "./pixels.ts";
import { LARGE_PRINT_CM2, SMALL_PRINT_CM2, type PrintMethod, type PrintSize } from "./price-list.ts";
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

/** Everything on this side that can be printed. */
export const surfaceOf = (area: PrintArea): Rect => area.full ?? { x: 0, y: 0, w: area.w, h: area.h };

/** Shrinks and moves a layer so that it always stays on the printable surface. */
export function keepInside<T extends Placement>(layer: T, area: PrintArea): T {
  const s = surfaceOf(area);
  const box = boundsOf(layer);
  const shrink = Math.min(1, s.w / box.w, s.h / box.h);
  const halfW = (box.w * shrink) / 2;
  const halfH = (box.h * shrink) / 2;
  return {
    ...layer,
    w: layer.w * shrink,
    h: layer.h * shrink,
    x: Math.min(s.x + s.w - halfW, Math.max(s.x + halfW, layer.x)),
    y: Math.min(s.y + s.h - halfH, Math.max(s.y + halfH, layer.y)),
  };
}

const boxOf = (l: Placement): Rect => { const b = boundsOf(l); return { x: l.x - b.w / 2, y: l.y - b.h / 2, w: b.w, h: b.h }; };
const overlaps = (a: Rect, b: Rect, slack = 0) =>
  a.x < b.x + b.w - slack && b.x < a.x + a.w - slack && a.y < b.y + b.h - slack && b.y < a.y + a.h - slack;
const holds = (outer: Rect, a: Rect) => a.x >= outer.x && a.y >= outer.y && a.x + a.w <= outer.x + outer.w && a.y + a.h <= outer.y + outer.h;

/** Buttons, zips and seams that a layer runs into. */
export const inTheWay = (layer: Placement, area: PrintArea): PrintZone[] =>
  (area.zones ?? []).filter((z) => { const b = boxOf(layer); return overlaps(b, z, 1) && !(z.seam && holds(z, b)); });

/** The biggest part of the surface with no buttons, collar or zip in it. */
export function clearPart(area: PrintArea): Rect {
  const s = surfaceOf(area);
  const stops = (area.zones ?? []).filter((z) => !z.seam);
  if (!stops.length) return s;
  const xs = [...new Set([s.x, s.x + s.w, ...stops.flatMap((z) => [z.x, z.x + z.w])])].filter((x) => x >= s.x && x <= s.x + s.w).sort((a, b) => a - b);
  const ys = [...new Set([s.y, s.y + s.h, ...stops.flatMap((z) => [z.y, z.y + z.h])])].filter((y) => y >= s.y && y <= s.y + s.h).sort((a, b) => a - b);
  let best: Rect = { x: 0, y: 0, w: 0, h: 0 };
  for (const x of xs) for (const r of xs) for (const y of ys) for (const b of ys) {
    const part = { x, y, w: r - x, h: b - y };
    // On a tie, the later one: the right half of a zip hoodie is the wearer's left, where logos go.
    if (part.w > 0 && part.h > 0 && part.w * part.h >= best.w * best.h * 0.98 && !stops.some((z) => overlaps(part, z))) best = part;
  }
  return best;
}

/** An SVG path of the surface with the unprintable parts left out. Fill it with the even-odd rule. */
export function printablePath(area: PrintArea) {
  const stops = (area.zones ?? []).filter((z) => !z.seam);
  if (!stops.length) return null;
  const box = (r: Rect) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`;
  return box({ x: -5000, y: -5000, w: 10000, h: 10000 }) + stops.map(box).join("");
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
  const place = placeAt(to, (right - left) / (bottom - top), landing(to));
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

/**
 * Moves a design to another product. Between two garments every piece keeps its own spot, such as a
 * logo near the hem. Anywhere else, or if that would hit a zip or buttons, the group goes in the usual place.
 */
export function moveLayers(layers: Layer[], from: PrintArea, to: PrintArea): Layer[] {
  const [a, b] = [surfaceOf(from), surfaceOf(to)];
  if (!from.garment || !to.garment) return fitLayers(layers, to);
  const k = Math.min(1, b.w / a.w, b.h / a.h);
  const moved = layers.map((l) =>
    keepInside({ ...l, id: newId(), w: l.w * k, h: l.h * k, x: b.x + b.w / 2 + (l.x - a.x - a.w / 2) * k, y: b.y + ((l.y - a.y) / a.h) * b.h }, to));
  return moved.some((l) => inTheWay(l, to).length) ? fitLayers(layers, to) : moved;
}

export type Preset = "chest" | "right" | "centre" | "top" | "full";

/** Garments have a chest. On a polo or zip hoodie the usual place is the chest itself. */
const chestOf = (area: PrintArea) => {
  const s = surfaceOf(area);
  if (!area.garment) return null;
  const own = area.w <= 100;
  return { x: own ? area.w / 2 : Math.min(area.w - 60, s.x + s.w - 75), y: own ? area.h / 2 : 60, size: own ? 0.8 * area.w : Math.min(90, area.w * 0.3), own, middle: s.x + s.w / 2 };
};

export function presetsFor(area: PrintArea, side: Side): { id: Preset; label: string }[] {
  const garment = chestOf(area);
  const chest = garment && side === "front" ? garment : null;
  return [
    ...(chest ? [{ id: "chest" as const, label: "Left chest" }, { id: "right" as const, label: "Right chest" }] : []),
    ...(garment && side === "back" ? [{ id: "top" as const, label: "Upper back" }] : []),
    { id: "centre", label: "Centre" },
    { id: "full", label: garment ? (side === "front" ? "Full front" : "Full back") : "Full size" },
  ];
}

export function placeAt(area: PrintArea, aspect: number, preset: Preset) {
  const fit = (maxW: number, maxH: number) => {
    const w = Math.min(maxW, maxH * aspect);
    return { w, h: w / aspect };
  };
  const chest = chestOf(area);
  if (chest && (preset === "chest" || preset === "right")) {
    const size = fit(chest.size, chest.size);
    // The wearer's left is on the right as we look at the garment.
    return { ...size, x: preset === "chest" ? chest.x : 2 * chest.middle - chest.x, y: chest.y, rotation: 0 };
  }
  const clear = clearPart(area);
  if (preset === "full") {
    const size = area.round ? fit(area.w * 0.86, area.h * 0.7) : fit(clear.w, clear.h);
    return { ...size, x: clear.x + clear.w / 2, y: area.round ? area.h / 2 : clear.y + size.h / 2, rotation: 0 };
  }
  if (preset === "top") {
    const size = fit(clear.w * 0.7, 80);
    return { ...size, x: clear.x + clear.w / 2, y: clear.y + 25 + size.h / 2, rotation: 0 };
  }
  if (chest?.own) {
    const size = fit(clear.w * 0.75, clear.h * 0.5);
    return { ...size, x: clear.x + clear.w / 2, y: clear.y + Math.max(20, clear.h * 0.06) + size.h / 2, rotation: 0 };
  }
  // Small areas on pens, badges and mugs have little to spare, so artwork fills more of them.
  const snug = area.h < 100;
  const size = area.round ? fit(area.w * 0.86, area.h * 0.62) : fit(area.w * (snug ? 0.92 : 0.8), area.h * (snug ? 0.86 : 0.6));
  // Tall areas look right with the artwork at chest height, not in the exact middle.
  const y = area.h > 300 ? Math.max(size.h / 2, area.h * 0.34) : area.h / 2;
  return { ...size, x: area.w / 2, y, rotation: 0 };
}

/** Where artwork lands first. */
const landing = (area: PrintArea): Preset => (chestOf(area)?.own ? "chest" : "centre");

export function artToLayer(art: Art, area: PrintArea, preset: Preset = landing(area)): Layer {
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

/** Pieces of a design closer than this, in mm, are printed together as one. */
const GAP = 40;

/** Size of each separate print on one side, in square centimetres. A chest logo and a line at the hem are two. */
export function printsOn(layers: Layer[]): number[] {
  const boxes = layers.map(boxOf);
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i]!, boxes[j]!];
      if (!overlaps(a, b, -GAP)) continue;
      const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
      boxes[i] = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
      boxes.splice(j, 1);
      // The joined box may now reach others, so look again from the start.
      i = -1;
      break;
    }
  return boxes.map((b) => (b.w * b.h) / 100);
}

/** Price class of each printed side, from everything printed on it together. */
export function printSizes(design: Design): PrintSize[] {
  return [design.front, design.back].filter((side) => side.length).map((side) => {
    const total = printsOn(side).reduce((sum, n) => sum + n, 0) - 0.01;
    return total <= SMALL_PRINT_CM2 ? "small" : total <= LARGE_PRINT_CM2 ? "large" : "full";
  });
}

/** Whether a print is bigger than the method's machine can do in one go. */
export const tooBigFor = (method: PrintMethod, design: Design) =>
  !!method.max && [design.front, design.back].some((side) => printsOn(side).some((n) => n > method.max! + 0.01));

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
