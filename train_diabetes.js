// Trains the two diabetes logistic-regression models on 100,000 patients and saves the weights to diabetes-model.json.
// Usage: node train_diabetes.js
const fs = require("fs"), DIAB = require("./diabetes.js");
const text = fs.readFileSync(__dirname + "/data/diabetes_raw/diabetes_prediction_dataset.csv", "utf8").trim().split(/\r?\n/);
const head = text[0].split(",");
const recs = text.slice(1).map(l => { const v = l.split(","), o = {}; head.forEach((h, i) => o[h] = v[i]); return DIAB.fromCSVRow(o); });

// Reproducible stratified 80/20 split
let seed = 7; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pos = shuffle(recs.filter(r => r.y)), neg = shuffle(recs.filter(r => !r.y));
const cut = a => Math.round(a.length * 0.8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];

function auc(s, y) {
  const p = s.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0]); let sum = 0, np = 0;
  p.forEach(([, l], i) => { if (l) { sum += i + 1; np++; } }); const nn = p.length - np; return (sum - np * (np + 1) / 2) / (np * nn);
}

function fit(kind) {
  const feats = DIAB.FEATURES[kind];
  const cols = feats.map(f => { const v = train.map(r => DIAB.raw(r, f)).filter(x => x !== null);
    const mean = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) || 1; return { f, mean, sd, w: 0 }; });
  const enc = r => cols.map(c => { const v = DIAB.raw(r, c.f); return v === null ? 0 : (v - c.mean) / c.sd; });
  const X = train.map(enc), y = train.map(r => r.y), n = X.length, d = cols.length;
  const w = new Float64Array(d); let b = 0;
  // Full-batch gradient descent with momentum and small L2
  const vw = new Float64Array(d); let vb = 0; const lr = 0.5, mom = 0.9, l2 = 1e-4;
  for (let it = 0; it < 600; it++) {
    const g = new Float64Array(d); let gb = 0;
    for (let i = 0; i < n; i++) { let z = b; const x = X[i]; for (let j = 0; j < d; j++) z += w[j] * x[j];
      const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; for (let j = 0; j < d; j++) g[j] += e * x[j]; }
    for (let j = 0; j < d; j++) { vw[j] = mom * vw[j] - lr * (g[j] / n + l2 * w[j]); w[j] += vw[j]; }
    vb = mom * vb - lr * gb / n; b += vb;
  }
  cols.forEach((c, j) => c.w = w[j]);
  const model = { kind, cols, b };
  // Evaluate on held-out patients
  const ps = test.map(r => DIAB.predict(model, r).p), ys = test.map(r => r.y);
  const at = th => { let tp = 0, tn = 0, fp = 0, fn = 0; ps.forEach((p, i) => { const h = p >= th; if (h && ys[i]) tp++; else if (h) fp++; else if (ys[i]) fn++; else tn++; });
    return { threshold: th, accuracy: (tp + tn) / ps.length, sensitivity: tp / (tp + fn), specificity: tn / (tn + fp), precision: tp / (tp + fp) || 0 }; };
  const base = ys.filter(Boolean).length / ys.length;
  model.metrics = { nTrain: train.length, nTest: test.length, auc: auc(ps, ys), baseRate: base, majorityAccuracy: 1 - base, at50: at(0.5), atScreen: at(0.15) };
  return model;
}

const t = Date.now();
const out = { source: "diabetes_prediction_dataset.csv (100,000 patients)", trained: new Date().toISOString().slice(0, 10), screen: fit("screen"), full: fit("full") };
fs.writeFileSync(__dirname + "/diabetes-model.json", JSON.stringify(out, null, 1));
for (const k of ["screen", "full"]) {
  const m = out[k].metrics, pc = v => (v * 100).toFixed(1) + "%";
  console.log(`\n${k.toUpperCase()} model  AUC ${m.auc.toFixed(3)}  (diabetes rate ${pc(m.baseRate)}, always-"no" accuracy ${pc(m.majorityAccuracy)})`);
  for (const a of [m.at50, m.atScreen]) console.log(`  threshold ${a.threshold}: accuracy ${pc(a.accuracy)}  sensitivity ${pc(a.sensitivity)}  specificity ${pc(a.specificity)}  precision ${pc(a.precision)}`);
  console.log("  weights:", out[k].cols.map(c => `${c.f} ${c.w.toFixed(2)}`).join(", "));
}
console.log(`\ntrained in ${((Date.now() - t) / 1000).toFixed(1)}s`);
