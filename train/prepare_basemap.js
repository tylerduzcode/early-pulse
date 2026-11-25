// Builds the "Google-Maps-like" background layers for the offline map:
//   data/map/water.json  ocean (clipped to the U.S. region), lakes, rivers      (Natural Earth 1:10m, public domain)
//   data/map/parks.json  U.S. national parks                                     (Natural Earth, public domain)
//   data/map/urban.json  2020 Census urban areas, shaded like Google's city areas (US Census Bureau)
// Usage: node train/prepare_basemap.js   (after train/prepare_map_data.js; expects data/map_raw/ne/*.geojson and
//        data/map_raw/x/cb_2020_us_ua20_500k.shp)
const fs = require("fs"), path = require("path");
const RAW = path.join(__dirname, "..", "data", "map_raw"), OUT = path.join(__dirname, "..", "data", "map"), Q = 1e4;
const BOX = [-180, 15, -60, 72];          // lon/lat box covering the 50 states, Puerto Rico and nearby water

function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, z] = st.pop(); let best = -1, bd = tol * tol; const [x1, y1] = pts[a], [x2, y2] = pts[z], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    for (let i = a + 1; i < z; i++) { const [x, y] = pts[i]; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const ex = x1 + t * dx - x, ey = y1 + t * dy - y, d = ex * ex + ey * ey; if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = 1; st.push([a, best], [best, z]); } }
  return pts.filter((_, i) => keep[i]);
}
function encode(pts) { const out = []; let px = 0, py = 0; for (const [x, y] of pts) { const qx = Math.round(x * Q), qy = Math.round(y * Q); if (out.length && qx === px && qy === py) continue; out.push(qx - px, qy - py); px = qx; py = qy; } return out; }
const bbox = pts => { let a = 999, b = 999, c = -999, d = -999; for (const [x, y] of pts) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
const inBox = bb => bb[2] >= BOX[0] && bb[0] <= BOX[2] && bb[3] >= BOX[1] && bb[1] <= BOX[3];
// Sutherland-Hodgman clip of a polygon ring to the box
function clipRing(ring) {
  let pts = ring; const edges = [[0, BOX[0], 1], [0, BOX[2], -1], [1, BOX[1], 1], [1, BOX[3], -1]];
  for (const [k, v, s] of edges) { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], pin = s * (p[k] - v) >= 0, qin = s * (q[k] - v) >= 0;
      if (pin) out.push(p); if (pin !== qin) { const t = (v - p[k]) / (q[k] - p[k]); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }
    pts = out; if (!pts.length) break; }
  return pts;
}
const polysOf = g => !g ? [] : g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
const linesOf = g => !g ? [] : g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
const read = f => JSON.parse(fs.readFileSync(path.join(RAW, "ne", f), "utf8")).features;

// ---- Water: ocean, lakes, rivers ----
const ocean = [];
for (const f of read("ne_10m_ocean.geojson")) for (const poly of polysOf(f.geometry)) for (const ring of poly) {
  const c = clipRing(ring); if (c.length < 3) continue; const s = simplify(c, 0.01); if (s.length >= 3) ocean.push(encode(s)); }
const lakes = [], seen = new Set();
for (const file of ["ne_10m_lakes_north_america.geojson", "ne_10m_lakes.geojson"]) for (const f of read(file)) for (const poly of polysOf(f.geometry)) {
  const bb = bbox(poly[0]); if (!inBox(bb)) continue; const key = bb.map(v => v.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key);
  const rings = poly.map(r => encode(simplify(r, 0.003))).filter(e => e.length >= 6); if (rings.length) lakes.push({ n: f.properties.name || "", r: rings }); }
const rivers = [];
for (const file of ["ne_10m_rivers_north_america.geojson", "ne_10m_rivers_lake_centerlines.geojson"]) for (const f of read(file)) for (const line of linesOf(f.geometry)) {
  const bb = bbox(line); if (!inBox(bb)) continue; const s = simplify(line, 0.004); if (s.length < 2) continue;
  rivers.push({ n: f.properties.name || "", w: Math.max(1, Math.min(4, +(f.properties.strokeweig || 0) || (f.properties.scalerank != null ? (6 - Math.min(5, f.properties.scalerank / 2)) / 2 : 1))), p: encode(s) }); }
fs.writeFileSync(path.join(OUT, "water.json"), JSON.stringify({ q: Q, ocean, lakes, rivers }));

// ---- Parks ----
const parks = [];
for (const f of read("ne_10m_parks_and_protected_lands_area.geojson")) for (const poly of polysOf(f.geometry)) {
  const rings = poly.map(r => encode(simplify(r, 0.003))).filter(e => e.length >= 6); if (rings.length) parks.push({ n: f.properties.unit_name || f.properties.name || "", r: rings }); }
fs.writeFileSync(path.join(OUT, "parks.json"), JSON.stringify({ q: Q, parks }));

// ---- Urban areas (minimal shapefile reader for polygons) ----
const b = fs.readFileSync(path.join(RAW, "x", "cb_2020_us_ua20_500k.shp")), urban = []; let o = 100;
while (o + 8 <= b.length) { const len = b.readInt32BE(o + 4) * 2, c = o + 8, type = b.readInt32LE(c);
  if (type === 5) { const nP = b.readInt32LE(c + 36), nPts = b.readInt32LE(c + 40), at = c + 44 + 4 * nP, rings = [];
    for (let p = 0; p < nP; p++) { const s = b.readInt32LE(c + 44 + 4 * p), e = p + 1 < nP ? b.readInt32LE(c + 44 + 4 * (p + 1)) : nPts, pts = [];
      for (let i = s; i < e; i++) pts.push([b.readDoubleLE(at + 16 * i), b.readDoubleLE(at + 16 * i + 8)]);
      const sp = simplify(pts, 0.002); if (sp.length >= 4) rings.push(encode(sp)); }
    if (rings.length) urban.push(rings); }
  o = c + len; }
fs.writeFileSync(path.join(OUT, "urban.json"), JSON.stringify({ q: Q, urban }));
const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + " KB";
console.log(`water.json ${kb("water.json")} (${ocean.length} ocean rings, ${lakes.length} lakes, ${rivers.length} rivers) · parks.json ${kb("parks.json")} (${parks.length}) · urban.json ${kb("urban.json")} (${urban.length} urban areas)`);
