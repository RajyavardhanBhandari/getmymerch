import { asset } from "./assets";
import { inkBox } from "./pixels";
import { UploadError } from "./upload-error";

// PDF logos, read in the browser with Mozilla's PDF.js. It loads only when someone adds a PDF.

type Pdf = typeof import("pdfjs-dist");
const url = (path: `/${string}`) => new URL(asset(path), document.baseURI).href;

let tool: Promise<Pdf> | undefined;
const open = () =>
  (tool ??= (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url("/vendor/pdf/pdf.min.mjs")) as Promise<Pdf>).then((pdf) => {
    pdf.GlobalWorkerOptions.workerSrc = url("/vendor/pdf/pdf.worker.min.mjs");
    return pdf;
  }).catch(() => {
    tool = undefined;
    throw new UploadError("The PDF reader could not load. Check your connection and try again.");
  }));

const MAX_PAGES = 10;

/** Pixels for each point of the page in the coarsest large picture inside it. Null when it is all shapes and text. */
async function pictureDensity(pdf: Pdf, page: import("pdfjs-dist").PDFPageProxy, inkArea: number) {
  const { OPS, Util } = pdf;
  const list = await page.getOperatorList();
  let now = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  let least: number | null = null;
  list.fnArray.forEach((fn, i) => {
    const args = list.argsArray[i] as unknown[];
    if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) stack.push(now);
    if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) now = stack.pop() ?? now;
    if (fn === OPS.transform) now = Util.transform(now, args as number[]) as number[];
    if (fn === OPS.paintFormXObjectBegin && args[0]) now = Util.transform(now, args[0] as number[]) as number[];
    const inline = args?.[0] as { width?: number } | undefined;
    const width = fn === OPS.paintImageXObject ? (args[1] as number) : fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject ? inline?.width : undefined;
    if (!width) return;
    const across = Math.hypot(now[0]!, now[1]!);
    if (across * Math.hypot(now[2]!, now[3]!) < inkArea * 0.1) return;
    least = Math.min(least ?? Infinity, width / across);
  });
  return least as number | null;
}

/** Draws the first page that has something on it, without the empty paper around it. */
export async function readPdf(file: File, screenSize: number) {
  const pdf = await open();
  const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: url("/vendor/pdf/") });
  try {
    const doc = await task.promise;
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PAGES); n++) {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const draw = async (scale: number, x = 0, y = 0, w = base.width * scale, h = base.height * scale) => {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w));
        canvas.height = Math.max(1, Math.round(h));
        const viewport = page.getViewport({ scale, offsetX: -x, offsetY: -y });
        // Given its own context, PDF.js keeps the paper see-through.
        await page.render({ canvas: null, canvasContext: canvas.getContext("2d")!, viewport, background: "rgba(0,0,0,0)" }).promise;
        return canvas;
      };
      const look = 1000 / Math.max(base.width, base.height);
      const rough = await draw(look);
      const px = rough.getContext("2d")!.getImageData(0, 0, rough.width, rough.height).data;
      const ink = inkBox((p) => px[p * 4 + 3]!, rough.width, rough.height);
      if (!ink) continue;
      const box = { x: ink.x / look, y: ink.y / look, w: ink.w / look, h: ink.h / look };
      const scale = screenSize / Math.max(box.w, box.h);
      const canvas = await draw(scale, box.x * scale, box.y * scale, box.w * scale, box.h * scale);
      const density = await pictureDensity(pdf, page, box.w * box.h);
      const k = density ?? 1000 / Math.max(box.w, box.h);
      return { canvas, w: Math.round(box.w * k), h: Math.round(box.h * k), vector: density === null, page: n, pages: doc.numPages };
    }
    throw new UploadError("That PDF looks empty. Export the page with your logo again.");
  } catch (e) {
    if (e instanceof UploadError) throw e;
    if ((e as Error).name === "PasswordException") throw new UploadError("That PDF has a password. Save a copy without one and add it again.");
    throw new UploadError("That PDF could not be opened. Export it again, or use PNG or SVG.");
  } finally {
    void task.destroy();
  }
}
