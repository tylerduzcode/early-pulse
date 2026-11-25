// Scenario test for the symptom checker: realistic cases with the advice level and top match they should get.
// Levels: 0 home care, 1 appointment in a few days, 2 see a doctor today, 3 call 911.  Usage: node test_symptoms.js
const fs = require("fs"), vm = require("vm");
const html = fs.readFileSync(__dirname + "/early-pulse.html", "utf8");
const els = {}, mk = id => ({ id, value: "", min: "", max: "", checked: false, innerHTML: "", textContent: "", attrs: {}, dataset: {}, handlers: {},
  addEventListener(t, f) { (this.handlers[t] ||= []).push(f); }, setAttribute() {}, removeAttribute() {}, closest() { return null; } });
const ctx = vm.createContext({ document: { getElementById: id => (els[id] ||= mk(id)), querySelectorAll: () => [] }, location: { hash: "" }, window: { addEventListener() {}, scrollTo() {} },
  fetch: () => new Promise(() => {}), setTimeout, Math, Date, JSON, encodeURIComponent, parseFloat, isFinite, localStorage: { getItem: () => null, setItem() {} } });
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach(m => vm.runInContext(m[1], ctx));
const ids = vm.runInContext("Object.keys(SX)", ctx);

function run({ sx = [], dur = "days", sev = "moderate", temp = "", age = 35, sex = "F", preg = false, immune = false, custom = [] }) {
  ids.forEach(id => (els["sx_" + id] ||= mk("sx_" + id)).checked = sx.includes(id));
  Object.assign((els.sx_dur ||= mk()), { value: dur }); Object.assign((els.sx_sev ||= mk()), { value: sev }); Object.assign((els.sx_temp ||= mk()), { value: String(temp) });
  Object.assign((els.sx_age ||= mk()), { value: String(age) }); Object.assign((els.sx_sex ||= mk()), { value: sex });
  (els.sx_preg ||= mk()).checked = preg; (els.sx_immune ||= mk()).checked = immune; (els.sx_chronic ||= mk()).checked = false;
  vm.runInContext("sxCustom = []", ctx);
  custom.forEach(t => { els.sx_text.value = t; vm.runInContext("sxAdd()", ctx); });
  const r = vm.runInContext("(()=>{ const o=renderSx(); return { level:o.u.level, top3: sxMatch(readSx()).slice(0,3).map(m=>m.c.id), custom: sxCustom.slice(), on: readSx().on } })()", ctx);
  return { ...r, crisis: els.sxCrisis.innerHTML.includes("988"), alert: els.sxAlert.innerHTML };
}
const CASES = [
  ["Common cold", { sx: ["runnynose", "sorethroat", "cough"], sev: "mild" }, 0, "cold"],
  ["Flu", { sx: ["fever", "aches", "fatigue", "cough", "headache"] }, 1, "flu"],
  ["Heart attack (58, sweating, nausea)", { sx: ["chestpain", "coldsweat", "nausea"], age: 58, sex: "M" }, 3, "mi"],
  ["Stroke", { sx: ["facedroop", "speech"], age: 70 }, 3, "stroke"],
  ["Appendicitis", { sx: ["rlq", "abdpain", "nausea", "fever"], age: 19 }, 2, "append"],
  ["Bladder infection", { sx: ["burnpee", "freqpee"], sev: "mild" }, 1, "uti"],
  ["Kidney infection", { sx: ["flank", "fever", "burnpee"] }, 2, "kidinf"],
  ["Stomach bug", { sx: ["diarrhea", "vomit", "nausea"], sev: "mild" }, 0, "gastro"],
  ["Strep throat", { sx: ["sorethroat", "fever", "glands"] }, 1, "strep"],
  ["Allergies", { sx: ["runnynose", "itchyeyes"], sev: "mild" }, 0, "allergy"],
  ["Meningitis", { sx: ["fever", "headache", "stiffneck"] }, 3, "mening"],
  ["Allergic reaction", { sx: ["throatswell", "hives"] }, 3, "anaph"],
  ["TB-like cough", { sx: ["cough", "nightsweats", "weightloss"], dur: "long" }, 1, "tb"],
  ["High blood sugar", { sx: ["thirst", "freqpee", "fatigue"], dur: "weeks", sev: "mild" }, 1, "diab"],
  ["Migraine", { sx: ["headache", "nausea"], dur: "today", sev: "mild" }, 0, "migraine"],
  ["Leg clot", { sx: ["legswell"] }, 2, "dvt"],
  ["Depression", { sx: ["lowmood", "fatigue"], dur: "weeks" }, 1, "depress"],
  ["High fever, 70-year-old with cough", { sx: ["cough", "fatigue"], temp: 102.5, age: 70 }, 2, "pneu"],
  ["Typed in own words", { custom: ["throwing up, tummy ache", "itchy feet"], sev: "mild" }, 0, "gastro"],
];
let pass = 0;
for (const [name, input, wantLevel, wantTop] of CASES) {
  const r = run(input), okL = r.level === wantLevel, okT = r.top3.includes(wantTop);
  if (okL && okT) pass++;
  console.log(`${okL && okT ? "PASS" : "FAIL"}  ${name.padEnd(36)} level ${r.level} (want ${wantLevel})  top3 ${r.top3.join(",")}${okT ? "" : ` (want ${wantTop})`}${name.startsWith("Typed") ? `  mapped to ${r.on.join(",")}, unrecognized: ${r.custom.join(",")}` : ""}`);
}
const crisis = run({ sx: ["lowmood", "selfharm"] }); console.log(`${crisis.crisis ? "PASS" : "FAIL"}  Thoughts of self-harm show the 988 crisis line`); if (crisis.crisis) pass++;
const empty = run({}); const okE = empty.alert.includes("Tell me what"); console.log(`${okE ? "PASS" : "FAIL"}  No symptoms asks what's going on`); if (okE) pass++;
const xss = run({ custom: ["<img src=x onerror=alert(1)>"] }); const okX = !els.sxSelected.innerHTML.includes("<img"); console.log(`${okX ? "PASS" : "FAIL"}  Typed HTML is shown as text, not run`); if (okX) pass++;
const neg = run({ custom: ["no fever", "cough"] }); const okN = !neg.on.includes("fever") && neg.on.includes("cough"); console.log(`${okN ? "PASS" : "FAIL"}  "no fever" is skipped, "cough" is added`); if (okN) pass++;
const amb = run({ custom: ["blood"] }); const okA = amb.on.length === 0 && els.sx_addMsg.innerHTML.includes("data-pick"); console.log(`${okA ? "PASS" : "FAIL"}  "blood" asks which symptom was meant instead of guessing`); if (okA) pass++;
const hypo = run({ sx: ["fatigue"], temp: 94.5 }); console.log(`${hypo.level >= 2 ? "PASS" : "FAIL"}  94.5°F (hypothermia) means see a doctor today`); if (hypo.level >= 2) pass++;
// History table: saved typed text must be escaped
vm.runInContext(`sxHist=[{date:"x",symptoms:"<img src=x onerror=1>",advice:"a",top:"b"}]; renderSxHistory();`, ctx);
const okH = !els.sxHistTable.innerHTML.includes("<img"); console.log(`${okH ? "PASS" : "FAIL"}  Saved history shows typed HTML as text`); if (okH) pass++;
console.log(`\n${pass}/${CASES.length + 7} scenarios passed`);
process.exit(pass === CASES.length + 7 ? 0 : 1);
