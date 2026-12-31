// Finds the main subject of a picture. It runs beside the page, so the page never freezes.
// Used by src/lib/cutout.ts.
importScripts("../vendor/ort/ort.wasm.min.js");
ort.env.wasm.wasmPaths = new URL("../vendor/ort/", self.location.href).href;
ort.env.wasm.numThreads = 1;

let session;

self.onmessage = async ({ data }) => {
  try {
    session ??= ort.InferenceSession.create(new URL("../models/u2netp.onnx", self.location.href).href);
    const model = await session;
    const out = await model.run({ [model.inputNames[0]]: new ort.Tensor("float32", data, [1, 3, 320, 320]) });
    self.postMessage({ mask: out[model.outputNames[0]].data });
  } catch (e) {
    session = undefined;
    self.postMessage({ error: String(e) });
  }
};
