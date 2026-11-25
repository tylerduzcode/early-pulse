// Copies the web app into www/ as a complete HTML page for the iOS/Android app shell.
// Run with: npm run sync
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
require(path.join(root, "build.js"));            // rebuild early-pulse.html from early-pulse.src.html + ml.js
const body = fs.readFileSync(path.join(root, "early-pulse.html"), "utf8").replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>', '<script src="leaflet.js"></script>');
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#526281">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);color-scheme:light}
body{margin:0;font:14px system-ui,sans-serif;-webkit-text-size-adjust:100%}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
${body}
</body>
</html>
`;
const www = path.join(__dirname, "www");
fs.rmSync(path.join(www, "data", "heart.csv"), { force: true });            // replaced by heart-combined.csv
fs.mkdirSync(path.join(www, "data"), { recursive: true });
fs.mkdirSync(path.join(www, "samples"), { recursive: true });
fs.writeFileSync(path.join(www, "index.html"), page);
// Files the app loads at runtime, so every check works offline
const assets = ["data/heart-combined.csv", "data/er-locations.json", "lung-model.json", "lung-weights.json", ...fs.readdirSync(path.join(root, "samples")).map(f => "samples/" + f)];
for (const a of assets) fs.copyFileSync(path.join(root, a), path.join(www, a));
fs.copyFileSync(path.join(__dirname, "node_modules", "leaflet", "dist", "leaflet.js"), path.join(www, "leaflet.js"));   // offline map library
fs.mkdirSync(path.join(www, "data", "map"), { recursive: true });
for (const f of fs.readdirSync(path.join(root, "data", "map"))) fs.copyFileSync(path.join(root, "data", "map", f), path.join(www, "data", "map", f));   // offline road map
console.log(`www/ updated (${assets.length} data files)`);
