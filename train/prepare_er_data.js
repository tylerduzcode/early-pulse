// Builds data/er-locations.json for the offline nearest-ER finder from two US government datasets:
//   - CMS "Hospital General Information" (data.cms.gov, xubh-q36u): hospitals and whether they offer emergency services
//   - US Census 2025 Gazetteer ZCTA file: a representative point (lat/lon) for every ZIP code area
// Hospitals are placed at their ZIP code's point, so distances are approximate.
// Usage: node train/prepare_er_data.js
const fs = require("fs"), path = require("path");
const RAW = path.join(__dirname, "..", "data", "er_raw");
function parseCSV(t) { const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows; }

// ZIP code points
const zipLines = fs.readFileSync(path.join(RAW, "2025_Gaz_zcta_national.txt"), "utf8").trim().split(/\r?\n/);
const zh = zipLines[0].split("|").map(s => s.trim()), zi = { id: zh.indexOf("GEOID"), lat: zh.indexOf("INTPTLAT"), lon: zh.indexOf("INTPTLONG") };
const ZIP = {};
zipLines.slice(1).forEach(l => { const v = l.split("|").map(s => s.trim()); ZIP[v[zi.id]] = [+(+v[zi.lat]).toFixed(4), +(+v[zi.lon]).toFixed(4)]; });

// P.O.-box ZIPs have no area: use the numerically closest ZIP with the same first 3 digits (same local area)
const ZIPKEYS = Object.keys(ZIP).sort();
let fallbackUsed = 0;
function nearestZip(z) { const same = ZIPKEYS.filter(k => k.slice(0, 3) === z.slice(0, 3)); if (!same.length) return null; fallbackUsed++; return ZIP[same.reduce((b, k) => Math.abs(+k - +z) < Math.abs(+b - +z) ? k : b)]; }

// Hospitals with emergency services that the public can use
const R = parseCSV(fs.readFileSync(path.join(RAW, "Hospital_General_Information.csv"), "utf8")), h = R[0], col = n => h.indexOf(n);
const KEEP = { "Acute Care Hospitals": "A", "Critical Access Hospitals": "C", "Rural Emergency Hospital": "R", "Childrens": "K", "Acute Care - Veterans Administration": "V" };
const title = s => s.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/\b(Of|And|The|At|For)\b/g, m => m.toLowerCase()).replace(/\b(Ii|Iii|Llc|Va|Ssm|Unc|Uab|Ucla|Ucsf|Nyu|Uc)\b/g, m => m.toUpperCase());
let noZip = 0; const H = [];
for (const r of R.slice(1)) {
  if (r.length < 11) continue;
  const type = KEEP[r[col("Hospital Type")]]; if (!type) continue;
  // "Emergency Services" is self-reported and sometimes wrong. Critical Access Hospitals must provide 24/7 emergency
  // care by law, so they're always kept. Other hospitals reporting "No" are kept but flagged as unverified.
  const listed = r[col("Emergency Services")] === "Yes";
  const unverified = !listed && type !== "C" ? 1 : 0;
  if (!listed && type === "K") continue;
  const zip = String(r[col("ZIP Code")]).padStart(5, "0").slice(0, 5), pt = ZIP[zip] || nearestZip(zip);
  if (!pt) { noZip++; continue; }
  H.push([title(r[col("Facility Name")]), title(r[col("Address")]), title(r[col("City/Town")]), r[col("State")], zip, r[col("Telephone Number")], type, pt[0], pt[1], unverified]);
}
const zipStr = Object.entries(ZIP).map(([z, [a, b]]) => `${z},${a},${b}`).join(";");
const out = { note: "Offline data for Early Pulse's nearest-ER finder. Hospitals are placed at their ZIP code's point, so distances are approximate.",
  sources: [["CMS Hospital General Information (data.cms.gov, updated 2026-10-26)", "https://data.cms.gov/provider-data/dataset/xubh-q36u"], ["US Census Bureau 2025 Gazetteer, ZIP Code Tabulation Areas", "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html"]],
  types: { A: "Hospital", C: "Critical Access Hospital", R: "Rural Emergency Hospital", K: "Children's hospital", V: "VA hospital (mainly for veterans)" },
  fields: ["name", "address", "city", "state", "zip", "phone", "type", "lat", "lon", "unverified"], hospitals: H, zips: zipStr };
fs.writeFileSync(path.join(__dirname, "..", "data", "er-locations.json"), JSON.stringify(out));
const byType = {}; H.forEach(x => byType[x[6]] = (byType[x[6]] || 0) + 1); const nUnv = H.filter(x => x[9]).length;
console.log(`${H.length} emergency departments placed (${Object.entries(byType).map(([k, v]) => `${out.types[k]} ${v}`).join(", ")}); ${nUnv} flagged as emergency services not listed; ${fallbackUsed} placed via a nearby ZIP, ${noZip} skipped; ${Object.keys(ZIP).length} ZIP codes; file ${(fs.statSync(path.join(__dirname, "..", "data", "er-locations.json")).size / 1024).toFixed(0)} KB`);
