// Finds interface text in the source code that has no Spanish translation yet.
// The collector (i18n_collect.js) only sees text that random inputs happen to reach; this reads every string
// literal in src/*.js, splits it at HTML tags the way the app splits text into pieces, turns ${…} into a value
// placeholder, and checks each piece against i18n-es.json.
// Usage: node train/i18n_scan.js   (writes i18n/scan-missing.json)
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), F = f => path.join(ROOT, f);
const I18N = require(F("src/i18n.js"));
const dict = JSON.parse(fs.readFileSync(F("i18n-es.json"), "utf8"));
const have = new Set(Object.keys(dict));
// compare words only: tags, placeholders and numbers removed (a piece may be numbered differently inside a longer sentence)
const strip = k => k.replace(/<\/?\d+\/?>|\{\d+\}|\d+/g, " ").replace(/\s+/g, " ").trim();
const haveText = [...have].map(strip);
const found = new Map();
for (const f of fs.readdirSync(F("src")).filter(f => f.endsWith(".js") && f !== "i18n.js")) {
  const src = fs.readFileSync(F("src/" + f), "utf8");
  const lits = [];
  for (const m of src.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)) lits.push(m[1] ?? m[2]);
  // template literals: a ${…} value counts as a number-like placeholder (7), so keyOf turns it into {n}
  for (const m of src.matchAll(/`((?:[^`\\]|\\.)*)`/g)) lits.push(m[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "7"));
  for (const lit of lits) {
    for (let s of lit.split(/<[^>]*>/)) {
      s = s.replace(/&[a-z]+;/g, " ").replace(/\\n/g, " ").trim();
      if (!/^[A-Z¿¡■🔊🎤‹›←→]/.test(s) || !/[a-z]{2,} [A-Za-z]/.test(s) || /[{};=|]|=>|\(\)|\bfunction\b|\.json\b|\.js\b|https?:|\?\?|&&/.test(s) || s.length > 400) continue;
      const { key } = I18N.keyOf(s);
      if (have.has(key)) continue;
      const plain = strip(key);
      if (plain.length > 12 && haveText.some(k => k.includes(plain))) continue;   // part of a longer translated sentence
      if (!found.has(key)) found.set(key, f);
    }
  }
}
const out = [...found.entries()].map(([key, file]) => ({ key, file }));
fs.writeFileSync(F("i18n/scan-missing.json"), JSON.stringify(out, null, 1));
console.log(`${out.length} interface pieces in the code have no translation`);
out.forEach(o => console.log(`  [${o.file}] ${o.key.slice(0, 160)}`));
