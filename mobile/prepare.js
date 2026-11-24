// Copies the web app into www/ as a complete HTML page for the iOS/Android app shell.
// Run with: npm run sync
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
require(path.join(root, "build.js"));            // rebuild early-pulse.html from early-pulse.src.html + ml.js
const body = fs.readFileSync(path.join(root, "early-pulse.html"), "utf8");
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
fs.mkdirSync(path.join(__dirname, "www", "data"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "www", "index.html"), page);
fs.copyFileSync(path.join(root, "data", "heart.csv"), path.join(__dirname, "www", "data", "heart.csv"));
console.log("www/ updated");
