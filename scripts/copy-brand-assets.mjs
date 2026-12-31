// brand/assets is the single source for approved artwork; the site serves a copy.
import { cpSync, rmSync } from "node:fs";

rmSync("public/brand", { recursive: true, force: true });
cpSync("brand/assets", "public/brand", {
  recursive: true,
  filter: (src) => !src.endsWith(".md"),
});

// Large tools that only load when someone needs them. They stay out of the page's own code.
rmSync("public/vendor", { recursive: true, force: true });
const copy = (from, to, files) => files.forEach((f) => cpSync(`node_modules/${from}/${f}`, `public/vendor/${to}/${f.split("/").at(-1)}`));
copy("onnxruntime-web/dist", "ort", ["ort.wasm.min.js", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]);
// The legacy build also runs on phones that are a few years old.
copy("pdfjs-dist", "pdf", ["legacy/build/pdf.min.mjs", "legacy/build/pdf.worker.min.mjs", "wasm/openjpeg.wasm", "wasm/jbig2.wasm", "wasm/qcms_bg.wasm"]);
