// Downloads the app's fonts once (Latin subset, which covers English and Spanish) so the site serves them itself
// and no visitor's browser contacts Google Fonts. Writes fonts/*.woff2 and src/fonts.css.
// Fonts: Manrope, Source Serif 4, IBM Plex Sans, IBM Plex Mono — all SIL Open Font License 1.1.
// Usage: node train/fetch_fonts.js
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), F = f => path.join(ROOT, f);
const CSS = "https://fonts.googleapis.com/css2?family=Manrope:wght@300;500;700;800&family=Source+Serif+4:opsz,wght@8..60,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";  // asks for woff2
(async () => {
  const css = await (await fetch(CSS, { headers: { "User-Agent": UA } })).text();
  // keep only the "latin" blocks (U+0000-00FF etc.): English and Spanish letters, punctuation, symbols used in the app
  const blocks = [...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)].filter(m => m[1] === "latin").map(m => m[2]);
  fs.mkdirSync(F("fonts"), { recursive: true });
  const seen = new Map(); let out = "/* Self-hosted fonts (SIL Open Font License 1.1), Latin subset. Built by train/fetch_fonts.js */\n";
  for (const b of blocks) {
    const fam = b.match(/font-family:\s*'([^']+)'/)[1], wt = b.match(/font-weight:\s*([\d ]+)/)[1].trim(), url = b.match(/url\(([^)]+)\)/)[1];
    let name = seen.get(url);
    if (!name) {
      name = `${fam.replace(/\s+/g, "")}-${wt.replace(/\s+/g, "_")}.woff2`;
      const buf = Buffer.from(await (await fetch(url, { headers: { "User-Agent": UA } })).arrayBuffer());
      if (buf.slice(0, 4).toString() !== "wOF2") throw new Error("not a woff2 font: " + url);
      fs.writeFileSync(F("fonts/" + name), buf); seen.set(url, name);
      console.log(`${name}  ${(buf.length / 1024).toFixed(0)} KB`);
    }
    out += b.replace(/url\([^)]+\)/, `url(fonts/${name})`) + "\n";
  }
  fs.writeFileSync(F("src/fonts.css"), out);
  console.log(`${blocks.length} font faces -> src/fonts.css`);
})();
