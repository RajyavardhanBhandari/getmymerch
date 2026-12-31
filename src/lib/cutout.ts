import { asset } from "./assets";
import { newId, type Artwork } from "./design";
import { MAX_FILE_BYTES } from "./file-type";
import { canvasOf, loadImage, screenCopy } from "./images";
import { inkBox, refineMask } from "./pixels";
import { UploadError } from "./upload-error";

// Cuts the main subject out of a photo. All of it happens on the visitor's own device: the model
// is a file on our site (public/models) and the picture is never sent anywhere.

/** Side of the square picture that the model looks at. */
const LOOK = 320;
/** Phones refuse larger canvases. */
const MAX_PIXELS = 16_000_000;

let worker: Worker | undefined;

function findSubject(input: Float32Array): Promise<Float32Array> {
  worker ??= new Worker(new URL(asset("/workers/cutout.js"), document.baseURI));
  const w = worker;
  return new Promise((resolve, reject) => {
    const fail = () => {
      w.terminate();
      worker = undefined;
      reject(new UploadError("The background tool could not load. Check your connection and try again."));
    };
    w.onerror = fail;
    w.onmessage = ({ data }: MessageEvent<{ mask?: Float32Array }>) => (data.mask ? resolve(data.mask) : fail());
    w.postMessage(input, [input.buffer]);
  });
}

function modelInput(img: HTMLImageElement) {
  const { ctx } = canvasOf(img, LOOK, LOOK, "#ffffff");
  const px = ctx.getImageData(0, 0, LOOK, LOOK).data;
  let top = 1;
  for (let i = 0; i < px.length; i++) if (i % 4 < 3) top = Math.max(top, px[i]!);
  const out = new Float32Array(3 * LOOK * LOOK);
  // The average and spread of the pictures that the model learned from.
  [[0.485, 0.229], [0.456, 0.224], [0.406, 0.225]].forEach(([mean, spread], c) => {
    for (let p = 0; p < LOOK * LOOK; p++) out[c * LOOK * LOOK + p] = (px[p * 4 + c]! / top - mean!) / spread!;
  });
  return out;
}

/** Returns a new see-through picture, cropped to the subject, with its print file at the original's full size. */
export async function cutOut(artwork: Artwork, original: File | undefined): Promise<{ artwork: Artwork; file: File }> {
  const url = original ? URL.createObjectURL(original) : artwork.src;
  try {
    const img = await loadImage(url);
    const found = await findSubject(modelInput(img));
    let [low, high] = [Infinity, -Infinity];
    for (const v of found) { low = Math.min(low, v); high = Math.max(high, v); }

    const small = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
    const { canvas: view, ctx } = canvasOf(img, img.naturalWidth * small, img.naturalHeight * small);
    const { width: w, height: h } = view;
    const px = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    const mask = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        gray[p] = (px[p * 4]! * 0.299 + px[p * 4 + 1]! * 0.587 + px[p * 4 + 2]! * 0.114) / 255;
        // Between the four nearest answers of the model.
        const u = Math.min(LOOK - 1.001, Math.max(0, ((x + 0.5) * LOOK) / w - 0.5));
        const v = Math.min(LOOK - 1.001, Math.max(0, ((y + 0.5) * LOOK) / h - 0.5));
        const q = Math.floor(v) * LOOK + Math.floor(u);
        const [fu, fv] = [u % 1, v % 1];
        const mid = (found[q]! * (1 - fu) + found[q + 1]! * fu) * (1 - fv) + (found[q + LOOK]! * (1 - fu) + found[q + LOOK + 1]! * fu) * fv;
        mask[p] = (mid - low) / (high - low || 1);
      }
    const fine = refineMask(gray, mask, w, h);
    const kept = fine.reduce((sum, v) => sum + v, 0) / fine.length;
    const box = inkBox((p) => fine[p]! * 255, w, h);
    if (!box || high < 0.3 || kept < 0.01 || kept > 0.98) throw new UploadError("We could not find one clear subject in this picture.");

    const stencil = ctx.createImageData(w, h);
    fine.forEach((v, p) => { stencil.data[p * 4 + 3] = Math.round(v * 255); });
    ctx.putImageData(stencil, 0, 0);

    const part = { x: box.x / w, y: box.y / h, w: box.w / w, h: box.h / h };
    let size = Math.min(1, Math.sqrt(MAX_PIXELS / (img.naturalWidth * part.w * img.naturalHeight * part.h)));
    for (;;) {
      const full = document.createElement("canvas");
      full.width = Math.max(1, Math.round(img.naturalWidth * part.w * size));
      full.height = Math.max(1, Math.round(img.naturalHeight * part.h * size));
      const pen = full.getContext("2d")!;
      pen.imageSmoothingQuality = "high";
      pen.drawImage(img, part.x * img.naturalWidth, part.y * img.naturalHeight, part.w * img.naturalWidth, part.h * img.naturalHeight, 0, 0, full.width, full.height);
      pen.globalCompositeOperation = "destination-in";
      pen.drawImage(view, box.x, box.y, box.w, box.h, 0, 0, full.width, full.height);
      const blob = await new Promise<Blob | null>((done) => full.toBlob(done, "image/png"));
      if (!blob) throw new UploadError("This picture is too large to cut out on this device. Try a smaller copy.");
      if (blob.size > MAX_FILE_BYTES) { size *= 0.75; continue; }
      const file = new File([blob], `${artwork.name.replace(/\.\w+$/, "")} cut out.png`, { type: "image/png" });
      return {
        file,
        artwork: {
          id: newId(), name: file.name, src: screenCopy(full, full.width, full.height, "image/png"),
          w: full.width, h: full.height, vector: false, backdrop: "clear",
          ...(artwork.sharp && { sharp: artwork.sharp }), cutFrom: { id: artwork.id, ...part },
        },
      };
    }
  } finally {
    if (original) URL.revokeObjectURL(url);
  }
}
