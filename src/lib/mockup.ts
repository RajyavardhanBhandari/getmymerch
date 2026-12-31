import { asset } from "./assets";
import { getColour, sidesOf, type Product } from "./catalog";
import { arcOf, inkFor, printablePath, type Artwork, type Design, type Layer, type TextLayer } from "./design";
import { getFont } from "./fonts";
import { productImage } from "./product-image";
import { getShape } from "./shapes";
import { pictureOf } from "./surfaces";

// Draws the finished design to a picture people can save or send for approval.
// It runs in the browser, so artwork never leaves the device.

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src.slice(0, 60)}`));
    img.src = src;
  });

function words(ctx: CanvasRenderingContext2D, layer: TextLayer, hex: string) {
  const font = getFont(layer.font);
  const arc = layer.curve && layer.run ? arcOf(layer.run, layer.curve) : null;
  const lines = layer.text.split("\n");
  const size = arc ? layer.h / arc.h : layer.h / (lines.length * font.line);
  ctx.font = `${font.weight} ${size}px ${font.family}`;
  ctx.textAlign = "center";
  ctx.fillStyle = layer.color === "auto" ? inkFor(hex) : layer.color;
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.09;
  if (layer.outline) ctx.strokeStyle = layer.outline;
  const put = (text: string, y: number) => {
    if (layer.outline) ctx.strokeText(text, 0, y);
    ctx.fillText(text, 0, y);
  };
  if (!arc) return lines.forEach((line, i) => put(line, -layer.h / 2 + size * ((i + 0.5) * font.line + 0.35)));
  const text = layer.text.replace(/\s*\n\s*/g, " ");
  // Whole characters, so Hindi vowel signs stay attached.
  const parts = [...new Intl.Segmenter("hi", { granularity: "grapheme" }).segment(text)].map((s) => s.segment);
  const widths = parts.map((c) => ctx.measureText(c).width);
  const r = arc.r * size;
  let at = -widths.reduce((a, b) => a + b, 0) / 2;
  const cy = arc.up ? -layer.h / 2 + arc.outer * size : layer.h / 2 - arc.outer * size;
  parts.forEach((c, i) => {
    const angle = (at + widths[i]! / 2) / r;
    at += widths[i]!;
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(arc.up ? angle : -angle);
    put(c, arc.up ? -r : r);
    ctx.restore();
  });
}

async function layerOn(ctx: CanvasRenderingContext2D, layer: Layer, hex: string, artworks: Record<string, Artwork>) {
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  if (layer.type === "text") words(ctx, layer, hex);
  else if (layer.type === "image") {
    const file = artworks[layer.artworkId];
    if (file) ctx.drawImage(await load((layer.removeBg && file.srcNoBg) || file.src), -layer.w / 2, -layer.h / 2, layer.w, layer.h);
  } else {
    const { renderToStaticMarkup } = await import("react-dom/server.browser");
    const inner = renderToStaticMarkup(getShape(layer.shape).draw(layer.color === "auto" ? inkFor(hex) : layer.color, !!layer.filled));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="800" height="800" preserveAspectRatio="none">${inner}</svg>`;
    ctx.drawImage(await load(`data:image/svg+xml,${encodeURIComponent(svg)}`), -layer.w / 2, -layer.h / 2, layer.w, layer.h);
  }
  ctx.restore();
}

export async function drawMockup(product: Product, design: Design, colour: string, artworks: Record<string, Artwork>) {
  const S = 1200;
  const printed = sidesOf(product).filter((s) => design[s].length);
  const sides = printed.length ? printed : (["front"] as const);
  const sheet = document.createElement("canvas");
  sheet.width = S * sides.length;
  sheet.height = S + 130;
  const out = sheet.getContext("2d")!;
  out.fillStyle = "#F4F4F5";
  out.fillRect(0, 0, sheet.width, sheet.height);
  const { hex, name } = getColour(product, colour);
  for (const [i, side] of sides.entries()) {
    const picture = (layer: "mask" | "shade" | "shadow") => load(productImage(product.kind, side, layer));
    const [mask, shade, shadow] = await Promise.all([picture("mask"), picture("shade"), picture("shadow")]);
    const cloth = document.createElement("canvas");
    cloth.width = cloth.height = S;
    const ctx = cloth.getContext("2d")!;
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, S, S);
    const area = product.areas[side]!;
    ctx.save();
    ctx.scale(S / 1000, S / 1000);
    ctx.translate(area.cx - (area.w * area.scale) / 2, area.top);
    ctx.scale(area.scale, area.scale);
    const printable = printablePath(area);
    if (printable) ctx.clip(new Path2D(printable), "evenodd");
    for (const layer of design[side]) await layerOn(ctx, layer, hex, artworks);
    ctx.restore();
    ctx.globalCompositeOperation = "destination-in";
    const turned = pictureOf(product.kind, side).flip;
    const place = (to: CanvasRenderingContext2D, img: CanvasImageSource, x: number, flip: boolean) => {
      to.save();
      to.translate(flip ? x + S : x, 0);
      if (flip) to.scale(-1, 1);
      to.drawImage(img, 0, 0, S, S);
      to.restore();
    };
    place(ctx, mask, 0, turned);
    place(out, shadow, i * S, turned);
    place(out, cloth, i * S, false);
    place(out, shade, i * S, turned);
  }
  const logo = await load(asset("/brand/logo/getmymerch-logo.webp")).catch(() => null);
  if (logo) out.drawImage(logo, 28, S + 6, 337, 110);
  out.fillStyle = "#5C5C66";
  out.textAlign = "right";
  out.font = `500 32px ${getFont("inter").family}`;
  out.fillText(`${product.name}, ${name.toLowerCase()}`, sheet.width - 44, S + 74);
  return new Promise<Blob>((resolve, reject) => sheet.toBlob((b) => (b ? resolve(b) : reject(new Error("No picture"))), "image/png"));
}

export const canShareFiles = () => {
  try {
    return !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] });
  } catch {
    return false;
  }
};
