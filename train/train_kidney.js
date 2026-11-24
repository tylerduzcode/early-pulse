// Chronic kidney disease models on the UCI CKD dataset (400 patients, Apollo Hospitals, India; 250 with CKD).
// Screening model: things a person knows without tests. Full model: adds common blood/urine results.
// Missing values ("?") count as average. Usage: node train/train_kidney.js -> kidney-model.json
const fs = require("fs"), path = require("path");
const file = path.join(__dirname, "..", "data", "more_raw", "chronic+kidney+disease", "Chronic_Kidney_Disease", "chronic_kidney_disease_full.arff");
const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
const attrs = lines.filter(l => /^@attribute/i.test(l)).map(l => l.match(/'([^']+)'/)[1]);
const data = lines.slice(lines.findIndex(l => /^@data/i.test(l)) + 1).map(l => l.trim()).filter(l => l && !l.startsWith("%"))
  .map(l => { const v = l.split(",").map(x => x.trim()); const o = {}; attrs.forEach((a, i) => o[a] = v[i] === "?" || v[i] === "" || v[i] === undefined ? null : v[i]); return o; })
  .filter(o => o.class === "ckd" || o.class === "notckd");
const yes = v => v == null ? null : (v === "yes" || v === "poor" || v === "abnormal" || v === "present") ? 1 : 0;
const numv = v => v == null || !isFinite(+v) ? null : +v;
const logv = v => v == null || !isFinite(+v) || +v <= 0 ? null : Math.log(+v);
// Feature id -> how to read it from a row
const F = {
  age: r => numv(r.age), htn: r => yes(r.htn), dm: r => yes(r.dm), cad: r => yes(r.cad), poorAppetite: r => yes(r.appet), swelling: r => yes(r.pe), anemia: r => yes(r.ane),
  creatinine: r => logv(r.sc), hemoglobin: r => numv(r.hemo), urineProtein: r => numv(r.al), urineSG: r => numv(r.sg), glucose: r => logv(r.bgr), urea: r => logv(r.bu),
};
const SETS = { screen: ["age", "htn", "dm", "cad", "poorAppetite", "swelling", "anemia"], full: ["age", "htn", "dm", "cad", "poorAppetite", "swelling", "anemia", "creatinine", "hemoglobin", "urineProtein", "urineSG", "glucose", "urea"] };
const rows = data.map(r => ({ y: r.class === "ckd" ? 1 : 0, ...Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f(r)])) }));

let seed = 3; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fit(train, feats, l2 = 0.05) {
  const cols = feats.map(f => { const v = train.map(r => r[f]).filter(x => x != null); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { f, mean: m, sd: s, w: 0 }; });
  const X = train.map(r => cols.map(c => r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)), y = train.map(r => r.y); let b = 0;
  for (let it = 0; it < 3000; it++) { const g = new Float64Array(cols.length); let gb = 0;
    X.forEach((x, i) => { let z = b; x.forEach((v, j) => z += cols[j].w * v); const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; x.forEach((v, j) => g[j] += e * v); });
    cols.forEach((c, j) => c.w -= 0.3 * (g[j] / X.length + l2 * c.w)); b -= 0.3 * gb / X.length; }
  return { cols, b };
}
const predict = (m, r) => { let z = m.b; m.cols.forEach(c => z += c.w * (r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)); return 1 / (1 + Math.exp(-z)); };
const pos = shuffle(rows.filter(r => r.y)), neg = shuffle(rows.filter(r => !r.y)), cut = a => Math.round(a.length * .8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];
const out = { source: "UCI Chronic Kidney Disease (400 patients, Apollo Hospitals, India)", n: rows.length, nCKD: pos.length, nTest: test.length };
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`${rows.length} patients (${pos.length} with CKD), test set ${test.length}`);
for (const [name, feats] of Object.entries(SETS)) {
  const folds = shuffle(train); let cv = 0;
  for (let k = 0; k < 10; k++) { const m = fit(folds.filter((_, i) => i % 10 !== k), feats); folds.filter((_, i) => i % 10 === k).forEach(r => { if ((predict(m, r) >= .5) === !!r.y) cv++; }); }
  const m = fit(train, feats); let tp = 0, tn = 0, fp = 0, fn = 0;
  test.forEach(r => { const h = predict(m, r) >= .5; if (h && r.y) tp++; else if (h) fp++; else if (r.y) fn++; else tn++; });
  const met = { cvAccuracy: cv / train.length, accuracy: (tp + tn) / test.length, sensitivity: tp / (tp + fn), specificity: tn / (tn + fp) };
  out[name] = { metrics: met, cols: m.cols, b: m.b };
  console.log(`${name.padEnd(7)} CV ${pc(met.cvAccuracy)} | test ${pc(met.accuracy)} | CKD caught ${pc(met.sensitivity)} | no-CKD cleared ${pc(met.specificity)} | ${m.cols.map(c => `${c.f} ${c.w.toFixed(2)}`).join(", ")}`);
}
fs.writeFileSync(path.join(__dirname, "..", "kidney-model.json"), JSON.stringify(out, null, 1));
