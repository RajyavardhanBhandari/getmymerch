import type { PrintArea } from "./catalog.ts";
import { fitLayers, newId, type Layer } from "./design";
import { getShape } from "./shapes";
import { textBox } from "./text";

// Starting points people can edit. Positions are in a 100-unit square and the whole
// group is then fitted to the print area of the chosen product.

type Piece =
  | { text: string; font: string; x: number; y: number; w: number; color?: string; curve?: number; outline?: string }
  | { shape: string; x: number; y: number; w: number; color: string; filled?: boolean };

/** `wide` suits caps, mugs, pens and badges; the rest suit clothing and bags. */
export type Template = { id: string; name: string; wide?: boolean; pieces: Piece[] };

const ORANGE = "#FF6B35";
const BLUE = "#2563EB";
const YELLOW = "#F4B400";

export const TEMPLATES: Template[] = [
  { id: "batch", name: "Class or batch", pieces: [
    { text: "BATCH OF", font: "anton", x: 50, y: 18, w: 60 },
    { text: "2027", font: "anton", x: 50, y: 52, w: 92, color: ORANGE },
    { shape: "line", x: 50, y: 79, w: 92, color: ORANGE },
    { text: "Your college name", font: "space", x: 50, y: 89, w: 80 },
  ] },
  { id: "club", name: "Club badge", pieces: [
    { text: "SUNDAY RUN CLUB", font: "archivo", x: 50, y: 24, w: 94, curve: 150 },
    { shape: "mountain", x: 50, y: 52, w: 34, color: ORANGE, filled: true },
    { text: "Pune, since 2024", font: "space", x: 50, y: 82, w: 62 },
  ] },
  { id: "cafe", name: "Café or shop", pieces: [
    { shape: "coffee", x: 50, y: 18, w: 26, color: ORANGE },
    { text: "Café Monsoon", font: "lobster", x: 50, y: 51, w: 96 },
    { text: "filter coffee and good company", font: "inter", x: 50, y: 74, w: 84 },
  ] },
  { id: "crew", name: "Event crew", pieces: [
    { shape: "ribbon", x: 50, y: 28, w: 96, color: ORANGE },
    { text: "EVENT CREW", font: "archivo", x: 50, y: 28, w: 72, color: "#111111" },
    { text: "Ask me anything", font: "marker", x: 50, y: 60, w: 74 },
  ] },
  { id: "jersey", name: "Name and number", pieces: [
    { text: "KAVYA", font: "bebas", x: 50, y: 14, w: 58 },
    { text: "07", font: "anton", x: 50, y: 60, w: 78 },
  ] },
  { id: "startup", name: "Start-up line", pieces: [
    { text: "chai first,\ncode later", font: "space", x: 50, y: 42, w: 96 },
    { shape: "zap", x: 12, y: 80, w: 14, color: YELLOW, filled: true },
  ] },
  { id: "bold", name: "Outlined word", pieces: [
    { text: "LOUD", font: "anton", x: 50, y: 40, w: 90, color: YELLOW, outline: "#111111" },
    { text: "but make it kind", font: "caveat", x: 50, y: 82, w: 72 },
  ] },
  { id: "hindi", name: "Hindi line", pieces: [
    { text: "हम साथ\nसाथ हैं", font: "baloo", x: 50, y: 45, w: 92, color: ORANGE },
    { shape: "heart", x: 50, y: 92, w: 14, color: "#D62839", filled: true },
  ] },
  { id: "brand", name: "Small brand mark", wide: true, pieces: [
    { shape: "zap", x: 10, y: 50, w: 17, color: ORANGE, filled: true },
    { text: "yourbrand", font: "space", x: 60, y: 50, w: 78 },
  ] },
  { id: "name", name: "Name and role", wide: true, pieces: [
    { text: "Aarav Mehta", font: "space", x: 50, y: 42, w: 90 },
    { text: "Store manager", font: "inter", x: 50, y: 60, w: 58, color: BLUE },
  ] },
  { id: "signature", name: "Signature", wide: true, pieces: [
    { text: "Meera Iyer", font: "pacifico", x: 50, y: 50, w: 92 },
  ] },
];

/** Templates in the order that suits a print area. */
export const templatesFor = (area: PrintArea) => {
  const wide = area.w / area.h > 1.6 || area.h < 100;
  return [...TEMPLATES].sort((a, b) => Number(!!b.wide === wide) - Number(!!a.wide === wide));
};

export async function buildTemplate(template: Template, area?: PrintArea): Promise<Layer[]> {
  const layers = await Promise.all(template.pieces.map(async (p): Promise<Layer> => {
    const at = { id: newId(), x: p.x, y: p.y, w: p.w, rotation: 0 };
    if ("shape" in p) return { ...at, h: p.w / getShape(p.shape).aspect, type: "shape", shape: p.shape, color: p.color, filled: p.filled };
    const { aspect, run } = await textBox(p.text, p.font, p.curve);
    return { ...at, h: p.w / aspect, type: "text", text: p.text, font: p.font, color: p.color ?? "auto", outline: p.outline, curve: p.curve, run };
  }));
  return area ? fitLayers(layers, area) : layers;
}
