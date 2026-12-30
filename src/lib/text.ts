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
