/* ================= STROKE CHECK ================= */
const STROKE_KEY = "earlypulse.stroke.v1";
let strokeHist = loadList(STROKE_KEY);
const SFAST = [["balance","B: Sudden loss of balance or coordination"],["eyes","E: Sudden vision loss or double vision"],["face","F: Face drooping on one side"],
  ["arm","A: Arm or leg weakness or numbness on one side"],["speech","S: Slurred speech or trouble understanding"],["headache","Sudden, severe headache unlike any before"]];
const SRISK = [["htn","Diagnosed high blood pressure, or take BP medicine"],["afib","Irregular heartbeat (atrial fibrillation)"],["hd","Heart disease or a past heart attack"],
  ["diabetes","Diabetes"],["prior","Had a stroke or mini-stroke before"],["chol","High cholesterol"],["inactive","Rarely exercise"],["alcohol","More than 2 drinks a day"]];
// How much each factor raises stroke risk, from large medical studies (rounded, for explanation only; not from the dataset)
const SEVIDENCE = { htn:["High blood pressure","The biggest preventable cause; roughly doubles to quadruples risk"], afib:["Atrial fibrillation","About 5 times the risk; blood thinners cut it by about two-thirds"],
  prior:["Previous stroke or mini-stroke","The strongest warning sign of another stroke"], current:["Smoking","About doubles the risk; drops within a few years of quitting"],
  diabetes:["Diabetes","About doubles the risk"], hd:["Heart disease","Raises risk, especially after a heart attack"], chol:["High cholesterol","Raises risk of strokes from blocked arteries"],
  obese:["Obesity","Raises risk, mostly through blood pressure and diabetes"], inactive:["Inactivity","Regular activity lowers risk by about a quarter"], alcohol:["Heavy drinking","Raises blood pressure and risk of bleeding strokes"] };
function readStroke(){
  const s={ age:num("st_age"), sex:$("st_sex").value, height:num("st_height"), weight:num("st_weight"), sbp:num("st_sbp"), gluc:num("st_gluc"), smoking:$("st_smoking").value, tia:on("st_tia") };
  [...SFAST,...SRISK].forEach(([k])=>s[k]=on("st_"+k));
  s.bmi = s.height>0 && s.weight>0 ? 703*s.weight/(s.height*s.height) : NaN;
  return s;
}
function strokeModel(s){
  const r={ age:isFinite(s.age)?s.age:null, female:s.sex==="F"?1:0, htn:(s.htn||s.sbp>=140)?1:0, hd:s.hd?1:0,
    logGlucose:isFinite(s.gluc)?Math.log(s.gluc):(s.diabetes?Math.log(180):null), bmi:isFinite(s.bmi)?s.bmi:null,
    smoke_former:s.smoking?(s.smoking==="former"?1:0):null, smoke_current:s.smoking?(s.smoking==="current"?1:0):null };
  let z=STROKE_MODEL.b; STROKE_MODEL.cols.forEach(c=>z+=c.w*(r[c.f]==null?0:(r[c.f]-c.mean)/c.sd));
  const p=1/(1+Math.exp(-z)), band=STROKE_MODEL.ageBands.find(b=>s.age>=b.lo&&s.age<b.hi) || STROKE_MODEL.ageBands[0];
  return { p, band, ratio:p/band.avgPred };
}
function renderStroke(){
  const s=readStroke(), fast=SFAST.filter(([k])=>s[k]);
  let alert;
  if(fast.length) alert=["bad","Call 911 now",`Stroke signs: ${fast.map(([,l])=>l.replace(/^[A-Z]: /,"")).join("; ")}. Note the time they started: clot-busting treatment works best within the first few hours. Don't drive yourself. Many rural hospitals connect to stroke specialists by video (telestroke).`];
  else if(s.tia) alert=["bad","Get care today","Stroke symptoms that went away can be a mini-stroke (TIA). About 1 in 10 people have a full stroke within 3 months, and about half of those happen in the first two days. Go to an emergency department today, or call 911 if symptoms come back."];
  else if(s.sbp>=180) alert=["warn","Check your blood pressure again",`A systolic reading of ${s.sbp} is very high. Rest 5 minutes and recheck. If it's still 180 or higher, contact a clinician today; call 911 if you have any stroke signs, chest pain or a severe headache.`];
  else alert=["ok","No stroke signs right now","Learn BE FAST so you can act quickly for yourself or someone else."];
  $("sAlert").innerHTML=`<div class="alert ${alert[0]}"><strong>${alert[1]}</strong><span>${alert[2]}</span></div>`;
  const m=strokeModel(s), pct=m.p*100;
  $("sNum").textContent=(pct<1?pct.toFixed(1):pct.toFixed(0))+"%";
  const tone = m.ratio<0.8?["Lower than average for your age","ok"]:m.ratio<1.25?["About average for your age","warn"]:["Higher than average for your age","bad"];
  $("sPill").textContent=tone[0]; $("sPill").className="pill "+tone[1]; setGauge("sarc", Math.min(1,m.p/0.3), tone[1]);
  $("sLine").textContent=`Share of people like you in the data who had had a stroke. For ages ${m.band.lo}–${m.band.hi===120?"up":m.band.hi} the average was ${(m.band.avgPred*100).toFixed(1)}%. Mostly driven by age; see the note below.`;
  const mine=[]; if(s.htn||s.sbp>=140) mine.push("htn"); if(s.afib) mine.push("afib"); if(s.prior) mine.push("prior"); if(s.smoking==="current") mine.push("current");
  if(s.diabetes||s.gluc>=200) mine.push("diabetes"); if(s.hd) mine.push("hd"); if(s.chol) mine.push("chol"); if(s.bmi>=30) mine.push("obese"); if(s.inactive) mine.push("inactive"); if(s.alcohol) mine.push("alcohol");
  $("sRisks").innerHTML = mine.length ? `<h3>Your risk factors you can change (from medical research)</h3>${mine.map(k=>`<span><strong>${SEVIDENCE[k][0]}</strong>. <span class="note">${SEVIDENCE[k][1]}</span></span>`).join("")}` : `<h3>Your risk factors you can change</h3><span class="note">None of the main ones from what you entered.</span>`;
  const tips=[];
  if(mine.includes("htn")) tips.push("Get your blood pressure under 130/80 if your clinician agrees. A home cuff and the Heart check make tracking easy.");
  if(s.afib) tips.push("With atrial fibrillation, ask whether you should take a blood thinner. It's one of the most effective ways to prevent stroke.");
  if(!s.afib && s.age>=65) tips.push("After 65, ask for a pulse check for atrial fibrillation at visits. Some smartwatches can spot an irregular rhythm too.");
  if(s.smoking==="current") tips.push("Quitting smoking lowers stroke risk within a few years. Free help: 1-800-QUIT-NOW.");
  if(s.prior) tips.push("After a stroke or mini-stroke, taking prescribed medicines every day (blood thinners, statins, BP pills) is the best protection.");
  tips.push("Teach your family BE FAST and keep your address and medicine list somewhere easy to find. If you live far from a hospital, every minute counts.");
  $("sTips").innerHTML=tips.map(t=>`<li>${t}</li>`).join("");
  renderStrokeHistory();
  return {s,m,alert};
}
function renderStrokeCard(){
  const x=STROKE_MODEL.metrics;
  $("sStats").innerHTML=[[x.n.toLocaleString(),`people (${x.nStroke} had a stroke, ${(x.baseRate*100).toFixed(1)}%)`],[x.testAUC.toFixed(2),"model AUC on 1,022 test people"],[x.ageOnlyAUC.toFixed(2),"AUC using age alone"],[(x.atDouble.sensitivity*100).toFixed(0)+"%","of strokes flagged at twice the average"]]
    .map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
}
function renderStrokeHistory(){
  const rows=strokeHist.slice(-10).reverse();
  $("sHistNote").textContent = strokeHist.length ? `${strokeHist.length} saved` : "No saved checks yet";
  $("sHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Systolic BP</th><th>BMI</th><th>Model</th><th>Result</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.sbp)}</td><td>${isNum(h.bmi)?h.bmi.toFixed(1):"–"}</td><td>${isNum(h.p)?(h.p*100).toFixed(1)+"%":"–"}</td><td style="font-family:var(--body)">${esc(h.title)}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check to track your blood pressure and weight over time.</td></tr>`;
}
$("sFastChks").innerHTML = SFAST.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="st_${k}"> ${l}</label>`).join("");
$("sRiskChks").innerHTML = SRISK.map(([k,l])=>`<label class="chk"><input type="checkbox" id="st_${k}"${k==="htn"?" checked":""}> ${l}</label>`).join("");
$("sform").addEventListener("input",renderStroke); $("sform").addEventListener("change",renderStroke);
$("sform").addEventListener("submit",e=>{ e.preventDefault(); const {s,m,alert}=renderStroke();
  strokeHist.push(clean({date:fmtDate(new Date()), sbp:s.sbp, bmi:s.bmi, p:m.p, title:alert[1]}));
  $("st_saveMsg").textContent = saveList(STROKE_KEY, strokeHist) ? "Saved stroke check." : "Saved for this visit only. This browser is blocking storage."; renderStrokeHistory(); });
