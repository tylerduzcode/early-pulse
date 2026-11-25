// High blood pressure model on Framingham Heart Study data ("Hypertension-risk-model-main.csv", 4,240 people).
// The label ("Risk") is essentially "reading of 140/90 or higher" (90% agreement), so using the readings would
// just relearn that rule. Instead this model estimates high blood pressure WITHOUT a reading, from age, sex, BMI,
// smoking, diabetes, cholesterol, heart rate and glucose, to tell people when to get measured.
// Usage: node train/train_bp.js -> bp-model.json
const fs = require("fs"), path = require("path");
const lines = fs.readFileSync(path.join(__dirname, "..", "data", "bp_raw", "a4", "Hypertension-risk-model-main.csv"), "utf8").trim().split(/\r?\n/);
const head = lines[0].split(",");
const num = v => v === "NA" || v === "" || v == null ? null : +v;
const rows = lines.slice(1).map(l => { const v = l.split(","), o = {}; head.forEach((h, i) => o[h] = num(v[i])); return o; })
  .map(o => ({ y: o.Risk, age: o.age, male: o.male, smoker: o.currentSmoker, cigs: o.cigsPerDay, diabetes: o.diabetes, chol: o.totChol, bmi: o.BMI, hr: o.heartRate,
    logGlucose: o.glucose == null ? null : Math.log(o.glucose) }));
const FEATS = ["age", "male", "smoker", "cigs", "diabetes", "chol", "bmi", "hr", "logGlucose"];

let seed = 21; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fit(train, l2 = 0.01) {
  const cols = FEATS.map(f => { const v = train.map(r => r[f]).filter(x => x != null); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { f, mean: m, sd: s, w: 0 }; });
  const X = train.map(r => cols.map(c => r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)), y = train.map(r => r.y); let b = 0;
  for (let it = 0; it < 3000; it++) { const g = new Float64Array(cols.length); let gb = 0;
    X.forEach((x, i) => { let z = b; x.forEach((v, j) => z += cols[j].w * v); const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; x.forEach((v, j) => g[j] += e * v); });
    cols.forEach((c, j) => c.w -= 0.3 * (g[j] / X.length + l2 * c.w)); b -= 0.3 * gb / X.length; }
  return { cols, b };
}
const predict = (m, r) => { let z = m.b; m.cols.forEach(c => z += c.w * (r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)); return 1 / (1 + Math.exp(-z)); };
function auc(s, y) { const p = s.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0]); let sum = 0, np = 0; p.forEach(([, l], i) => { if (l) { sum += i + 1; np++; } }); return (sum - np * (np + 1) / 2) / (np * (p.length - np)); }
const pos = shuffle(rows.filter(r => r.y)), neg = shuffle(rows.filter(r => !r.y)), cut = a => Math.round(a.length * .8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];
const folds = shuffle(train), cp = [], cy = [];
for (let k = 0; k < 10; k++) { const m = fit(folds.filter((_, i) => i % 10 !== k)); folds.filter((_, i) => i % 10 === k).forEach(r => { cp.push(predict(m, r)); cy.push(r.y); }); }
const model = fit(train), ps = test.map(r => predict(model, r)), ys = test.map(r => r.y);
const base = rows.filter(r => r.y).length / rows.length;
let tp = 0, tn = 0, fp = 0, fn = 0; ps.forEach((p, i) => { const h = p >= 0.5; if (h && ys[i]) tp++; else if (h) fp++; else if (ys[i]) fn++; else tn++; });
const ageAuc = auc(test.map(r => r.age), ys);
const metrics = { n: rows.length, nHigh: pos.length, baseRate: base, nTest: test.length, cvAUC: auc(cp, cy), testAUC: auc(ps, ys), ageOnlyAUC: ageAuc,
  accuracy: (tp + tn) / test.length, sensitivity: tp / (tp + fn), specificity: tn / (tn + fp) };
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`${metrics.n} people, ${pc(base)} with high BP. CV AUC ${metrics.cvAUC.toFixed(3)}, test AUC ${metrics.testAUC.toFixed(3)} (age alone ${ageAuc.toFixed(3)}). At 50%: accuracy ${pc(metrics.accuracy)}, caught ${pc(metrics.sensitivity)}, cleared ${pc(metrics.specificity)}`);
console.log("weights:", model.cols.map(c => `${c.f} ${c.w.toFixed(2)}`).join(", "));
fs.writeFileSync(path.join(__dirname, "..", "bp-model.json"), JSON.stringify({ source: "Framingham Heart Study (Kaggle 'Hypertension risk model', 4,240 people)", metrics, cols: model.cols, b: model.b }, null, 1));
