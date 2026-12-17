// Builds early-pulse.html from the files in src/ plus the model code and trained weights.
//   src/head.html        title, fonts, styles
//   src/views.html       home picker, heart check, diabetes check
//   src/views-lungs.html lung disease check, lung X-ray check, "when to see a doctor"
//   src/prelude.js       shared helpers
//   src/conditions.js    symptom knowledge base (heart check)
//   src/heart.js, src/diabetes-ui.js, src/lung-ui.js   logic for each check
//   src/views-parkinsons.html, src/parkinsons-ui.js   Parkinson's early-signs check
//   src/app.js           switches between the checks
// Files the page loads at runtime (publish them next to the page): data/heart-combined.csv,
// lung-model.json, lung-weights.json (generated from lung-model.bin), samples/*.jpg
const fs=require("fs"), p=f=>fs.readFileSync(__dirname+"/"+f,"utf8");
// The X-ray weights ship as base64 inside JSON (artifact hosting and fetch() handle JSON everywhere)
// Only rewrite when the content changed (avoids Windows file locks while a preview server is reading it)
const writeIfChanged=(f,s)=>{ try{ if(fs.readFileSync(f,"utf8")===s) return; }catch(e){} fs.writeFileSync(f,s); };
writeIfChanged(__dirname+"/lung-weights.json", JSON.stringify({ note:"LungNet weights, little-endian float32, see lungnet.js", float32_base64: fs.readFileSync(__dirname+"/lung-model.bin").toString("base64") }));
const strip=s=>s.replace(/if \(typeof module[^\n]*\n?/,"");
const m=JSON.parse(p("diabetes-model.json"));
const models = strip(p("ml.js")) + "\n" + strip(p("diabetes.js")) + "\nconst DIAB_MODEL=" + JSON.stringify({screen:m.screen,full:m.full}) + ";\n" + strip(p("lungnet.js")) + "\n";
const pk=JSON.parse(p("parkinsons-model.json"));
const ed=JSON.parse(p("early-diabetes-model.json"));
const bm=JSON.parse(p("breast-model.json"));
const sm=JSON.parse(p("stroke-model.json")), bpm=JSON.parse(p("bp-model.json"));
const km=JSON.parse(p("kidney-model.json")), tm=JSON.parse(p("thyroid-model.json"));
const parkMeta = "const EARLY_DIAB=" + JSON.stringify({metrics:ed.metrics, symptoms:ed.symptoms, cols:ed.cols, b:ed.b}) + ";\n" + "const BREAST_META=" + JSON.stringify({n:bm.n, nTest:bm.nTest, cvAccuracy:bm.cvAccuracy, test:bm.test, demo:bm.demo}) + ";" + "const KIDNEY_MODEL=" + JSON.stringify({n:km.n, screen:km.screen, full:km.full}) + ";const THY_MODEL=" + JSON.stringify({classes:tm.classes, nTrain:tm.nTrain, nTest:tm.nTest, accuracy:tm.accuracy, recall:tm.recall, cols:tm.cols, b:tm.b}) + ";" + "const STROKE_MODEL=" + JSON.stringify({metrics:sm.metrics, ageBands:sm.ageBands, cols:sm.cols, b:sm.b}) + ";" + "const BP_MODEL=" + JSON.stringify({metrics:bpm.metrics, cols:bpm.cols, b:bpm.b}) + ";" + "const PARK_META=" + JSON.stringify({appFeatures:pk.appFeatures, allFeatures:pk.allFeatures}) + ";\n";
const views = p("src/views.html").replace(/<\/div>\s*$/, () => p("src/views-lungs.html") + p("src/views-parkinsons.html") + p("src/views-breast.html") + p("src/views-more.html") + p("src/views-stroke.html") + p("src/views-bp.html") + p("src/views-symptoms.html") + p("src/views-prevent.html") + p("src/views-legal.html") + "</div>\n");
// Spanish everyday symptom words for the symptom checker (small, so they ship inside the page)
const sxEs = fs.existsSync(__dirname+"/i18n/sx-es.json") ? fs.readFileSync(__dirname+"/i18n/sx-es.json","utf8") : "{}";
const app = "const SX_ES = "+JSON.stringify(JSON.parse(sxEs))+";\n" + ["src/prelude.js","src/conditions.js","src/heart.js","src/diabetes-ui.js","src/lung-ui.js","src/parkinsons-ui.js","src/breast-ui.js","src/more-ui.js","src/stroke-ui.js","src/bp-ui.js","src/symptoms-kb.js","src/symptoms-ui.js","src/prevent-ui.js","src/legal-ui.js","src/app.js","src/i18n.js"].map(p).join("\n");
// Leaflet 1.9.4 (BSD-2-Clause, see src/vendor/LEAFLET-LICENSE): stylesheet inlined, script from cdnjs (the phone app swaps in a local copy)
const leafletCss = "<style>/* Leaflet 1.9.4 */\n" + p("src/vendor/leaflet.css") + "</style>\n";
// integrity: the browser refuses the file unless it matches Leaflet 1.9.4 byte for byte (checked against the npm copy)
const leafletJs = '<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js" integrity="sha512-BwHfrr4c9kmRkLw6iXFdzcdWV/PGkVgiIyIWLLlTSXzWQzxuSg4DiQUCpauz/EWjgk5TYQqX/kvn9pG1NpYfqg==" crossorigin="anonymous" referrerpolicy="no-referrer"></script>\n';
fs.writeFileSync(__dirname+"/early-pulse.html", p("src/head.html").replace("/*FONTS*/", p("src/fonts.css")) + "\n" + leafletCss + views + "\n" + leafletJs + "<script>\n" + models + parkMeta + "</script>\n<script>\n" + app + "</script>\n");
