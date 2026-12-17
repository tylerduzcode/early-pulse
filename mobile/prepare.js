// Copies the web app into www/ as a complete HTML page for the iOS/Android app shell.
// Run with: npm run sync
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const root = path.join(__dirname, "..");
require(path.join(root, "build.js"));            // rebuild early-pulse.html from early-pulse.src.html + ml.js
const body = fs.readFileSync(path.join(root, "early-pulse.html"), "utf8").replace(/<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/leaflet\/1\.9\.4\/leaflet\.js"[^>]*><\/script>/, '<script src="leaflet.js"></script>');
if (!body.includes('<script src="leaflet.js"></script>')) throw new Error("Leaflet script tag not found");
let page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#526281">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-192.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);color-scheme:light}
body{margin:0;font:14px system-ui,sans-serif;-webkit-text-size-adjust:100%}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
${body}
<script>
// Installable and offline on the website (not inside the iOS/Android apps, which already have everything)
if ("serviceWorker" in navigator && !window.Capacitor && /^https?:$/.test(location.protocol)) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  let ask = null;
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); ask = e;
    const top = document.querySelector(".hero-top"); if (!top || document.getElementById("installBtn")) return;
    const b = document.createElement("button"); b.id = "installBtn"; b.type = "button"; b.className = "installbtn"; b.textContent = "Install app";
    b.title = "Add Early Pulse to your home screen so it works without internet";
    b.onclick = async () => { b.remove(); ask.prompt(); ask = null; };
    top.appendChild(b);
  });
  addEventListener("appinstalled", () => { const b = document.getElementById("installBtn"); if (b) b.remove(); });
}
</script>
</body>
</html>
`;
// Content-Security-Policy: only the page's own scripts may run (each inline script is allowed by the SHA-256 hash of its
// exact text, so injected script can't), and the app only talks to itself, plus OpenStreetMap for street map images.
// GitHub Pages can't send security headers, so the policy is a <meta> tag. (frame-ancestors can't be set this way.)
// Browsers turn CRLF into LF before hashing a script, and Windows checkouts give the sources CRLF, so normalize first
page = page.replace(/\r\n?/g, "\n");
const hashes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
const csp = ["default-src 'self'", `script-src 'self' ${hashes.join(" ")}`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org", "font-src 'self'", "connect-src 'self'", "media-src 'self' blob:",
  "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join("; ");
page = page.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
const www = path.join(__dirname, "www");
fs.rmSync(path.join(www, "data", "heart.csv"), { force: true });            // replaced by heart-combined.csv
fs.mkdirSync(path.join(www, "data"), { recursive: true });
fs.mkdirSync(path.join(www, "samples"), { recursive: true });
fs.writeFileSync(path.join(www, "index.html"), page);
// Files the app loads at runtime, so every check works offline
const assets = ["i18n-es.json", "data/heart-combined.csv", "data/er-locations.json", "lung-model.json", "lung-weights.json", ...fs.readdirSync(path.join(root, "samples")).map(f => "samples/" + f)];
for (const a of assets) fs.copyFileSync(path.join(root, a), path.join(www, a));
fs.copyFileSync(path.join(__dirname, "node_modules", "leaflet", "dist", "leaflet.js"), path.join(www, "leaflet.js"));   // offline map library
fs.mkdirSync(path.join(www, "data", "map"), { recursive: true });
fs.mkdirSync(path.join(www, "fonts"), { recursive: true });
for (const f of fs.readdirSync(path.join(root, "fonts"))) fs.copyFileSync(path.join(root, "fonts", f), path.join(www, "fonts", f));   // self-hosted fonts
for (const f of fs.readdirSync(path.join(root, "data", "map"))) fs.copyFileSync(path.join(root, "data", "map", f), path.join(www, "data", "map", f));   // offline road map

// ---- Website install files: icons, manifest, service worker ----
function png(size, file){                       // draws the Early Pulse icon (blue square, peach pulse line) without any libraries
  const pts=[[0,12],[9,12],[12,4],[16,19],[20,8],[23,12],[34,12]].map(([x,y])=>[size*(0.18+x/34*0.64), size*(0.5+(y-12)/34*0.64)]);
  const w=size*0.075, raw=Buffer.alloc(size*(size*4+1));
  const segDist=(px,py)=>{ let m=1e9; for(let i=1;i<pts.length;i++){ const [ax,ay]=pts[i-1],[bx,by]=pts[i], dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))); m=Math.min(m,Math.hypot(px-ax-t*dx,py-ay-t*dy)); } return m; };
  for(let y=0;y<size;y++){ raw[y*(size*4+1)]=0;
    for(let x=0;x<size;x++){ const g=(x+y)/(2*size), bg=[0x3f+(0x62-0x3f)*g, 0x4c+(0x79-0x4c)*g, 0x6b+(0xa3-0x6b)*g];
      const a=Math.max(0,Math.min(1,w/2+0.5-segDist(x+0.5,y+0.5))), c=[0xf8,0xca,0xb1].map((v,i)=>Math.round(bg[i]*(1-a)+v*a));
      raw.set([...c,255], y*(size*4+1)+1+x*4); } }
  const crcT=[...Array(256)].map((_,n)=>{ let c=n; for(let k=0;k<8;k++) c=c&1?0xedb88320^(c>>>1):c>>>1; return c>>>0; });
  const crc=b=>{ let c=0xffffffff; for(const v of b) c=crcT[(c^v)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
  const chunk=(t,d)=>{ const l=Buffer.alloc(4); l.writeUInt32BE(d.length); const td=Buffer.concat([Buffer.from(t),d]); const c=Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l,td,c]); };
  const ih=Buffer.alloc(13); ih.writeUInt32BE(size,0); ih.writeUInt32BE(size,4); ih[8]=8; ih[9]=6;
  fs.writeFileSync(path.join(www,file), Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR",ih), chunk("IDAT",zlib.deflateSync(raw,{level:9})), chunk("IEND",Buffer.alloc(0))]));
}
png(192,"icon-192.png"); png(512,"icon-512.png");
fs.writeFileSync(path.join(www,"icon.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f4c6b"/><stop offset="1" stop-color="#6279a3"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/><polyline points="11.5,32 22,32 25.6,22.4 30.4,40.4 35.2,27.2 38.8,32 52.5,32" fill="none" stroke="#f8cab1" stroke-width="4.8" stroke-linejoin="round" stroke-linecap="round"/></svg>');
fs.writeFileSync(path.join(www,"manifest.webmanifest"), JSON.stringify({ name:"Early Pulse", short_name:"Early Pulse", description:"Health checks that help you notice warning signs early and know when to see a doctor.", start_url:"./", scope:"./", display:"standalone", background_color:"#f4f1f0", theme_color:"#526281",
  icons:[{src:"icon-192.png",sizes:"192x192",type:"image/png",purpose:"any maskable"},{src:"icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"},{src:"icon.svg",sizes:"any",type:"image/svg+xml"}] }, null, 2));
// Files saved for offline use on install; state road maps are saved the first time they're opened.
const precache=["./","index.html","i18n-es.json","leaflet.js","lung-model.json","lung-weights.json","data/heart-combined.csv","data/er-locations.json",
  ...["states","places","water","parks","urban"].map(f=>"data/map/"+f+".json"), ...fs.readdirSync(path.join(www,"samples")).map(f=>"samples/"+f),
  "manifest.webmanifest","icon.svg","icon-192.png","icon-512.png", ...fs.readdirSync(path.join(www,"fonts")).map(f=>"fonts/"+f)];
// The version changes whenever any saved file changes (a new translation, model or map), so phones pick up updates
const vh=crypto.createHash("sha1").update(page).update(precache.join());
for(const f of precache){ const fp=path.join(www,f); if(f!=="./" && fs.existsSync(fp) && fs.statSync(fp).isFile()) vh.update(fs.readFileSync(fp)); }
const version=vh.digest("hex").slice(0,10);
fs.writeFileSync(path.join(www,"sw.js"), `// Early Pulse offline support (generated by mobile/prepare.js). Saves the app on first visit so it works without internet.
const CACHE = "early-pulse-${version}", PRECACHE = ${JSON.stringify(precache)};
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("early-pulse-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin) return;          // street map images and other sites go straight to the network
  if (r.mode === "navigate") {                                              // the page: newest version when online, saved copy when offline
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put("index.html", c)); return res; }).catch(() => caches.match("index.html")));
    return;
  }
  if (url.pathname.endsWith("/i18n-es.json")) {                              // translations change often: newest when online, saved copy offline
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put("i18n-es.json", c)); } return res; }).catch(() => caches.match("i18n-es.json")));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {   // data: saved copy first
    if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); }
    return res;
  })));
});
`);
console.log(`www/ updated (${assets.length} data files)`);
