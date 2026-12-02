// Checks and merges the Spanish translations into i18n-es.json (what the app loads).
// Every translation must keep each {n} value and each <n> tag exactly once, with tags properly nested;
// anything that fails is left out (that text then stays in English) and listed here.
// Usage: node train/i18n_merge.js
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), F = f => path.join(ROOT, f);
const strings = JSON.parse(fs.readFileSync(F("i18n/strings.json"), "utf8")).map(s => s.key);
const parts = fs.readdirSync(F("i18n")).filter(f => /^es-(\d+|extra)\.json$/.test(f)).sort();
const all = {};
for (const p of parts) Object.assign(all, JSON.parse(fs.readFileSync(F("i18n/" + p), "utf8")));
const tokens = s => ({ ph: (s.match(/\{\d+\}/g) || []).sort().join(), tags: (s.match(/<\/?\d+\/?>/g) || []).sort().join() });
function nested(s) { const st = []; for (const m of s.matchAll(/<(\/?)(\d+)(\/?)>/g)) { if (m[3]) continue; if (!m[1]) st.push(m[2]); else if (st.pop() !== m[2]) return false; } return !st.length; }
const out = {}, bad = [], missing = [];
for (const k of strings) {
  const t = all[k];
  if (typeof t !== "string" || !t.trim()) { missing.push(k); continue; }
  const a = tokens(k), b = tokens(t);
  if (a.ph !== b.ph || a.tags !== b.tags || !nested(t)) { bad.push([k, t]); continue; }
  out[k] = t;
}
// extra keys that aren't on screen (spoken text, messages) are kept as long as they pass the same checks
for (const [k, t] of Object.entries(all)) if (!(k in out) && !strings.includes(k)) { const a = tokens(k), b = tokens(t); if (a.ph === b.ph && a.tags === b.tags && nested(t)) out[k] = t; else bad.push([k, t]); }
fs.writeFileSync(F("i18n-es.json"), JSON.stringify(out));
const pct = (100 * (strings.length - missing.length - bad.length) / strings.length).toFixed(1);
console.log(`${Object.keys(out).length} translations written to i18n-es.json · ${pct}% of on-screen strings · ${missing.length} missing · ${bad.length} rejected`);
bad.slice(0, 15).forEach(([k, t]) => console.log("  rejected: " + k.slice(0, 90) + "  =>  " + t.slice(0, 90)));
missing.slice(0, 15).forEach(k => console.log("  missing: " + k.slice(0, 120)));
fs.writeFileSync(F("i18n/merge-report.json"), JSON.stringify({ missing, rejected: bad }, null, 1));
