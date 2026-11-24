// Stroke model on the Kaggle "Stroke Prediction Dataset" (5,110 people, 249 who had a stroke; source undocumented).
// Uses only real risk factors: age, sex, high blood pressure, heart disease, average glucose, BMI, smoking.
// Marital status, job type and urban/rural are left out: they mostly stand in for age and don't cause strokes.
// Logistic regression; strokes are rare (4.9%), so it reports AUC and catch rates, not plain accuracy.
// Usage: node train/train_stroke.js -> stroke-model.json
const fs = require("fs"), path = require("path");
const lines = fs.readFileSync(path.join(__dirname, "..", "data", "stroke_raw", "healthcare-dataset-stroke-data.csv"), "utf8").trim().split(/\r?\n/);
const head = lines[0].split(",");
const raw = lines.slice(1).map(l => { const v = l.split(","), o = {}; head.forEach((h, i) => o[h] = v[i]); return o; }).filter(o => o.gender !== "Other");
const SMOKE = { "never smoked": "never", "formerly smoked": "former", "smokes": "current" };   // "Unknown" -> not known
const rows = raw.map(o => ({ y: +o.stroke, age: +o.age, female: o.gender === "Female" ? 1 : 0, htn: +o.hypertension, hd: +o.heart_disease,
  logGlucose: Math.log(+o.avg_glucose_level), bmi: o.bmi === "N/A" ? null : +o.bmi,
  smoke_former: SMOKE[o.smoking_status] ? (SMOKE[o.smoking_status] === "former" ? 1 : 0) : null, smoke_current: SMOKE[o.smoking_status] ? (SMOKE[o.smoking_status] === "current" ? 1 : 0) : null }));
const FEATS = ["age", "female", "htn", "hd", "logGlucose", "bmi", "smoke_former", "smoke_current"];

let seed = 17; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fit(train, l2 = 0.01) {
  const cols = FEATS.map(f => { const v = train.map(r => r[f]).filter(x => x != null); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { f, mean: m, sd: s, w: 0 }; });
  const X = train.map(r => cols.map(c => r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)), y = train.map(r => r.y); let b = 0;
  const vw = new Float64Array(cols.length); let vb = 0;
  for (let it = 0; it < 2500; it++) { const g = new Float64Array(cols.length); let gb = 0;
    X.forEach((x, i) => { let z = b; x.forEach((v, j) => z += cols[j].w * v); const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; x.forEach((v, j) => g[j] += e * v); });
    cols.forEach((c, j) => { vw[j] = 0.9 * vw[j] - 0.3 * (g[j] / X.length + l2 * c.w); c.w += vw[j]; }); vb = 0.9 * vb - 0.3 * gb / X.length; b += vb; }
  return { cols, b };
}
const predict = (m, r) => { let z = m.b; m.cols.forEach(c => z += c.w * (r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd)); return 1 / (1 + Math.exp(-z)); };
function auc(s, y) { const p = s.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0]); let sum = 0, np = 0; p.forEach(([, l], i) => { if (l) { sum += i + 1; np++; } }); return (sum - np * (np + 1) / 2) / (np * (p.length - np)); }
const at = (ps, ys, th) => { let tp = 0, tn = 0, fp = 0, fn = 0; ps.forEach((p, i) => { const h = p >= th; if (h && ys[i]) tp++; else if (h) fp++; else if (ys[i]) fn++; else tn++; }); return { threshold: th, sensitivity: tp / (tp + fn), specificity: tn / (tn + fp), flagged: (tp + fp) / ps.length }; };

const pos = shuffle(rows.filter(r => r.y)), neg = shuffle(rows.filter(r => !r.y)), cut = a => Math.round(a.length * .8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];
const folds = shuffle(train), cvP = [], cvY = [];
for (let k = 0; k < 10; k++) { const m = fit(folds.filter((_, i) => i % 10 !== k)); folds.filter((_, i) => i % 10 === k).forEach(r => { cvP.push(predict(m, r)); cvY.push(r.y); }); }
const model = fit(train), ps = test.map(r => predict(model, r)), ys = test.map(r => r.y);
// Age alone, for comparison: how much do the other risk factors add?
const ageOnly = auc(test.map(r => r.age), ys);
const base = rows.filter(r => r.y).length / rows.length;
const metrics = { n: rows.length, nStroke: pos.length, baseRate: base, nTest: test.length, cvAUC: auc(cvP, cvY), testAUC: auc(ps, ys), ageOnlyAUC: ageOnly, atDouble: at(ps, ys, 2 * base), at20: at(ps, ys, 0.2) };
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`${metrics.n} people, ${metrics.nStroke} strokes (${pc(base)}). 10-fold CV AUC ${metrics.cvAUC.toFixed(3)}, test AUC ${metrics.testAUC.toFixed(3)} (age alone: ${ageOnly.toFixed(3)})`);
for (const a of [metrics.atDouble, metrics.at20]) console.log(`  flag at ${pc(a.threshold)}+: strokes caught ${pc(a.sensitivity)}, no-stroke cleared ${pc(a.specificity)}, ${pc(a.flagged)} of people flagged`);
console.log("weights:", model.cols.map(c => `${c.f} ${c.w.toFixed(2)}`).join(", "));
// Average model prediction by age band, so the app can compare a person with others their age
const bands = [[18, 40], [40, 50], [50, 60], [60, 70], [70, 120]].map(([lo, hi]) => { const g = rows.filter(r => r.age >= lo && r.age < hi); return { lo, hi, n: g.length, observed: g.filter(r => r.y).length / g.length, avgPred: g.reduce((a, r) => a + predict(model, r), 0) / g.length }; });
bands.forEach(b => console.log(`  age ${b.lo}-${b.hi}: ${b.n} people, ${pc(b.observed)} had a stroke, model average ${pc(b.avgPred)}`));
fs.writeFileSync(path.join(__dirname, "..", "stroke-model.json"), JSON.stringify({ source: "Kaggle Stroke Prediction Dataset (5,110 people; original source undocumented)", metrics, ageBands: bands, cols: model.cols, b: model.b }, null, 1));
