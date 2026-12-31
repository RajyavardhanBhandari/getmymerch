import { newId, type Artwork } from "./design";
import { MAX_FILE_BYTES, fileType } from "./file-type";
import { readPdf } from "./pdf";
import { backdropOf, edgeWidths, sharpness } from "./pixels";
import { UploadError } from "./upload-error";

// Uploaded files are untrusted. They are only ever drawn through <img>, SVG <image>
// or a canvas, where scripts inside an SVG cannot run. PDFs are drawn by PDF.js (lib/pdf.ts).

export const ACCEPTED = "image/png,image/jpeg,image/webp,image/svg+xml,application/pdf,.ai";
const SCREEN_SIZE = 1200;

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new UploadError("That file could not be opened. Export it again as PNG or JPG."));
    img.src = src;
  });

export function canvasOf(img: CanvasImageSource, w: number, h: number, paper?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  if (paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

/** The reduced picture shown on screen. */
export function screenCopy(img: CanvasImageSource, w: number, h: number, type: string, enlarge = false) {
  const fit = SCREEN_SIZE / Math.max(w, h);
  const scale = enlarge ? fit : Math.min(1, fit);
  const { canvas } = canvasOf(img, w * scale, h * scale);
  return type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL("image/png");
}

/** Looks at up to nine pieces of the picture at its real size, where enlarging and blur show. */
function sharpnessOf(img: HTMLImageElement) {
  const [w, h] = [img.naturalWidth, img.naturalHeight];
  const size = 360;
  const starts = (length: number) => (length <= size ? [0] : length <= size * 3 ? Array.from({ length: Math.ceil(length / size) }, (_, i) => Math.min(i * size, length - size)) : [0.15, 0.5, 0.85].map((k) => Math.round((length - size) * k)));
  const widths: number[] = [];
  for (const y of starts(h))
    for (const x of starts(w)) {
      const [tw, th] = [Math.min(size, w), Math.min(size, h)];
      const canvas = document.createElement("canvas");
      canvas.width = tw;
      canvas.height = th;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, tw, th);
      ctx.drawImage(img, x, y, tw, th, 0, 0, tw, th);
      const px = ctx.getImageData(0, 0, tw, th).data;
      const gray = Float32Array.from({ length: tw * th }, (_, p) => px[p * 4]! * 0.299 + px[p * 4 + 1]! * 0.587 + px[p * 4 + 2]! * 0.114);
      for (const width of edgeWidths(gray, tw, th)) widths.push(width);
    }
  return sharpness(widths);
}

/** Notes what is behind the artwork, and clears a white background straight away. */
async function withBackdrop(artwork: Artwork): Promise<Artwork> {
  const img = await loadImage(artwork.src);
  const { canvas, ctx } = canvasOf(img, img.naturalWidth, img.naturalHeight);
  const backdrop = backdropOf(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  return { ...artwork, backdrop, ...(backdrop === "white" && { srcNoBg: await removeBackground(artwork.src) }) };
}

export async function readArtwork(file: File): Promise<Artwork> {
  if (file.size > MAX_FILE_BYTES) throw new UploadError("That file is over 25 MB. Try a smaller export.");
  const type = fileType(new Uint8Array(await file.slice(0, 1024).arrayBuffer()), file.name);
  if (!type) throw new UploadError("Use a PNG, JPG, WebP, SVG or PDF file.");
  const about = { id: newId(), name: file.name };
  if (type === "application/pdf") {
    const { canvas, ...pdf } = await readPdf(file, SCREEN_SIZE);
    return withBackdrop({ ...about, src: canvas.toDataURL("image/png"), ...pdf });
  }
  const url = URL.createObjectURL(new Blob([file], { type }));
  try {
    const img = await loadImage(url);
    const vector = type === "image/svg+xml";
    const w = img.naturalWidth || 1000;
    const h = img.naturalHeight || 1000;
    const sharp = vector ? 1 : sharpnessOf(img);
    return await withBackdrop({ ...about, src: screenCopy(img, w, h, type, vector), w, h, vector, ...(sharp < 1 && { sharp }) });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Clears a plain background by spreading inward from the edges, so matching colours inside the logo stay. */
export async function removeBackground(src: string): Promise<string> {
  const img = await loadImage(src);
  const { canvas, ctx } = canvasOf(img, img.naturalWidth, img.naturalHeight);
  const { width: w, height: h } = canvas;
  const image = ctx.getImageData(0, 0, w, h);
  const px = image.data;
  const corners = [0, w - 1, (h - 1) * w, h * w - 1].map((i) => i * 4);
  // Already transparent at the edges, so there is no background to clear.
  if (corners.filter((i) => px[i + 3]! < 20).length > 1) return src;
  const bg = [0, 1, 2].map((c) => corners.map((i) => px[i + c]!).sort((a, b) => a - b)[1]!);
  const distance = (i: number) =>
    Math.max(Math.abs(px[i]! - bg[0]!), Math.abs(px[i + 1]! - bg[1]!), Math.abs(px[i + 2]! - bg[2]!));
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const visit = (p: number) => {
    if (seen[p]) return;
    seen[p] = 1;
    const d = distance(p * 4);
    if (d > 70) return;
    if (d <= 34) {
      px[p * 4 + 3] = 0;
      stack.push(p);
    } else {
      // Edge pixels blend the logo with its background; fade them instead of leaving a halo.
      px[p * 4 + 3] = Math.min(px[p * 4 + 3]!, Math.round(((d - 34) / 36) * 255));
    }
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}
