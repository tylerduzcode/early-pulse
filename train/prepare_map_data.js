// Builds the app's offline road map from US Census Bureau data (public domain):
//   - TIGER/Line 2024 "Primary and Secondary Roads", one shapefile per state: interstates, US and state highways
//   - Cartographic Boundary 2024 states (1:5,000,000) for state borders
//   - 2025 Gazetteer places for town and city names
// Output: data/map/states.json (borders + which file covers each state), data/map/roads-XX.json per state,
//         data/map/places.json. Coordinates are simplified (Douglas-Peucker) and stored as delta-encoded integers.
// Usage: node train/prepare_map_data.js   (expects the zips unpacked into data/map_raw/x/)
const fs = require("fs"), path = require("path");
const RAW = path.join(__dirname, "..", "data", "map_raw", "x"), OUT = path.join(__dirname, "..", "data", "map");
fs.mkdirSync(OUT, { recursive: true });
const Q = 1e4;                     // 4 decimal places (~10 m)

// ---- Minimal shapefile (.shp) and dBASE (.dbf) readers ----
function readShp(file) {           // returns array of shapes; each shape = array of parts; each part = [[lon,lat],...]
  const b = fs.readFileSync(file), shapes = []; let o = 100;
  while (o + 8 <= b.length) {
    const len = b.readInt32BE(o + 4) * 2, c = o + 8, type = b.readInt32LE(c);
    if (type === 3 || type === 5) {
      const nParts = b.readInt32LE(c + 36), nPts = b.readInt32LE(c + 40), parts = [], ptsAt = c + 44 + 4 * nParts;
      for (let p = 0; p < nParts; p++) {
        const s = b.readInt32LE(c + 44 + 4 * p), e = p + 1 < nParts ? b.readInt32LE(c + 44 + 4 * (p + 1)) : nPts, pts = [];
        for (let i = s; i < e; i++) pts.push([b.readDoubleLE(ptsAt + 16 * i), b.readDoubleLE(ptsAt + 16 * i + 8)]);
        parts.push(pts);
      }
      shapes.push(parts);
    } else shapes.push([]);
    o = c + len;
  }
  return shapes;
}
function readDbf(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(4), hlen = b.readUInt16LE(8), rlen = b.readUInt16LE(10), fields = [];
  for (let o = 32; b[o] !== 0x0d; o += 32) fields.push({ name: b.toString("latin1", o, o + 11).replace(/\0.*$/, ""), len: b[o + 16] });
  const rows = [];
  for (let r = 0; r < n; r++) { let o = hlen + r * rlen + 1; const row = {};
    for (const f of fields) { row[f.name] = b.toString("latin1", o, o + f.len).trim(); o += f.len; } rows.push(row); }
  return rows;
}
// ---- Douglas-Peucker simplification ----
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const stack = [[0, pts.length - 1]];
  while (stack.length) { const [a, z] = stack.pop(); let best = -1, bd = tol * tol;
    const [x1, y1] = pts[a], [x2, y2] = pts[z], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    for (let i = a + 1; i < z; i++) { const [x, y] = pts[i]; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const ex = x1 + t * dx - x, ey = y1 + t * dy - y, d = ex * ex + ey * ey; if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, z]); } }
  return pts.filter((_, i) => keep[i]);
}
// delta-encoded integer array: [lon0, lat0, dlon1, dlat1, ...]
function encode(pts) { const out = []; let px = 0, py = 0;
  for (const [x, y] of pts) { const qx = Math.round(x * Q), qy = Math.round(y * Q); if (out.length && qx === px && qy === py) continue; out.push(qx - px, qy - py); px = qx; py = qy; }
  return out; }

// ---- Roads, one file per state ----
const shortName = (full, rttyp) => {
  if (!full) return "";
  return full.replace(/^Interstate (Hwy |Highway )?/i, "I-").replace(/^I- ?/, "I-").replace(/^US Hwy /, "US ").replace(/^State (Hwy|Rte|Road|Route) /, "").replace(/^State Hwy /, "");
};
const KIND = { I: 1, U: 2 };                                     // 1 interstate, 2 US highway, 3 state/other
const states = [], summary = [];
for (const f of fs.readdirSync(RAW).filter(f => /^tl_2024_\d\d_prisecroads\.shp$/.test(f)).sort()) {
  const fips = f.match(/_(\d\d)_/)[1], shapes = readShp(path.join(RAW, f)), rows = readDbf(path.join(RAW, f.replace(".shp", ".dbf")));
  const roads = []; let minX = 999, minY = 999, maxX = -999, maxY = -999, pts = 0;
  shapes.forEach((parts, i) => {
    const r = rows[i] || {}, kind = (r.MTFCC === "S1100" || r.RTTYP === "I") ? 1 : KIND[r.RTTYP] || 3,   // S1100 = limited-access primary road (interstates and freeways)
       tol = kind === 1 ? 0.0006 : kind === 2 ? 0.0009 : 0.0013;
    for (const part of parts) {
      const s = simplify(part, tol); if (s.length < 2) continue;
      for (const [x, y] of s) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      const enc = encode(s); if (enc.length < 4) continue; pts += enc.length / 2;
      roads.push([kind, shortName(r.FULLNAME, r.RTTYP), enc]);
    }
  });
  // merge consecutive segments of the same road into one record per name to keep labels sparse
  fs.writeFileSync(path.join(OUT, `roads-${fips}.json`), JSON.stringify({ fips, q: Q, roads }));
  states.push({ fips, bbox: [+minX.toFixed(3), +minY.toFixed(3), +maxX.toFixed(3), +maxY.toFixed(3)] });
  summary.push([fips, roads.length, pts, fs.statSync(path.join(OUT, `roads-${fips}.json`)).size]);
}
// ---- State borders ----
const sShapes = readShp(path.join(RAW, "cb_2024_us_state_5m.shp")), sRows = readDbf(path.join(RAW, "cb_2024_us_state_5m.dbf"));
const borders = sShapes.map((parts, i) => ({ fips: sRows[i].STATEFP, abbr: sRows[i].STUSPS, name: sRows[i].NAME,
  rings: parts.map(p => encode(simplify(p, 0.008))).filter(e => e.length >= 6) }));
fs.writeFileSync(path.join(OUT, "states.json"), JSON.stringify({ q: Q, roadsFiles: states, borders }));
// ---- Places (town and city names). Incorporated places, plus larger unincorporated communities ----
const pl = fs.readFileSync(path.join(RAW, "2025_Gaz_place_national.txt"), "utf8").trim().split(/\r?\n/), ph = pl[0].split("|").map(s => s.trim()), pc = n => ph.indexOf(n);
const places = [];
for (const line of pl.slice(1)) { const v = line.split("|").map(s => s.trim());
  const lsad = v[pc("LSAD")], area = +v[pc("ALAND_SQMI")], cdp = lsad === "57";
  if (cdp && area < 3) continue;
  const name = v[pc("NAME")].replace(/ (CDP|city|town|village|borough|municipality|comunidad|zona urbana|plantation|corporation|\(balance\)|city and borough|consolidated government|metropolitan government|unified government|urban county)( .*)?$/, "");
  places.push([name, v[pc("USPS")], +(+v[pc("INTPTLAT")]).toFixed(3), +(+v[pc("INTPTLONG")]).toFixed(3), +area.toFixed(1), cdp ? 0 : 1]); }
// Rank names by how many ZIP code areas sit within ~7 miles (cities have many), so map labels show real towns first
const zcta = fs.readFileSync(path.join(__dirname, "..", "data", "er_raw", "2025_Gaz_zcta_national.txt"), "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split("|").map(s => s.trim()));
const zg = new Map(); for (const v of zcta) { const a = +v[6], b = +v[7], k = Math.floor(a * 10) + "," + Math.floor(b * 10); if (!zg.has(k)) zg.set(k, []); zg.get(k).push([a, b]); }
for (const p of places) { let n = 0; const ka = Math.floor(p[2] * 10), kb = Math.floor(p[3] * 10);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of zg.get((ka + i) + "," + (kb + j)) || []) if ((a - p[2]) ** 2 + ((b - p[3]) * Math.cos(p[2] * Math.PI / 180)) ** 2 < 0.01) n++;
  p[4] = n * 10 + (p[5] ? 5 : 0) + Math.min(p[4], 50) / 10; }   // field 4 becomes the label rank
places.sort((a, b) => b[4] - a[4]);
fs.writeFileSync(path.join(OUT, "places.json"), JSON.stringify({ fields: ["name", "state", "lat", "lon", "rank", "incorporated"], places }));
const total = summary.reduce((a, s) => a + s[3], 0);
console.log(`${summary.length} state road files, ${summary.reduce((a, s) => a + s[1], 0).toLocaleString()} road pieces, ${(total / 1048576).toFixed(1)} MB total (largest ${summary.sort((a, b) => b[3] - a[3]).slice(0, 3).map(s => s[0] + " " + (s[3] / 1024).toFixed(0) + " KB").join(", ")})`);
console.log(`states.json ${(fs.statSync(path.join(OUT, "states.json")).size / 1024).toFixed(0)} KB (${borders.length} borders), places.json ${(fs.statSync(path.join(OUT, "places.json")).size / 1024).toFixed(0)} KB (${places.length.toLocaleString()} names)`);
