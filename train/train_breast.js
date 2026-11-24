// Breast biopsy model on the Wisconsin Diagnostic Breast Cancer data (569 fine-needle biopsies, 30 nucleus
// measurements each). Logistic regression; reports 10-fold cross-validation and a held-out 20% test set,
// and saves 8 held-out cases for the app's demo. Usage: node train/train_breast.js -> breast-model.json
const fs = require("fs"), path = require("path");
const NAMES = ["radius", "texture", "perimeter", "area", "smoothness", "compactness", "concavity", "concave points", "symmetry", "fractal dimension"];
const COLS = [...NAMES.map(n => "mean " + n), ...NAMES.map(n => n + " (std error)"), ...NAMES.map(n => "worst " + n)];
const rows = fs.readFileSync(path.join(__dirname, "..", "data", "breast_raw", "wdbc.data"), "utf8").trim().split(/\r?\n/)
  .map(l => { const v = l.split(","); return { id: v[0], y: v[1] === "M" ? 1 : 0, x: v.slice(2).map(Number) }; });

let seed = 11; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fit(train, l2 = 0.01, iters = 2000, lr = 0.3) {
  const d = COLS.length;
  // Sizes and areas are skewed, so use logs
  const tx = r => r.x.map(v => Math.log(v + 1e-3));
  const X0 = train.map(tx), mean = Array(d).fill(0), sd = Array(d).fill(0);
  X0.forEach(x => x.forEach((v, j) => mean[j] += v / X0.length)); X0.forEach(x => x.forEach((v, j) => sd[j] += (v - mean[j]) ** 2 / X0.length));
  for (let j = 0; j < d; j++) sd[j] = Math.sqrt(sd[j]) || 1;
  const X = X0.map(x => x.map((v, j) => (v - mean[j]) / sd[j])), y = train.map(r => r.y);
  const w = new Float64Array(d); let b = 0;
  for (let it = 0; it < iters; it++) {
    const g = new Float64Array(d); let gb = 0;
    X.forEach((x, i) => { let z = b; for (let j = 0; j < d; j++) z += w[j] * x[j]; const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; for (let j = 0; j < d; j++) g[j] += e * x[j]; });
    for (let j = 0; j < d; j++) w[j] -= lr * (g[j] / X.length + l2 * w[j]); b -= lr * gb / X.length;
  }
  return { mean, sd, w: Array.from(w), b, predict: r => { let z = b; tx(r).forEach((v, j) => z += w[j] * (v - mean[j]) / sd[j]); return 1 / (1 + Math.exp(-z)); } };
}
function score(m, test) {
  let tp = 0, tn = 0, fp = 0, fn = 0; test.forEach(r => { const h = m.predict(r) >= 0.5; if (h && r.y) tp++; else if (h) fp++; else if (r.y) fn++; else tn++; });
  return { acc: (tp + tn) / test.length, sens: tp / (tp + fn), spec: tn / (tn + fp), tp, tn, fp, fn };
}
// Stratified 80/20 split
const pos = shuffle(rows.filter(r => r.y)), neg = shuffle(rows.filter(r => !r.y)), cut = a => Math.round(a.length * .8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];
// 10-fold cross-validation on the training part
const folds = shuffle(train); let cvOk = 0;
for (let k = 0; k < 10; k++) { const te = folds.filter((_, i) => i % 10 === k), tr = folds.filter((_, i) => i % 10 !== k); const m = fit(tr); te.forEach(r => { if ((m.predict(r) >= .5) === !!r.y) cvOk++; }); }
const model = fit(train), t = score(model, test);
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`${rows.length} biopsies (${pos.length} cancer). 10-fold CV accuracy ${pc(cvOk / train.length)}. Held-out test (${test.length}): accuracy ${pc(t.acc)}, cancers caught ${pc(t.sens)} (${t.fn} missed), benign cleared ${pc(t.spec)} (${t.fp} false alarms)`);
const top = COLS.map((c, j) => [c, model.w[j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8);
console.log("strongest weights:", top.map(([c, w]) => `${c} ${w.toFixed(2)}`).join(", "));
// Demo cases: 4 cancer + 4 benign from the held-out test set, in data order (not hand-picked)
const demo = [...test.filter(r => r.y).slice(0, 4), ...test.filter(r => !r.y).slice(0, 4)].map(r => ({ id: r.id, truth: r.y ? "Cancer (malignant)" : "Benign", p: +model.predict(r).toFixed(4),
  show: { "mean radius": r.x[0], "mean texture": r.x[1], "worst area": r.x[23], "worst concave points": r.x[27], "worst smoothness": r.x[24] } }));
fs.writeFileSync(path.join(__dirname, "..", "breast-model.json"), JSON.stringify({ source: "Wisconsin Diagnostic Breast Cancer (WDBC), 569 fine-needle aspirate biopsies",
  n: rows.length, nCancer: pos.length, nTrain: train.length, nTest: test.length, cvAccuracy: cvOk / train.length, test: t,
  topWeights: top, demo }, null, 1));
