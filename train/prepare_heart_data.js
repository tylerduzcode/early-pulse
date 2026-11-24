// Combines the UCI Heart Disease data (920 patients) with the Cardiovascular Disease Dataset
// (1,000 patients from a multispecialty hospital in India, Mendeley Data) into data/heart-combined.csv,
// using the UCI column format. Codes follow the dataset's description PDF.
// Usage: node train/prepare_heart_data.js
const fs = require("fs"), path = require("path");
const D = path.join(__dirname, "..", "data");
const uci = fs.readFileSync(path.join(D, "heart.csv"), "utf8").trim().split(/\r?\n/);
const src = fs.readFileSync(path.join(D, "cardio_raw", "Cardiovascular_Disease_Dataset", "Cardiovascular_Disease_Dataset.csv"), "utf8").trim().split(/\r?\n/);
const head = src[0].split(",");
const CP = ["typical angina", "atypical angina", "non-anginal", "asymptomatic"];
const ECG = ["normal", "st-t abnormality", "lv hypertrophy"];
const SLOPE = { 1: "upsloping", 2: "flat", 3: "downsloping" };           // 0 isn't a defined code -> not recorded
let id = 10000;
const rows = src.slice(1).map(l => {
  const v = Object.fromEntries(l.split(",").map((x, i) => [head[i], x.trim()]));
  const chol = +v.serumcholestrol > 0 ? v.serumcholestrol : "";          // 0 means not measured
  return [++id, v.age, v.gender === "1" ? "Male" : "Female", "India", CP[+v.chestpain] ?? "", v.restingBP, chol,
    v.fastingbloodsugar === "1" ? "TRUE" : "FALSE", ECG[+v.restingrelectro] ?? "", v.maxheartrate, v.exerciseangia === "1" ? "TRUE" : "FALSE",
    v.oldpeak, SLOPE[v.slope] ?? "", v.noofmajorvessels, "", v.target].join(",");   // thal not recorded; num = 0/1 (severity unknown)
});
fs.writeFileSync(path.join(D, "heart-combined.csv"), [...uci, ...rows].join("\n") + "\n");
console.log(`heart-combined.csv: ${uci.length - 1} UCI + ${rows.length} India = ${uci.length - 1 + rows.length} patients`);
