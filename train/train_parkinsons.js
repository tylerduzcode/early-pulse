// Parkinson's voice model on the Oxford dataset (195 recordings from 31 people, 23 with Parkinson's).
// Each person has ~6 recordings, so every test holds out whole PEOPLE (leave-one-person-out); otherwise the model
// would just recognise voices it already heard. Compares all 22 published features with the subset the app can
// measure itself from a recording (pitch, jitter, shimmer, harmonics-to-noise).
// Usage: node train/train_parkinsons.js        -> writes parkinsons-model.json
const fs = require("fs"), path = require("path");
const txt = fs.readFileSync(path.join(__dirname, "..", "data", "parkinsons_raw", "parkinsons.data"), "utf8").trim().split(/\r?\n/);
const head = txt[0].split(",");
const rows = txt.slice(1).map(l => { const v = l.split(","); const o = { name: v[0], person: v[0].split("_").slice(0, 3).join("_") }; head.slice(1).forEach((h, i) => o[h] = +v[i + 1]); return o; });

// Features the app can compute from a sustained "ahhh" (see src/voice.js); skewed ones are log-transformed
const APP = { "MDVP:Fo(Hz)": "lin", "MDVP:Fhi(Hz)": "log", "MDVP:Flo(Hz)": "lin", "MDVP:Jitter(%)": "log", "MDVP:RAP": "log", "MDVP:PPQ": "log",
  "MDVP:Shimmer": "log", "Shimmer:APQ3": "log", "Shimmer:APQ5": "log", "MDVP:APQ": "log", "NHR": "log", "HNR": "lin" };
const ALL = Object.fromEntries(head.slice(1).filter(h => h !== "status").map(h => [h, APP[h] || (/Jitter|Shimmer|NHR|APQ|RAP|PPQ|DDP|DDA/.test(h) ? "log" : "lin")]));
const tf = (v, t) => t === "log" ? Math.log(Math.max(v, 1e-6)) : v;

function fit(train, feats, l2 = 0.05, iters = 3000, lr = 0.2) {
  const keys = Object.keys(feats);
  const stats = keys.map(k => { const v = train.map(r => tf(r[k], feats[k])); const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return { k, t: feats[k], mean: m, sd: s }; });
  const X = train.map(r => stats.map(c => (tf(r[c.k], c.t) - c.mean) / c.sd)), y = train.map(r => r.status);
  // Weight classes equally (there are 3x more Parkinson's recordings than healthy ones)
  const nPos = y.filter(Boolean).length, wPos = train.length / (2 * nPos), wNeg = train.length / (2 * (train.length - nPos));
  const w = new Float64Array(keys.length); let b = 0;
  for (let it = 0; it < iters; it++) {
    const g = new Float64Array(keys.length); let gb = 0;
    X.forEach((x, i) => { let z = b; for (let j = 0; j < x.length; j++) z += w[j] * x[j]; const e = (1 / (1 + Math.exp(-z)) - y[i]) * (y[i] ? wPos : wNeg); gb += e; for (let j = 0; j < x.length; j++) g[j] += e * x[j]; });
    for (let j = 0; j < w.length; j++) w[j] -= lr * (g[j] / X.length + l2 * w[j]); b -= lr * gb / X.length;
  }
  stats.forEach((c, j) => c.w = w[j]);
  return { cols: stats, b };
}
const predict = (m, r) => { let z = m.b; m.cols.forEach(c => z += c.w * (tf(r[c.k], c.t) - c.mean) / c.sd); return 1 / (1 + Math.exp(-z)); };

function loso(feats) {
  const people = [...new Set(rows.map(r => r.person))];
  let tp = 0, tn = 0, fp = 0, fn = 0; const perPerson = [];
  for (const p of people) {
    const m = fit(rows.filter(r => r.person !== p), feats), test = rows.filter(r => r.person === p);
    test.forEach(r => { const h = predict(m, r) >= 0.5; if (h && r.status) tp++; else if (h) fp++; else if (r.status) fn++; else tn++; });
    const avg = test.reduce((a, r) => a + predict(m, r), 0) / test.length;
    perPerson.push((avg >= 0.5) === !!test[0].status);
  }
  return { recAcc: (tp + tn) / rows.length, sens: tp / (tp + fn), spec: tn / (tn + fp), personAcc: perPerson.filter(Boolean).length / people.length, nPeople: people.length };
}

const pc = v => (v * 100).toFixed(0) + "%";
const healthyShare = rows.filter(r => !r.status).length / rows.length;
console.log(`${rows.length} recordings, ${new Set(rows.map(r => r.person)).size} people. Always guessing "Parkinson's" scores ${pc(1 - healthyShare)} but catches 0% of healthy people.\n`);
const res = {};
for (const [name, feats] of [["all 22 published features", ALL], ["12 features the app can measure", APP]]) {
  const r = loso(feats); res[name] = r;
  console.log(`${name.padEnd(34)} recordings ${pc(r.recAcc)} | people ${pc(r.personAcc)} of ${r.nPeople} | Parkinson's caught ${pc(r.sens)} | healthy cleared ${pc(r.spec)}`);
}
const final = fit(rows, APP);
const out = { source: "Oxford Parkinson's Disease Detection Dataset (Little et al. 2008), 195 recordings from 31 people",
  evaluation: "leave-one-person-out", appFeatures: res["12 features the app can measure"], allFeatures: res["all 22 published features"],
  cols: final.cols.map(({ k, t, mean, sd, w }) => ({ k, t, mean, sd, w })), b: final.b };
fs.writeFileSync(path.join(__dirname, "..", "parkinsons-model.json"), JSON.stringify(out, null, 1));
console.log("\nweights:", final.cols.map(c => `${c.k} ${c.w.toFixed(2)}`).join(", "));
