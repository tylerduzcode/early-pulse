/* Diabetes model shared code: the same encoder runs in Node (training) and in the app (prediction).
   Data: diabetes_prediction_dataset.csv (100,000 patients). */
const DIAB = (() => {
  // Each feature: how to read it from a record. null means unknown -> neutral (training mean).
  const SMOKE = ["never", "former", "current"];   // "ever" and "not current" fold into former; "No Info" = unknown
  const FEATURES = {
    screen: ["age", "age2", "bmi", "female", "hypertension", "heart_disease", ...SMOKE.map(s => "smoke_" + s)],
    full:   ["age", "age2", "bmi", "female", "hypertension", "heart_disease", ...SMOKE.map(s => "smoke_" + s), "hba1c", "glucose"],
  };
  const LABEL = { age: "Age", age2: "Age (curve)", bmi: "BMI", female: "Sex", hypertension: "High blood pressure", heart_disease: "Heart disease",
    smoke_never: "Never smoked", smoke_former: "Former smoker", smoke_current: "Current smoker", hba1c: "HbA1c", glucose: "Blood glucose" };

  // rec: {age, bmi, sex:"Female"|"Male"|null, hypertension:0/1/null, heart_disease:0/1/null, smoking:"never"|"former"|"current"|null, hba1c, glucose}
  function raw(rec, f) {
    const n = v => (v === null || v === undefined || !isFinite(v)) ? null : +v;
    switch (f) {
      case "age": return n(rec.age);
      case "age2": return n(rec.age) === null ? null : (rec.age / 10) ** 2;
      case "bmi": return n(rec.bmi);
      case "female": return rec.sex === "Female" ? 1 : rec.sex === "Male" ? 0 : null;
      case "hypertension": return n(rec.hypertension);
      case "heart_disease": return n(rec.heart_disease);
      case "hba1c": return n(rec.hba1c);
      case "glucose": return n(rec.glucose);
      default: if (f.startsWith("smoke_")) return rec.smoking ? (rec.smoking === f.slice(6) ? 1 : 0) : null;
    }
  }
  function fromCSVRow(r) {
    const sm = { never: "never", former: "former", ever: "former", "not current": "former", current: "current" }[r.smoking_history] || null;
    return { age: +r.age, bmi: +r.bmi, sex: r.gender === "Other" ? null : r.gender, hypertension: +r.hypertension, heart_disease: +r.heart_disease,
      smoking: sm, hba1c: +r.HbA1c_level, glucose: +r.blood_glucose_level, y: +r.diabetes };
  }
  // model: {kind, cols:[{f, mean, sd, w}], b}
  function predict(model, rec) {
    let z = model.b; const contrib = [];
    model.cols.forEach(c => { const v = raw(rec, c.f); const x = v === null ? 0 : (v - c.mean) / c.sd; z += c.w * x; contrib.push({ f: c.f, label: LABEL[c.f], v: c.w * x }); });
    // group smoking columns and the two age terms so the app shows one bar each
    const g = {}; contrib.forEach(c => { const k = c.f.startsWith("smoke_") ? "Smoking" : c.f.startsWith("age") ? "Age" : c.label; g[k] = (g[k] || 0) + c.v; });
    return { p: 1 / (1 + Math.exp(-z)), contrib: Object.entries(g).map(([label, v]) => ({ label, v })).filter(c => Math.abs(c.v) > 0.02).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)) };
  }
  return { FEATURES, LABEL, raw, fromCSVRow, predict };
})();
if (typeof module !== "undefined") module.exports = DIAB;
