import { newId, type Artwork } from "./design";

// Uploaded files are untrusted. They are only ever drawn through <img>, SVG <image>
// or a canvas, where scripts inside an SVG cannot run.

export const ACCEPTED = "image/png,image/jpeg,image/webp,image/svg+xml";
const MAX_BYTES = 25 * 1024 * 1024;
const SCREEN_SIZE = 1200;

export class UploadError extends Error {}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new UploadError("That file could not be opened. Export it again as PNG or JPG."));
    img.src = src;
  });

function canvasOf(img: HTMLImageElement, w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

/** Checks the first bytes, because a file name or browser-supplied type proves nothing. */
async function sniff(file: File) {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const starts = (...bytes: number[]) => bytes.every((b, i) => head[i] === b);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  const text = new TextDecoder().decode(head);
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return "image/webp";
  if (/<svg[\s>]/i.test(text) || (/^\s*<\?xml/i.test(text) && /\.svg$/i.test(file.name))) return "image/svg+xml";
  return null;
}

export async function readArtwork(file: File): Promise<Artwork> {
  if (file.size > MAX_BYTES) throw new UploadError("That file is over 25 MB. Try a smaller export.");
  const type = await sniff(file);
  if (!type) throw new UploadError("Use a PNG, JPG, WebP or SVG file.");
  const url = URL.createObjectURL(new Blob([file], { type }));
  try {
    const img = await loadImage(url);
    const vector = type === "image/svg+xml";
    const w = img.naturalWidth || 1000;
    const h = img.naturalHeight || 1000;
    const scale = vector ? SCREEN_SIZE / Math.max(w, h) : Math.min(1, SCREEN_SIZE / Math.max(w, h));
    const { canvas } = canvasOf(img, w * scale, h * scale);
    const src = type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL("image/png");
    return { id: newId(), name: file.name, src, w, h, vector };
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
