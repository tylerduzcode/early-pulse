// Runs Early Pulse's real page code (from early-pulse.html) on 50 random simulated patients.
// About half are randomly given a heart problem with matching vitals and symptoms; the rest are healthy.
// Usage: node test_app.js [seed]
const fs = require("fs"), vm = require("vm");
const html = fs.readFileSync(__dirname + "/early-pulse.html", "utf8");
const csv = fs.readFileSync(__dirname + "/data/heart-combined.csv", "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

// Minimal fake browser so the page script can load outside a browser
const el = () => ({ value: "", checked: false, innerHTML: "", textContent: "", className: "", dataset: {},
  min: "", max: "", addEventListener() {}, setAttribute() {}, removeAttribute() {}, closest() { return null; } });
const els = {};
const ctx = vm.createContext({
  document: { getElementById: id => (els[id] ||= el()), querySelectorAll: () => [] },
  location: { hash: "" }, window: { addEventListener() {}, scrollTo() {} },
  fetch: () => new Promise(() => {}), setTimeout, console, Math, Date, JSON, encodeURIComponent,
});
scripts.forEach(s => vm.runInContext(s, ctx));

// ---- Random patient generator ----
let seed = +(process.argv[2] || 2026);
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ri = (a, b) => Math.round(a + rand() * (b - a));
const rf = (a, b, d = 1) => +(a + rand() * (b - a)).toFixed(d);
const pick = a => a[Math.floor(rand() * a.length)];
const chance = p => rand() < p;

const PROBLEMS = ["heart attack", "silent heart attack", "angina / CAD", "atrial fibrillation", "heart failure", "hypertensive crisis"];
// What the app should do for each: minimum alert level and the condition id we hope ranks near the top
const EXPECT = {
  "healthy": { alert: "none", cond: "well" },
  "heart attack": { alert: "911", cond: "mi" },
  "silent heart attack": { alert: "today", cond: "mi" },
  "angina / CAD": { alert: "none", cond: "cad", model: true },
  "atrial fibrillation": { alert: "today", cond: "afib" },
  "heart failure": { alert: "today", cond: "hf" },
  "hypertensive crisis": { alert: "today", cond: "htn" },
};

function basePatient() {
  const r = {
    age: ri(25, 85), sex: pick(["Male", "Female"]), bmi: rf(19, 38), chol: ri(150, 290), hdl: ri(30, 80), dist: pick([3, 10, 25, 45, 70, 120]),
    ex: ri(0, 400), sleep: rf(5, 9, 1), smoke: chance(.2), diab: chance(.15), bpmed: chance(.25),
    famhx: chance(.25), fh: chance(.03), lpa: chance(.1), chr9: chance(.2),
    hr: ri(56, 84), sbp: ri(108, 138), dbp: ri(66, 88), spo2: ri(95, 99), hrv: ri(25, 70), temp: rf(97.6, 99.2),
    thalch: NaN, oldpeak: NaN, cp: "", exang: "", restecg: "", slope: "", ca: "", thal: "",
  };
  r.thalch = ri(140, 200) - Math.max(0, r.age - 40);
  return r;
}
const SYM = ["chest", "arm", "breath", "sweat", "exertion", "palp", "faint", "tired", "swell", "cough", "heartburn", "panic", "face", "numb", "headache"];

function makePatient(i) {
  const r = basePatient();
  SYM.forEach(s => r["s_" + s] = false);
  const problem = chance(.5) ? pick(PROBLEMS) : "healthy";
  const set = (...s) => s.forEach(k => r["s_" + k] = true);
  switch (problem) {
    case "healthy":
      if (chance(.2)) set(pick(["heartburn", "tired", "cough"]));   // everyday minor complaint
      break;
    case "heart attack":
      r.age = ri(45, 85); set("chest"); set(pick(["arm", "sweat", "breath"])); if (chance(.5)) set("sweat");
      r.hr = ri(85, 120); r.sbp = ri(120, 175); r.cp = pick(["typical angina", "atypical angina", ""]); r.chol = ri(200, 300); r.smoke = chance(.4);
      break;
    case "silent heart attack":   // no chest pain: fatigue/nausea, typical in women, older adults, diabetes
      r.age = ri(60, 85); r.sex = chance(.7) ? "Female" : "Male"; r.diab = chance(.6);
      set("tired", "sweat"); if (chance(.5)) set("breath"); r.hr = ri(82, 108);
      break;
    case "angina / CAD":   // stable: no symptoms right now, but stress-test and clinic results show disease
      r.age = ri(50, 78); r.sex = chance(.75) ? "Male" : "Female"; r.chol = ri(220, 320);
      r.cp = pick(["typical angina", "atypical angina"]); r.exang = "TRUE"; r.thalch = ri(100, 135);
      r.oldpeak = rf(1.2, 3.5); r.slope = pick(["flat", "downsloping"]); r.ca = String(ri(1, 3)); r.thal = "reversable defect";
      if (chance(.3)) set("exertion");
      break;
    case "atrial fibrillation":
      r.age = ri(55, 85); set("palp"); if (chance(.6)) set("tired"); if (chance(.4)) set("breath");
      r.hr = ri(110, 155); r.hrv = ri(8, 20);
      break;
    case "heart failure":
      r.age = ri(60, 88); set("breath", "swell"); if (chance(.7)) set("tired"); if (chance(.5)) set("exertion");
      r.spo2 = ri(89, 94); r.hr = ri(88, 115); r.bpmed = true;
      break;
    case "hypertensive crisis":
      r.sbp = ri(182, 215); r.dbp = ri(105, 128); if (chance(.6)) set("headache"); r.bpmed = chance(.6);
      break;
  }
  return { id: i + 1, problem, r };
}

// ---- Run the app's real functions ----
ctx.__csv = csv;
vm.runInContext("MODEL = ML.train(__csv); heartHist = [];", ctx);
const run = vm.runInContext(`(r) => {
  const t = triage(r);
  const p = MODEL.predict(toUCI(r)).p;
  const m = matchConditions(r, p);
  return { alert: t.urgent.length ? "911" : t.soon.length ? "today" : "none", reasons: [...t.urgent, ...t.soon],
           p, top: m.list.slice(0, 3).map(c => ({ id: c.id, p: c.p })) };
}`, ctx);

const LEVEL = { none: 0, today: 1, "911": 2 };
const rows = [];
for (let i = 0; i < 50; i++) {
  const pt = makePatient(i), out = run(pt.r), ex = EXPECT[pt.problem];
  const alertOK = pt.problem === "healthy" ? out.alert === "none" : LEVEL[out.alert] >= LEVEL[ex.alert];
  const rank = out.top.findIndex(c => c.id === ex.cond);
  const condOK = rank >= 0;
  const modelOK = ex.model ? out.p >= 0.5 : true;
  rows.push({ ...pt, out, alertOK, condOK, rank, modelOK, pass: alertOK && condOK && modelOK });
}

// ---- Report ----
const pct = (a, b) => b ? Math.round(100 * a / b) + "%" : "–";
const sick = rows.filter(x => x.problem !== "healthy"), well = rows.filter(x => x.problem === "healthy");
const lines = [];
lines.push(`# Early Pulse: 50 random patient test (seed ${process.argv[2] || 2026})`, "");
lines.push(`- Patients: ${rows.length} (${sick.length} with a heart problem, ${well.length} healthy)`);
lines.push(`- Passed every check: ${rows.filter(x => x.pass).length}/50`);
lines.push(`- Sick patients given the right alert level or higher: ${sick.filter(x => x.alertOK).length}/${sick.length} (${pct(sick.filter(x => x.alertOK).length, sick.length)})`);
lines.push(`- Sick patients with the true condition in the matcher's top 3: ${sick.filter(x => x.condOK).length}/${sick.length} (${pct(sick.filter(x => x.condOK).length, sick.length)})`);
lines.push(`- Healthy patients with no false alarm: ${well.filter(x => x.alertOK).length}/${well.length} (${pct(well.filter(x => x.alertOK).length, well.length)})`);
lines.push(`- Average heart-model score: sick ${pct(sick.reduce((a, x) => a + x.out.p, 0), sick.length)}, healthy ${pct(well.reduce((a, x) => a + x.out.p, 0), well.length)}`, "");
lines.push("## By problem", "", "| Problem | Patients | Right alert | Condition in top 3 | Avg model score |", "|---|---|---|---|---|");
["healthy", ...PROBLEMS].forEach(pr => {
  const g = rows.filter(x => x.problem === pr); if (!g.length) return;
  lines.push(`| ${pr} | ${g.length} | ${g.filter(x => x.alertOK).length}/${g.length} | ${g.filter(x => x.condOK).length}/${g.length} | ${pct(g.reduce((a, x) => a + x.out.p, 0), g.length)} |`);
});
lines.push("", "## Every patient", "", "| # | Problem | Age/sex | HR | BP | SpO₂ | Symptoms | Alert | Model | Matcher top 3 | Result |", "|---|---|---|---|---|---|---|---|---|---|---|");
rows.forEach(x => {
  const r = x.r, sy = SYM.filter(s => r["s_" + s]).join(", ") || "none";
  const top = x.out.top.map(c => `${c.id} ${Math.round(c.p * 100)}%`).join(", ");
  const why = x.pass ? "PASS" : "FAIL: " + [!x.alertOK && "alert", !x.condOK && "matcher", !x.modelOK && "model"].filter(Boolean).join(", ");
  lines.push(`| ${x.id} | ${x.problem} | ${r.age} ${r.sex[0]} | ${r.hr} | ${r.sbp}/${r.dbp} | ${r.spo2} | ${sy} | ${x.out.alert} | ${Math.round(x.out.p * 100)}% | ${top} | ${why} |`);
});
fs.writeFileSync(__dirname + "/test-results.md", lines.join("\n") + "\n");
console.log(lines.slice(0, 18).join("\n"));
console.log("\nFailures:");
rows.filter(x => !x.pass).forEach(x => console.log(`#${x.id} ${x.problem} alert=${x.out.alert} model=${Math.round(x.out.p * 100)}% top=${x.out.top.map(c => c.id + ":" + Math.round(c.p * 100)).join(",")} sym=${SYM.filter(s => x.r["s_" + s]).join(",")} hr=${x.r.hr} bp=${x.r.sbp}/${x.r.dbp} spo2=${x.r.spo2} | ${x.out.reasons.join(" / ")}`));
