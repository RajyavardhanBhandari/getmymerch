import type { PrintArea } from "./catalog";
import { arcOf, surfaceOf, type Layer, type TextLayer } from "./design";
import { getFont } from "./fonts";

let ctx: CanvasRenderingContext2D | null = null;

/** Width divided by height of a block of text, once its font has loaded. */
export async function textAspect(text: string, fontId: string) {
  const font = getFont(fontId);
  const css = `${font.weight} 100px ${font.family}`;
  await document.fonts.load(css, text || "A").catch(() => []);
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return 4;
  ctx.font = css;
  const lines = text.split("\n");
  const width = Math.max(20, ...lines.map((line) => ctx!.measureText(line).width));
  return width / (lines.length * 100 * font.line);
}

/** Length of one line of text divided by its letter size. */
export async function textRun(text: string, fontId: string) {
  return (await textAspect(text.replace(/\s*\n\s*/g, " "), fontId)) * getFont(fontId).line;
}

/** Width divided by height of a text layer, straight or curved. */
export async function textBox(text: string, fontId: string, curve = 0) {
  if (!curve) return { aspect: await textAspect(text, fontId), run: undefined };
  const run = await textRun(text, fontId);
  const { w, h } = arcOf(run, curve);
  return { aspect: w / h, run };
}

/** The same layer with other words at the same letter size, made smaller only if they would not fit. */
export function withWords(layer: TextLayer, words: string, area: PrintArea): TextLayer {
  const font = getFont(layer.font);
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return { ...layer, text: words };
  ctx.font = `${font.weight} 100px ${font.family}`;
  const run = Math.max(0.2, ctx.measureText(words).width / 100);
  const oldLines = layer.text.split("\n").length;
  const curve = layer.curve && layer.run ? layer.curve : 0;
  const size = curve ? layer.h / arcOf(layer.run!, curve).h : layer.h / (oldLines * font.line);
  const box = curve ? arcOf(run, curve) : { w: run, h: font.line };
  const s = surfaceOf(area);
  const room = 2 * Math.min(layer.x - s.x, s.x + s.w - layer.x);
  const k = Math.min(size, room / box.w);
  return { ...layer, text: words, run: curve ? run : undefined, w: box.w * k, h: box.h * k };
}

export const layersWithName = (layers: Layer[], layerId: string | undefined, name: string | undefined, area: PrintArea) =>
  layerId && name?.trim() ? layers.map((l) => (l.id === layerId && l.type === "text" ? withWords(l, name.trim(), area) : l)) : layers;
