// Builds early-pulse.html from the files in src/ plus ml.js, diabetes.js and the trained diabetes weights.
//   src/head.html       title, fonts, styles
//   src/views.html      markup: home picker, heart check, diabetes check
//   src/prelude.js      shared helpers
//   src/conditions.js   symptom knowledge base (heart check)
//   src/heart.js        heart check logic
//   src/diabetes-ui.js  diabetes check logic
//   src/app.js          switches between the checks
const fs=require("fs"), p=f=>fs.readFileSync(__dirname+"/"+f,"utf8");
const strip=s=>s.replace(/if \(typeof module[^\n]*\n?/,"");
const m=JSON.parse(p("diabetes-model.json"));
const models = strip(p("ml.js")) + "\n" + strip(p("diabetes.js")) + "\nconst DIAB_MODEL=" + JSON.stringify({screen:m.screen,full:m.full}) + ";\n";
const app = ["src/prelude.js","src/conditions.js","src/heart.js","src/diabetes-ui.js","src/app.js"].map(p).join("\n");
fs.writeFileSync(__dirname+"/early-pulse.html", p("src/head.html") + "\n" + p("src/views.html") + "\n<script>\n" + models + "</script>\n<script>\n" + app + "</script>\n");
