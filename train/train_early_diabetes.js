// Symptom-based diabetes model on the Early Stage Diabetes Risk Prediction dataset (520 people, questionnaire
// answers collected at Sylhet Diabetes Hospital, Bangladesh). Logistic regression with 10-fold CV and a held-out
// 20% test set. Usage: node train/train_early_diabetes.js -> early-diabetes-model.json
const fs = require("fs"), path = require("path");
const file = path.join(__dirname, "..", "data", "more_raw", "early+stage+diabetes+risk+prediction+dataset", "diabetes_data_upload.csv");
const lines = fs.readFileSync(file, "utf8").trim().split(/\r?\n/), head = lines[0].split(",");
// App id, column name, label shown to the user
const SYM = [["urine", "Polyuria", "Peeing much more than usual"], ["thirst", "Polydipsia", "Very thirsty"], ["weight", "sudden weight loss", "Sudden weight loss"],
  ["weak", "weakness", "Weakness"], ["hunger", "Polyphagia", "Very hungry even after eating"], ["thrush", "Genital thrush", "Genital yeast infection"],
  ["vision", "visual blurring", "Blurry vision"], ["itch", "Itching", "Itching"], ["irritable", "Irritability", "Irritable"],
  ["sores", "delayed healing", "Cuts or sores heal slowly"], ["paresis", "partial paresis", "Weakness in part of the body (e.g. legs)"],
  ["stiff", "muscle stiffness", "Muscle stiffness"], ["hairloss", "Alopecia", "Hair loss"], ["obese", "Obesity", "Obese (BMI 30+)"]];
const rows = lines.slice(1).map(l => { const v = l.split(","), o = {}; head.forEach((h, i) => o[h] = v[i].trim()); return o; })
  .map(o => ({ age: +o.Age, male: o.Gender === "Male" ? 1 : 0, y: o.class === "Positive" ? 1 : 0, ...Object.fromEntries(SYM.map(([id, col]) => [id, o[col] === "Yes" ? 1 : 0])) }));
// Sex is left out: in this sample women were far more likely to be diabetic, a quirk of who was recruited, not biology
const FEATS = ["age", ...SYM.map(s => s[0])];

let seed = 5; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fit(train, l2 = 0.01) {
  const stats = FEATS.map(f => { const v = train.map(r => r[f]); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { f, mean: m, sd: s, w: 0 }; });
  const X = train.map(r => stats.map(c => (r[c.f] - c.mean) / c.sd)), y = train.map(r => r.y);
  let b = 0;
  for (let it = 0; it < 3000; it++) {
    const g = new Float64Array(FEATS.length); let gb = 0;
    X.forEach((x, i) => { let z = b; x.forEach((v, j) => z += stats[j].w * v); const e = 1 / (1 + Math.exp(-z)) - y[i]; gb += e; x.forEach((v, j) => g[j] += e * v); });
    stats.forEach((c, j) => c.w -= 0.3 * (g[j] / X.length + l2 * c.w)); b -= 0.3 * gb / X.length;
  }
  return { cols: stats, b };
}
const predict = (m, r) => { let z = m.b; m.cols.forEach(c => z += c.w * (r[c.f] - c.mean) / c.sd); return 1 / (1 + Math.exp(-z)); };
const pos = shuffle(rows.filter(r => r.y)), neg = shuffle(rows.filter(r => !r.y)), cut = a => Math.round(a.length * .8);
const train = [...pos.slice(0, cut(pos)), ...neg.slice(0, cut(neg))], test = [...pos.slice(cut(pos)), ...neg.slice(cut(neg))];
const folds = shuffle(train); let cv = 0;
for (let k = 0; k < 10; k++) { const m = fit(folds.filter((_, i) => i % 10 !== k)); folds.filter((_, i) => i % 10 === k).forEach(r => { if ((predict(m, r) >= .5) === !!r.y) cv++; }); }
const model = fit(train);
let tp = 0, tn = 0, fp = 0, fn = 0; test.forEach(r => { const h = predict(model, r) >= .5; if (h && r.y) tp++; else if (h) fp++; else if (r.y) fn++; else tn++; });
const m = { n: rows.length, nPos: pos.length, nTrain: train.length, nTest: test.length, cvAccuracy: cv / train.length, accuracy: (tp + tn) / test.length, sensitivity: tp / (tp + fn), specificity: tn / (tn + fp) };
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`${m.n} people (${m.nPos} with diabetes). 10-fold CV ${pc(m.cvAccuracy)}. Held-out test (${m.nTest}): accuracy ${pc(m.accuracy)}, diabetes caught ${pc(m.sensitivity)}, no-diabetes cleared ${pc(m.specificity)}`);
console.log("weights:", model.cols.map(c => `${c.f} ${c.w.toFixed(2)}`).join(", "));
fs.writeFileSync(path.join(__dirname, "..", "early-diabetes-model.json"), JSON.stringify({ source: "Early Stage Diabetes Risk Prediction dataset (520 people, Sylhet Diabetes Hospital, Bangladesh)",
  metrics: m, symptoms: SYM.map(([id, , label]) => [id, label]), cols: model.cols, b: model.b }, null, 1));
