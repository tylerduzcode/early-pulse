// Trains LungNet on the preprocessed X-rays using every CPU core (data-parallel workers sharing memory).
// Keeps the weights with the best validation accuracy, then reports accuracy on the untouched test set.
// Writes lung-model.bin (weights) and lung-model.json (classes, metrics, confusion matrix).
// Usage: node train/train_lung.js [epochs]
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs"), path = require("path"), os = require("os");
const LUNG = require("../lungnet.js");
const CACHE = path.join(__dirname, "..", "data", "lung_cache");
const S2 = LUNG.S * LUNG.S;

function load(split) {
  const b = fs.readFileSync(path.join(CACHE, split + ".bin")), n = b.readUInt32LE(0);
  const px = new SharedArrayBuffer(n * S2), lab = new SharedArrayBuffer(n);
  const P = new Uint8Array(px), Lb = new Uint8Array(lab);
  for (let i = 0; i < n; i++) { Lb[i] = b[4 + i * 4097]; P.set(b.subarray(4 + i * 4097 + 1, 4 + (i + 1) * 4097), i * S2); }
  return { n, px, lab };
}

if (isMainThread) {
  const EPOCHS = +(process.argv[2] || 22), BATCH = 64, W = Math.min(16, Math.max(1, os.cpus().length - 2));
  const data = { train: load("train"), val: load("val"), test: load("test") };
  let seed = 2026; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const Pbuf = new SharedArrayBuffer(LUNG.nParams * 4), P = new Float32Array(Pbuf);
  P.set(LUNG.initParams(rand));
  const Gbufs = Array.from({ length: W }, () => new SharedArrayBuffer(LUNG.nParams * 4));
  const workers = Array.from({ length: W }, (_, k) => new Worker(__filename, { workerData: { k, Pbuf, Gbuf: Gbufs[k], data } }));
  const call = (w, msg) => new Promise(res => { w.once("message", res); w.postMessage(msg); });

  // Adam optimizer
  const m = new Float32Array(LUNG.nParams), v = new Float32Array(LUNG.nParams), b1 = 0.9, b2 = 0.999; let t = 0;
  async function evaluate(split) {
    const n = data[split].n, idx = [...Array(n).keys()];
    const parts = await Promise.all(workers.map((w, k) => call(w, { cmd: "predict", split, idx: idx.filter(i => i % W === k) })));
    const preds = new Array(n); parts.forEach(p => p.forEach(([i, probs]) => preds[i] = probs));
    const labels = new Uint8Array(data[split].lab);
    const conf = LUNG.CLASSES.map(() => LUNG.CLASSES.map(() => 0)); let correct = 0, loss = 0;
    preds.forEach((p, i) => { const y = labels[i], h = p.indexOf(Math.max(...p)); conf[y][h]++; if (h === y) correct++; loss -= Math.log(Math.max(p[y], 1e-7)); });
    return { acc: correct / n, loss: loss / n, conf, preds };
  }

  (async () => {
    const N = data.train.n; let best = { acc: -1 }, bestP = null, lr = 1e-3;
    console.log(`Training LungNet (${LUNG.nParams.toLocaleString()} weights) on ${N} images with ${W} workers, batch ${BATCH}`);
    for (let ep = 1; ep <= EPOCHS; ep++) {
      const t0 = Date.now(), order = [...Array(N).keys()];
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      let lossSum = 0, correct = 0;
      for (let s = 0; s < N; s += BATCH) {
        const batch = order.slice(s, s + BATCH);
        const res = await Promise.all(workers.map((w, k) => call(w, { cmd: "grad", idx: batch.filter((_, i) => i % W === k), seed: Math.floor(rand() * 1e9) })));
        res.forEach(r => { lossSum += r.loss; correct += r.correct; });
        t++; const B = batch.length, bc1 = 1 - b1 ** t, bc2 = 1 - b2 ** t;
        const Gs = Gbufs.map(g => new Float32Array(g));
        for (let i = 0; i < LUNG.nParams; i++) {
          let g = 0; for (let k = 0; k < W; k++) g += Gs[k][i];
          g = g / B + 1e-4 * P[i];                              // L2 weight decay
          m[i] = b1 * m[i] + (1 - b1) * g; v[i] = b2 * v[i] + (1 - b2) * g * g;
          P[i] -= lr * (m[i] / bc1) / (Math.sqrt(v[i] / bc2) + 1e-8);
        }
      }
      const val = await evaluate("val");
      const mark = val.acc > best.acc ? " *best" : "";
      if (val.acc > best.acc) { best = { ...val, epoch: ep }; bestP = Float32Array.from(P); }
      console.log(`epoch ${String(ep).padStart(2)}  train loss ${(lossSum / N).toFixed(3)} acc ${(100 * correct / N).toFixed(1)}%  |  val loss ${val.loss.toFixed(3)} acc ${(100 * val.acc).toFixed(1)}%  (${((Date.now() - t0) / 1000).toFixed(0)}s)${mark}`);
      if (ep >= 6) lr *= 0.88;
      if (ep - best.epoch >= 6) { console.log("Validation accuracy stopped improving; stopping early."); break; }
    }
    P.set(bestP);
    const test = await evaluate("test");
    const per = LUNG.CLASSES.map((c, k) => {
      const tp = test.conf[k][k], row = test.conf[k].reduce((a, b) => a + b, 0), col = test.conf.reduce((a, r) => a + r[k], 0);
      return { cls: c, recall: tp / row, precision: tp / col, n: row };
    });
    const meta = { arch: "LungNet 64x64 gray: conv8-pool-conv16-pool-conv32-pool-dense64-dense5", S: LUNG.S, classes: LUNG.CLASSES, params: LUNG.nParams,
      trained: new Date().toISOString().slice(0, 10), bestEpoch: best.epoch, nTrain: N, nVal: data.val.n, nTest: data.test.n,
      valAccuracy: best.acc, testAccuracy: test.acc, perClass: per, confusion: test.conf };
    fs.writeFileSync(path.join(__dirname, "..", "lung-model.bin"), Buffer.from(bestP.buffer));
    fs.writeFileSync(path.join(__dirname, "..", "lung-model.json"), JSON.stringify(meta, null, 1));
    console.log(`\nBest epoch ${best.epoch}: validation ${(100 * best.acc).toFixed(1)}%  |  TEST accuracy ${(100 * test.acc).toFixed(1)}% on ${data.test.n} unseen X-rays`);
    per.forEach(p => console.log(`  ${p.cls.padEnd(20)} caught ${(100 * p.recall).toFixed(1)}%  precision ${(100 * p.precision).toFixed(1)}%  (n=${p.n})`));
    console.log("Confusion matrix (rows = true, columns = predicted):"); test.conf.forEach((r, k) => console.log("  " + LUNG.CLASSES[k].slice(0, 12).padEnd(13) + r.map(x => String(x).padStart(5)).join("")));
    workers.forEach(w => w.terminate());
  })();
} else {
  const { Pbuf, Gbuf, data } = workerData;
  const P = new Float32Array(Pbuf), G = new Float32Array(Gbuf), net = LUNG.makeNet(P), x = new Float32Array(S2);
  const D = Object.fromEntries(Object.entries(data).map(([k, d]) => [k, { px: new Uint8Array(d.px), lab: new Uint8Array(d.lab) }]));
  parentPort.on("message", msg => {
    if (msg.cmd === "grad") {
      let s = msg.seed >>> 0; const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      G.fill(0); let loss = 0, correct = 0;
      for (const i of msg.idx) {
        const bytes = D.train.px.subarray(i * S2, (i + 1) * S2), y = D.train.lab[i];
        LUNG.toInput(bytes, x, { dx: Math.round((rand() - .5) * 8), dy: Math.round((rand() - .5) * 8), gain: 0.85 + rand() * 0.3 });
        const p = net.forward(x, true, rand);
        if (p.indexOf(Math.max(...p)) === y) correct++;
        loss += net.backward(x, y, G);
      }
      parentPort.postMessage({ loss, correct });
    } else if (msg.cmd === "predict") {
      const d = D[msg.split];
      parentPort.postMessage(msg.idx.map(i => [i, Array.from(net.forward(LUNG.toInput(d.px.subarray(i * S2, (i + 1) * S2), x), false))]));
    }
  });
}
