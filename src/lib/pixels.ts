// Measurements on plain pixel data, kept apart from the browser so they can be tested.

type Box = { x: number; y: number; w: number; h: number };

/**
 * How many pixels wide the crispest edges are. A sharp file has edges of 1 or 2 pixels. A small
 * picture that was enlarged four times has edges of 5 or more, whatever its pixel count says.
 * One number for each strong edge.
 */
export function edgeWidths(gray: ArrayLike<number>, w: number, h: number): number[] {
  const widths: number[] = [];
  const line = (start: number, step: number, length: number) => {
    let i = 1;
    while (i < length) {
      const up = Math.sign(gray[start + i * step]! - gray[start + (i - 1) * step]!);
      if (!up) { i++; continue; }
      const from = i - 1;
      let steepest = 0;
      while (i < length) {
        const d = (gray[start + i * step]! - gray[start + (i - 1) * step]!) * up;
        if (d <= 0) break;
        steepest = Math.max(steepest, d);
        i++;
      }
      const contrast = Math.abs(gray[start + (i - 1) * step]! - gray[start + from * step]!);
      if (contrast >= 50) widths.push(contrast / steepest);
    }
  };
  for (let y = 0; y < h; y += 2) line(y * w, 1, w);
  for (let x = 0; x < w; x += 2) line(x, w, h);
  return widths;
}

/** Share of the pixels that carry real detail, from 1 (sharp) down to 0.1 (enlarged ten times). */
export function sharpness(widths: number[]) {
  if (widths.length < 40) return 1;
  const sorted = [...widths].sort((a, b) => a - b);
  // The background of a good photo may be soft, so only its crispest edges count.
  const crisp = sorted[Math.floor(sorted.length * 0.15)]!;
  return crisp <= 2.6 ? 1 : Math.max(0.1, Math.round((1.6 / crisp) * 100) / 100);
}

export type Backdrop = "clear" | "white" | "plain" | "busy";

/** What lies behind the artwork, judged from the outermost pixels. */
export function backdropOf(px: ArrayLike<number>, w: number, h: number): Backdrop {
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
  const clear = edge.filter((p) => px[p * 4 + 3]! < 20).length;
  if (clear > edge.length * 0.3) return "clear";
  const middle = [0, 1, 2].map((c) => edge.map((p) => px[p * 4 + c]!).sort((a, b) => a - b)[edge.length >> 1]!);
  const same = edge.filter((p) => middle.every((m, c) => Math.abs(px[p * 4 + c]! - m) <= 24)).length;
  if (same < edge.length * 0.9) return "busy";
  return Math.min(...middle) >= 238 ? "white" : "plain";
}

/** The part of a picture that is not see-through. */
export function inkBox(alpha: (p: number) => number, w: number, h: number): Box | null {
  let [left, top, right, bottom] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (alpha(y * w + x) > 12) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

/** Average of the square around every pixel, in one pass per direction. */
function blur(src: Float32Array, w: number, h: number, r: number) {
  const across = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const pass = (from: Float32Array, to: Float32Array, lines: number, length: number, next: number, step: number) => {
    for (let l = 0; l < lines; l++) {
      const at = (i: number) => from[l * next + Math.min(length - 1, Math.max(0, i)) * step]!;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        to[l * next + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
  };
  pass(src, across, h, w, w, 1);
  pass(across, out, w, h, 1, w);
  return out;
}

/**
 * Pulls a rough mask onto the real edges of the picture (a guided filter), then firms it up,
 * because half see-through pixels print badly on fabric. Both inputs run from 0 to 1.
 */
export function refineMask(gray: Float32Array, mask: Float32Array, w: number, h: number) {
  const r = Math.max(2, Math.round(Math.max(w, h) / 90));
  const times = (a: Float32Array, b: Float32Array) => a.map((v, i) => v * b[i]!);
  const mg = blur(gray, w, h, r);
  const mm = blur(mask, w, h, r);
  const cross = blur(times(gray, mask), w, h, r);
  const square = blur(times(gray, gray), w, h, r);
  const a = cross.map((v, i) => (v - mg[i]! * mm[i]!) / (square[i]! - mg[i]! ** 2 + 0.001));
  const b = mm.map((v, i) => v - a[i]! * mg[i]!);
  const ma = blur(a, w, h, r);
  const mb = blur(b, w, h, r);
  return ma.map((v, i) => Math.min(1, Math.max(0, (v * gray[i]! + mb[i]! - 0.3) / 0.4)));
}
