// Decodes every chest X-ray (JPEG or PNG, detected from the file's bytes), shrinks it to 64x64 grayscale with
// LungNet's own toGray64, and saves one compact file per split: data/lung_cache/{train,val,test}.bin
// Format: [count:uint32][then per image: label:uint8, 4096 pixel bytes]
// Usage: node train/preprocess_lung.js
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs"), path = require("path"), os = require("os");
const LUNG = require("../lungnet.js");
const ROOT = path.join(__dirname, "..", "data", "lung_raw", "Lung Disease Dataset");
const OUT = path.join(__dirname, "..", "data", "lung_cache");

function decode(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) { const png = require("pngjs").PNG.sync.read(buf); return { px: png.data, w: png.width, h: png.height, ch: 4 }; }
  if (buf[0] === 0xff && buf[1] === 0xd8) { const j = require("jpeg-js").decode(buf, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 2048 }); return { px: j.data, w: j.width, h: j.height, ch: 4 }; }
  throw new Error("unknown image format");
}

if (isMainThread) {
  fs.mkdirSync(OUT, { recursive: true });
  (async () => {
    for (const split of ["train", "val", "test"]) {
      const items = [];
      LUNG.FOLDERS.forEach((folder, label) => {
        const dir = path.join(ROOT, split, folder);
        for (const f of fs.readdirSync(dir).sort()) items.push({ file: path.join(dir, f), label });
      });
      const W = Math.max(1, os.cpus().length - 2), chunks = Array.from({ length: W }, (_, k) => items.filter((_, i) => i % W === k));
      const t = Date.now();
      const parts = await Promise.all(chunks.map(c => new Promise((res, rej) => {
        const w = new Worker(__filename, { workerData: c }); w.on("message", res); w.on("error", rej);
      })));
      const ok = parts.flatMap(p => p.ok), bad = parts.flatMap(p => p.bad);
      const buf = Buffer.alloc(4 + ok.length * 4097); buf.writeUInt32LE(ok.length, 0);
      ok.forEach((r, i) => { buf[4 + i * 4097] = r.label; Buffer.from(r.px).copy(buf, 4 + i * 4097 + 1); });
      fs.writeFileSync(path.join(OUT, split + ".bin"), buf);
      const counts = LUNG.CLASSES.map((c, k) => `${c} ${ok.filter(r => r.label === k).length}`).join(", ");
      console.log(`${split}: ${ok.length} images in ${((Date.now() - t) / 1000).toFixed(1)}s (${counts})${bad.length ? `; skipped ${bad.length} unreadable: ${bad.slice(0, 3).join(" | ")}` : ""}`);
    }
  })();
} else {
  const ok = [], bad = [];
  for (const { file, label } of workerData) {
    try { const im = decode(fs.readFileSync(file)); ok.push({ label, px: LUNG.toGray64(im.px, im.w, im.h, im.ch) }); }
    catch (e) { bad.push(path.basename(file) + ": " + e.message); }
  }
  parentPort.postMessage({ ok, bad });
}
