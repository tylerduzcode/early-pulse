// Thyroid model on the Garavan Institute data (UCI thyroid "allhypo" + "allhyper": same patients, labelled for
// underactive and overactive thyroid). 3-class softmax regression: normal / underactive / overactive.
// Trains on the .data files (2,800 patients) and tests on the separate .test files (972 patients).
// Usage: node train/train_thyroid.js -> thyroid-model.json
const fs = require("fs"), path = require("path");
const D = path.join(__dirname, "..", "data", "more_raw", "thyroid+disease");
const COLS = ["age", "sex", "on thyroxine", "query on thyroxine", "on antithyroid medication", "sick", "pregnant", "thyroid surgery", "I131 treatment", "query hypothyroid",
  "query hyperthyroid", "lithium", "goitre", "tumor", "hypopituitary", "psych", "TSH measured", "TSH", "T3 measured", "T3", "TT4 measured", "TT4", "T4U measured", "T4U", "FTI measured", "FTI", "TBG measured", "TBG", "referral source", "class"];
const CLASSES = ["Normal", "Underactive (hypothyroid)", "Overactive (hyperthyroid)"];
function load(split) {
  const parse = f => Object.fromEntries(fs.readFileSync(path.join(D, f), "utf8").trim().split(/\r?\n/).map(l => { const [rec, id] = l.split("|"); const v = rec.split(","); const o = {}; COLS.forEach((c, i) => o[c] = v[i]); return [id.trim(), o]; }));
  const hypo = parse(`allhypo.${split}`), hyper = parse(`allhyper.${split}`);
  return Object.entries(hypo).map(([id, o]) => {
    const lo = o.class.replace(/\.$/, ""), hi = (hyper[id] || {}).class?.replace(/\.$/, "") || "negative";
    let y = 0;
    if (/hypothyroid/.test(lo)) y = 1;
    if (/hyperthyroid|T3 toxic/.test(hi)) y = 2;
    if (hi === "goitre" || (y === 1 && /hyperthyroid|T3 toxic/.test(hi))) return null;    // ambiguous labels left out
    return { y, o };
  }).filter(Boolean);
}
const num = v => v === "?" || v == null ? null : +v;
const F = {
  age: o => { const a = num(o.age); return a != null && a < 110 ? a : null; }, female: o => o.sex === "F" ? 1 : o.sex === "M" ? 0 : null,
  onThyroxine: o => o["on thyroxine"] === "t" ? 1 : 0, onAntithyroid: o => o["on antithyroid medication"] === "t" ? 1 : 0,
  pregnant: o => o.pregnant === "t" ? 1 : 0, surgery: o => o["thyroid surgery"] === "t" ? 1 : 0, goitre: o => o.goitre === "t" ? 1 : 0,
  logTSH: o => { const v = num(o.TSH); return v == null ? null : Math.log(v + 0.01); }, T3: o => num(o.T3), TT4: o => num(o.TT4), FTI: o => num(o.FTI), T4U: o => num(o.T4U),
};
const prep = rows => rows.map(({ y, o }) => ({ y, ...Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f(o)])) }));
const train = prep(load("data")), test = prep(load("test")), feats = Object.keys(F);
const cols = feats.map(f => { const v = train.map(r => r[f]).filter(x => x != null); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { f, mean: m, sd: s }; });
const enc = r => cols.map(c => r[c.f] == null ? 0 : (r[c.f] - c.mean) / c.sd);
// Softmax regression, classes weighted equally (abnormal results are rare)
const K = 3, d = cols.length, W = Array.from({ length: K }, () => new Float64Array(d + 1));
const counts = [0, 1, 2].map(k => train.filter(r => r.y === k).length), cw = counts.map(c => train.length / (K * c));
const X = train.map(enc);
const prob = x => { const z = W.map(w => { let s = w[d]; for (let j = 0; j < d; j++) s += w[j] * x[j]; return s; }); const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), t = e.reduce((a, b) => a + b, 0); return e.map(v => v / t); };
for (let it = 0; it < 3000; it++) {
  const G = Array.from({ length: K }, () => new Float64Array(d + 1));
  X.forEach((x, i) => { const p = prob(x), y = train[i].y; for (let k = 0; k < K; k++) { const e = (p[k] - (k === y ? 1 : 0)) * cw[y]; G[k][d] += e; for (let j = 0; j < d; j++) G[k][j] += e * x[j]; } });
  for (let k = 0; k < K; k++) for (let j = 0; j <= d; j++) W[k][j] -= 0.3 * (G[k][j] / X.length + (j < d ? 0.002 * W[k][j] : 0));
}
const conf = CLASSES.map(() => CLASSES.map(() => 0));
test.forEach(r => { const p = prob(enc(r)); conf[r.y][p.indexOf(Math.max(...p))]++; });
const acc = conf.reduce((a, row, i) => a + row[i], 0) / test.length, recall = conf.map((row, i) => row[i] / row.reduce((a, b) => a + b, 0));
const pc = v => (v * 100).toFixed(1) + "%";
console.log(`train ${train.length} (${counts.join("/")}), test ${test.length}. Test accuracy ${pc(acc)}. Caught: ${CLASSES.map((c, i) => `${c} ${pc(recall[i])}`).join(", ")}`);
console.log("confusion (rows true):", JSON.stringify(conf));
fs.writeFileSync(path.join(__dirname, "..", "thyroid-model.json"), JSON.stringify({ source: "Garavan Institute thyroid records (UCI thyroid disease, allhypo + allhyper), 1987",
  classes: CLASSES, nTrain: train.length, nTest: test.length, trainCounts: counts, accuracy: acc, recall, confusion: conf,
  cols: cols.map((c, j) => ({ ...c, w: W.map(w => w[j]) })), b: W.map(w => w[d]) }, null, 1));
