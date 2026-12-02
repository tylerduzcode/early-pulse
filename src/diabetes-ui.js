/* ================= DIABETES CHECK (separate from the heart check) ================= */
const DIAB_KEY = "earlypulse.diabetes.v1";
let diabHist = loadList(DIAB_KEY);
// Symptoms from the Early Stage Diabetes Risk Prediction dataset; a model trained on it scores them (see EARLY_DIAB)
const DSYMPTOMS = EARLY_DIAB.symptoms.filter(([k])=>k!=="obese");
const CLASSIC = ["urine","thirst","weight","hunger","vision","sores"];
// Symptom model: probability that this symptom pattern belongs to someone with diabetes (obesity comes from BMI)
function symptomModel(d){
  const r={ age:isFinite(d.age)?d.age:null, obese: d.bmi>=30?1:0, ...Object.fromEntries(DSYMPTOMS.map(([k])=>[k, d["s_"+k]?1:0])) };
  let z=EARLY_DIAB.b; EARLY_DIAB.cols.forEach(c=>{ const v=r[c.f]; z+=c.w*((v==null?c.mean:v)-c.mean)/c.sd; });
  return 1/(1+Math.exp(-z));
}

function readDiab(){
  const d={}; ["age","height","weight","hba1c","glucose"].forEach(k=>d[k]=num("d_"+k));
  ["sex","htn","hd","smoking","fasting"].forEach(k=>d[k]=$("d_"+k).value);
  d.diag = on("d_diag");
  d.bmi = (d.height>0 && d.weight>0) ? 703*d.weight/(d.height*d.height) : NaN;
  DSYMPTOMS.forEach(([k])=>d["s_"+k]=on("ds_"+k));
  return d;
}
// Form -> model inputs. Blank or "Don't know" becomes null, which the model treats as average.
function toDiab(d){
  const n=v=>isFinite(v)?v:null, b=v=>v===""?null:+v;
  return { age:n(d.age), bmi:n(d.bmi), sex:d.sex, smoking:d.smoking||null, hypertension:b(d.htn), heart_disease:b(d.hd), hba1c:n(d.hba1c), glucose:n(d.glucose) };
}
function diabPredict(d){
  const m=toDiab(d), full = m.hba1c!==null || m.glucose!==null;
  return { full, ...DIAB.predict(full?DIAB_MODEL.full:DIAB_MODEL.screen, m) };
}

function labVerdict(d){
  const out=[];
  if(isFinite(d.hba1c)) out.push(d.hba1c>=6.5?["bad",`HbA1c ${d.hba1c}% is in the diabetes range (6.5% or higher).`]:d.hba1c>=5.7?["warn",`HbA1c ${d.hba1c}% is in the prediabetes range (5.7–6.4%).`]:["ok",`HbA1c ${d.hba1c}% is normal (below 5.7%).`]);
  if(isFinite(d.glucose)){
    const g=d.glucose;
    if(g<70) out.push(["bad",`Glucose ${g} mg/dL is low.`]);
    else if(d.fasting==="fasting") out.push(g>=126?["bad",`Fasting glucose ${g} mg/dL is in the diabetes range (126 or higher).`]:g>=100?["warn",`Fasting glucose ${g} mg/dL is in the prediabetes range (100–125).`]:["ok",`Fasting glucose ${g} mg/dL is normal.`]);
    else if(d.fasting==="random") out.push(g>=200?["bad",`Random glucose ${g} mg/dL is in the diabetes range (200 or higher).`]:g>=140?["warn",`Random glucose ${g} mg/dL is higher than usual. An HbA1c test gives a clearer answer.`]:["ok",`Random glucose ${g} mg/dL is in the usual range. It can't rule out diabetes by itself.`]);
    else out.push(g>=200?["bad",`Glucose ${g} mg/dL is in the diabetes range even for a random test (200 or higher).`]:g>=126?["warn",`Glucose ${g} mg/dL would be in the diabetes range if fasting (126 or higher).`]:g>=100?["warn",`Glucose ${g} mg/dL would be prediabetes if fasting (100–125).`]:["ok",`Glucose ${g} mg/dL is normal.`]);
  }
  return out;
}

function diabAlert(d, p){
  const bad=[], warn=[];
  const nSym = CLASSIC.filter(k=>d["s_"+k]).length;
  if(d.glucose<54) bad.push(`Glucose ${d.glucose} mg/dL is dangerously low. Take 15 g of fast sugar (juice, glucose tablets) now and recheck in 15 minutes. If confused or unable to swallow, call 911.`);
  else if(d.glucose<70) warn.push(`Glucose ${d.glucose} mg/dL is low. Take 15 g of fast sugar and recheck in 15 minutes.`);
  if(d.glucose>=300) bad.push(`Glucose ${d.glucose} mg/dL is very high. Vomiting, confusion or deep, fast breathing can mean diabetic ketoacidosis: call 911.`);
  const inRange = d.hba1c>=6.5 || d.glucose>=200 || (d.fasting==="fasting" && d.glucose>=126);
  if(inRange && !d.diag && !bad.length) warn.push("A result is in the diabetes range. See a clinician within a few days to confirm with a repeat test.");
  if(nSym>=2 && !d.diag) warn.push(`You marked ${nSym} classic diabetes symptoms. Get an HbA1c or glucose test this week.`);
  if(d.s_weight && d.s_thirst && d.s_urine && !bad.length) warn.push("Thirst, frequent peeing and weight loss together can mean blood sugar is very high. Get tested within a day or two.");
  return {bad, warn};
}

function diabTips(d, p){
  const t=[];
  if(d.diag){
    t.push("Many adults with diabetes aim for an HbA1c under 7%. Ask your care team what target fits you.");
    t.push("Log glucose here when you check it so highs and lows stand out.");
  }
  if(d.bmi>=25){ const lb=Math.round(d.weight*0.07); t.push(`In the Diabetes Prevention Program, a program aiming for about 7% weight loss (around ${lb} lb for you) plus 150 minutes of activity a week cut the risk of type 2 diabetes by 58%.`); }
  else t.push("150 minutes a week of brisk walking or similar activity lowers diabetes risk.");
  if(d.smoking==="current") t.push("Quitting smoking lowers diabetes risk and protects your heart, kidneys and eyes.");
  if(d.htn==="1") t.push("Keeping blood pressure controlled matters even more when blood sugar is high. The Heart check can track it.");
  if(!d.diag && (p>=0.05 || (d.age>=35 && d.bmi>=25)) && !isFinite(d.hba1c))
    t.push("Ask a clinic or pharmacy for an HbA1c test. US guidelines recommend screening adults 35 to 70 who are overweight. Many community health centers offer low-cost tests.");
  return t;
}

function renderDiab(){
  const d=readDiab();
  $("d_bmi").textContent = isFinite(d.bmi) ? `BMI ${d.bmi.toFixed(1)}${d.bmi>=30?" (obese range)":d.bmi>=25?" (overweight range)":d.bmi<18.5?" (underweight range)":" (healthy range)"}` : "Enter height and weight to calculate BMI.";
  const labs=labVerdict(d);
  $("dLabs").innerHTML = labs.length ? `<div class="factors"><h3>Your lab results</h3>${labs.map(([c,t])=>`<span><span class="pill ${c}">${c==="ok"?"Normal":c==="warn"?"Borderline":"Out of range"}</span> <span data-t>${t}</span></span>`).join("")}</div>` : "";
  let p=null;
  if(d.diag){
    $("dNum").textContent="—"; $("dPill").textContent="Already diagnosed"; $("dPill").className="pill info";
    $("dLine").textContent="The prediction model is for people without a diagnosis. Lab alerts and tips still apply.";
    setGauge("darc", 0); $("dFactors").innerHTML="";
  } else {
    const r=diabPredict(d); p=r.p; const pct=p*100;
    $("dNum").textContent = (pct<1?pct.toFixed(1):pct.toFixed(0))+"%";
    const band = pct<5?["Low","ok"]:pct<15?["Elevated","warn"]:pct<40?["High","bad"]:["Very high","bad"];
    $("dPill").textContent=`${band[0]} chance of diabetes`; $("dPill").className="pill "+band[1];
    setGauge("darc", p, band[1]);
    $("dLine").textContent = (r.full?"Full model, using your lab values. ":"Screening model, no blood test needed. Add an HbA1c or glucose result for a sharper estimate. ") + "The average in the data is 8.5%.";
    $("dFactors").innerHTML = barRows(r.contrib.map(c=>[c.label,c.v]), "What the model is weighing", "Learned from 100,000 patients. Red raises the chance, green lowers it (log-odds). \"Don't know\" answers count as average.");
  }
  const {bad,warn}=diabAlert(d,p);
  $("dAlert").innerHTML = bad.length ? `<div class="alert bad"><strong>Act now</strong><ul>${bad.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : warn.length ? `<div class="alert warn"><strong>Follow up soon</strong><ul>${warn.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : `<div class="alert ok"><strong>No urgent warning signs</strong><span>Recheck yearly, or sooner if symptoms appear.</span></div>`;
  const anySym = DSYMPTOMS.some(([k])=>d["s_"+k]);
  if(anySym){
    const sp=symptomModel(d), m=EARLY_DIAB.metrics;
    $("dSym").innerHTML = `<h3>Symptom model</h3><div class="erow"><span>Symptoms match diabetes</span><span class="bar"><i style="width:${(sp*100).toFixed(1)}%;background:${sp>=.5?"var(--bad)":"var(--accent-3)"}"></i></span><span class="v">${(sp*100).toFixed(0)}%</span></div><span class="note">A second model, trained on ${m.n} people at a diabetes hospital, scores only your symptoms. It was right for ${(m.accuracy*100).toFixed(0)}% of people it hadn't seen. Most people in that study had diabetes, so this number runs high; treat it as "do my symptoms look like diabetes", not your real chance.</span>`;
  } else $("dSym").innerHTML = "";
  $("dTips").innerHTML = diabTips(d,p).map(x=>`<li>${x}</li>`).join("");
  renderDiabHistory();
  return {d,p};
}

function renderDiabCard(){
  const pc=v=>(v*100).toFixed(0)+"%", s=DIAB_MODEL.screen.metrics, f=DIAB_MODEL.full.metrics;
  $("dStats").innerHTML = [
    [(s.nTrain+s.nTest).toLocaleString(),"patients"],[s.auc.toFixed(2),"screening model AUC (no labs)"],[f.auc.toFixed(2),"full model AUC (with HbA1c + glucose)"],
    [pc(s.atScreen.sensitivity),"of diabetics flagged by screening at 15%+"],[pc(f.atScreen.sensitivity),"of diabetics flagged by full model at 15%+"],[pc(f.atScreen.specificity),"of non-diabetics cleared by full model"],
  ].map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
  const w=m=>m.cols.map(c=>[DIAB.LABEL[c.f],c.w]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  $("dLearnedScreen").innerHTML = barRows(w(DIAB_MODEL.screen), "Screening model weights");
  $("dLearnedFull").innerHTML = barRows(w(DIAB_MODEL.full), "Full model weights", "Per one standard deviation. Age has a curve term because risk rises with age, then levels off.");
}

function renderDiabHistory(){
  const rows=diabHist.slice(-10).reverse(), pc=v=>isNum(v)?(v*100).toFixed(v<0.01?1:0)+"%":"–";
  $("dHistNote").textContent = diabHist.length ? `${diabHist.length} saved` : "No saved checks yet";
  $("dHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Weight</th><th>BMI</th><th>HbA1c</th><th>Glucose</th><th>Chance</th><th>Model</th></tr>` +
    rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.weight)}</td><td>${isNum(h.bmi)?h.bmi.toFixed(1):"–"}</td><td>${show(h.hba1c)}</td><td>${show(h.glucose)}</td><td>${pc(h.p)}</td><td>${h.model||"–"}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check to start tracking weight, labs and your result over time.</td></tr>`;
}

$("dSymChks").innerHTML = DSYMPTOMS.map(([k,l])=>`<label class="chk"><input type="checkbox" id="ds_${k}"> ${l}</label>`).join("");
$("dform").addEventListener("input",renderDiab);
$("dform").addEventListener("change",renderDiab);
$("dform").addEventListener("submit",e=>{
  e.preventDefault();
  const {d,p}=renderDiab();
  const rec=clean({date:fmtDate(new Date()), weight:d.weight, bmi:d.bmi, hba1c:d.hba1c, glucose:d.glucose, p, model: d.diag?"diagnosed":(isFinite(d.hba1c)||isFinite(d.glucose))?"full":"screening"});
  diabHist.push(rec);
  $("d_saveMsg").textContent = saveList(DIAB_KEY, diabHist) ? `Saved diabetes check for ${rec.date}.` : "Saved for this visit only. This browser is blocking storage.";
  renderDiabHistory();
});
$("d_clear").addEventListener("click",()=>{ diabHist=[]; saveList(DIAB_KEY, diabHist); $("d_saveMsg").textContent="Diabetes history cleared."; renderDiabHistory(); });
