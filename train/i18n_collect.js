// Lists every English string the app can show, so it can be translated (writes i18n/strings.json).
// Loads the built app in a fake browser (like fuzz_test.js), renders every check with thousands of random inputs,
// and runs each rendered piece through the same unit/key logic the app uses at runtime (src/i18n.js).
// Usage: node train/i18n_collect.js [rounds]
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, ".."), F = f => path.join(ROOT, f);
const I18N = require(F("src/i18n.js"));
const html = fs.readFileSync(F("early-pulse.html"), "utf8");
const csv = fs.readFileSync(F("data/heart-combined.csv"), "utf8");
const ROUNDS = +(process.argv[2] || 1500);

// ---- a tiny HTML parser that builds just enough of a DOM for I18N.walk ----
const VOID = new Set(["BR","IMG","INPUT","META","LINK","HR","WBR","SOURCE","AREA","COL","EMBED","PARAM","TRACK"]);
const ENT = { amp:"&", lt:"<", gt:">", quot:'"', apos:"'", nbsp:" ", copy:"©", rarr:"→", larr:"←", mdash:"—", ndash:"–", hellip:"…", times:"×", middot:"·", deg:"°" };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m));
function node(tagName, attrs) { const n = { nodeType: 1, tagName, attrs, childNodes: [], getAttribute: a => (a in attrs ? attrs[a] : null) };
  n.classList = { contains: c => (" " + (attrs.class || "") + " ").includes(" " + c + " ") }; return n; }
function parse(src) {
  const root = node("DIV", {}), stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[0].startsWith("<!--")) continue;
    const top = stack[stack.length - 1];
    if (m[5] != null) { top.childNodes.push({ nodeType: 3, nodeValue: decode(m[5]) }); continue; }
    const t = m[2].toUpperCase();
    if (m[1]) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tagName === t) { stack.length = i; break; } continue; }
    const attrs = {}; for (const a of m[3].matchAll(/([^\s=>\/]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[3] ?? a[4] ?? a[5] ?? "");
    const n = node(t, attrs); top.childNodes.push(n);
    if (t === "SCRIPT" || t === "STYLE") { const end = src.indexOf("</" + m[2], re.lastIndex); re.lastIndex = end < 0 ? src.length : src.indexOf(">", end) + 1; continue; }
    if (!VOID.has(t) && !m[4]) stack.push(n);
  }
  return root;
}
// ---- collect keys ----
const keys = new Map();   // key -> {ex, n, where}
let where = "markup";
const add = (raw) => { const { key } = I18N.keyOf(raw); if (!key || (key.split("; ").length > 2) || !/[A-Za-z]/.test(key.replace(/\{\d+\}|<\/?\d+\/?>/g, ""))) return;
  const k = keys.get(key); if (k) { k.n++; if (!k.where.includes(where) && k.where.length < 4) k.where.push(where); } else keys.set(key, { ex: I18N.keyOf(raw).key === key ? raw.replace(/\s+/g, " ").trim().slice(0, 300) : raw, n: 1, where: [where] }); };
const on = { unit: el => add(I18N.canon(el)), text: n => add(n.nodeValue), attr: (el, a) => add(el.getAttribute(a)) };
const seen = new Set();
const harvest = (src) => { if (!src || seen.has(src)) return; seen.add(src); I18N.walk(parse(src), on); };
const harvestText = (t) => { if (!t || seen.has("T" + t)) return; seen.add("T" + t); add(String(t)); };

// static markup (the whole page minus scripts) and the page title
harvest(html.replace(/<script>[\s\S]*?<\/script>/g, ""));

// ---- fake browser (same approach as fuzz_test.js) ----
const fields = {};
for (const m of html.matchAll(/<input id="([^"]+)" type="([^"]+)"[^>]*>/g)) { const t = m[0], mn = t.match(/min="([^"]*)"/), mx = t.match(/max="([^"]*)"/); fields[m[1]] = { type: m[2], min: mn ? +mn[1] : NaN, max: mx ? +mx[1] : NaN }; }
for (const m of html.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) fields[m[1]] = { type: "select", options: [...m[2].matchAll(/value="([^"]*)"/g)].map(x => x[1]) };
const els = {};
const el = id => ({ id, value: "", checked: false, innerHTML: "", textContent: "", hidden: false, className: "", dataset: {}, attrs: {}, handlers: {}, open: false,
  addEventListener(t, f) { (this.handlers[t] ||= []).push(f); }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; },
  getAttribute(k) { return this.attrs[k]; }, closest() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }, focus() {}, click() { this.fire("click"); },
  fire(t) { (this.handlers[t] || []).forEach(f => f({ preventDefault() {}, target: this })); } });
const getEl = id => (els[id] ||= Object.assign(el(id), fields[id] && fields[id].type === "number" ? { min: isFinite(fields[id].min) ? String(fields[id].min) : "", max: isFinite(fields[id].max) ? String(fields[id].max) : "" } : { min: "", max: "" }));
for (const m of html.matchAll(/<input id="([^"]+)"[^>]*?value="([^"]*)"/g)) getEl(m[1]).value = m[2];
for (const m of html.matchAll(/<input type="checkbox" id="([^"]+)"( checked)?/g)) getEl(m[1]).checked = !!m[2];
const store = {}; let pendingFetch;
const ctx = vm.createContext({
  document: { getElementById: getEl, querySelectorAll: () => [], querySelector: () => null }, location: { hash: "" }, window: { addEventListener() {}, scrollTo() {} },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, navigator: {},
  fetch: () => (pendingFetch = Promise.resolve({ ok: true, text: () => Promise.resolve(csv), json: () => Promise.reject(new Error("no")) })),
  setTimeout: (f) => f(), console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, encodeURIComponent, parseFloat, isFinite, Array, Object, Number, String, Set, Map, Promise,
});
ctx.window.scrollTo = () => {};
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach(s => vm.runInContext(s, ctx));
const containers = ["symChks","dSymChks","lSymChks","lRiskChks","pMotorChks","pEarlyChks","pMimicChks","bSymChks","bRiskChks","kSymChks","tHistChks","tHypoChks","tHyperChks","sxGroups"];
for (const c of containers) for (const m of String(getEl(c).innerHTML).matchAll(/id="([^"]+)"/g)) fields[m[1]] = { type: "checkbox" };
for (const m of html.matchAll(/<input type="checkbox" id="([^"]+)"/g)) fields[m[1]] = { type: "checkbox" };
let seed = 7; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function randomize(pOn) {
  for (const [id, f] of Object.entries(fields)) { const e = getEl(id);
    if (f.type === "checkbox") e.checked = rand() < pOn;
    else if (f.type === "select") e.value = f.options[Math.floor(rand() * f.options.length)];
    else { const r = rand(); e.value = r < 0.15 ? "" : String(+((f.min || 0) + rand() * ((f.max || 300) - (f.min || 0))).toFixed(1)); } }
}
const sweep = () => { for (const e of Object.values(els)) { harvest(String(e.innerHTML)); if (e.textContent) harvestText(e.textContent); for (const a of I18N.ATTRS) if (e.attrs[a]) harvestText(e.attrs[a]); } };
(async () => {
  const go = v => { ctx.location.hash = "#" + v; where = v; vm.runInContext("route()", ctx); };
  go("heart"); await pendingFetch; await new Promise(r => setImmediate(r));
  for (const v of ["diabetes","lungs","xray","parkinsons","breast","kidney","thyroid","stroke","bp","symptoms","prevent","distance","about","home"]) { go(v); sweep(); }
  const R = { heart: "render()", diabetes: "renderDiab()", lungs: "renderLung()", parkinsons: "renderPark()", breast: "renderBreast()", kidney: "renderKidney()", thyroid: "renderThy()", stroke: "renderStroke()", bp: "renderBP()", symptoms: "renderSx()", distance: "renderDistance()" };
  const SUB = { heart: "form", diabetes: "dform", lungs: "lform", parkinsons: "pform", breast: "bform", kidney: "kform", thyroid: "tform", stroke: "sform", bp: "bpform", symptoms: "sxform" };
  for (let i = 0; i < ROUNDS; i++) {
    randomize([0.03, 0.08, 0.15, 0.3][i % 4]);           // few to many symptoms ticked
    for (const v of Object.keys(R)) {
      try {
        go(v); vm.runInContext(R[v], ctx);
        if (SUB[v] && rand() < 0.3) getEl(SUB[v]).fire("submit");
        if (v === "symptoms" && rand() < 0.3) { getEl("sx_text").value = ["throwing up", "itchy feet", "no fever", "blood", "headache and fever"][Math.floor(rand() * 5)]; getEl("sx_add").fire("click"); }
        if (v === "symptoms" && rand() < 0.1) getEl("sx_save").fire("click");
        if (v === "heart" && rand() < 0.05) getEl("loadSample").fire("click");
        if (v === "distance") { getEl("dt_min").value = String(Math.floor(rand() * 120)); vm.runInContext(R[v], ctx); }
      } catch (e) { /* the fuzz test reports crashes; here we only collect text */ }
      sweep();
    }
  }
  where = "browser"; for (const k of JSON.parse(fs.readFileSync(F("i18n/browser-strings.json"), "utf8"))) if (!keys.has(k)) keys.set(k, { ex: k, n: 1, where: ["browser"] });
  const out = [...keys.entries()].map(([key, v]) => ({ key, ex: v.ex, n: v.n, where: v.where })).sort((a, b) => a.where[0].localeCompare(b.where[0]) || b.n - a.n);
  fs.mkdirSync(F("i18n"), { recursive: true });
  fs.writeFileSync(F("i18n/strings.json"), JSON.stringify(out, null, 1));
  const words = out.reduce((a, s) => a + s.key.split(/\s+/).length, 0);
  console.log(`${out.length} strings, ${words} words -> i18n/strings.json`);
  const by = {}; out.forEach(s => by[s.where[0]] = (by[s.where[0]] || 0) + 1); console.log(by);
})();
