/* ================= BLOOD PRESSURE CHECK ================= */
const BP_KEY = "earlypulse.bp.v1";
let bpHist = loadList(BP_KEY);
const BPSYM = [["chest","Chest pain"],["breath","Short of breath"],["back","Back pain"],["numb","Numbness or weakness"],["vision","Change in vision"],["speech","Trouble speaking"],["headache","Severe headache"]];
// AHA/ACC 2017 categories
function bpCategory(s,d){
  if(s>180||d>120) return ["Hypertensive crisis","bad",4];
  if(s>=140||d>=90) return ["Stage 2 high blood pressure","bad",3];
  if(s>=130||d>=80) return ["Stage 1 high blood pressure","warn",2];
  if(s>=120) return ["Elevated","warn",1];
  return ["Normal","ok",0];
}
// Typical drop in systolic pressure for people with high blood pressure (AHA/ACC 2017 guideline estimates)
const BPLIFE = [["DASH eating plan (fruit, vegetables, low-fat dairy)",11],["Aerobic exercise, 90–150 minutes a week",6,"5–8"],["Cutting salt (sodium) by 1,000 mg a day",5],["Losing weight",1,"per 2 lb (1 kg) lost"],["Cutting back to 2 drinks a day or fewer (men), 1 (women)",4],["More potassium (bananas, beans, potatoes) unless you have kidney disease",4]];
function readBP(){
  const b={}; ["s1","d1","s2","d2","s3","d3","age","height","weight","hr","cigs","chol","gluc"].forEach(k=>b[k]=num("bp_"+k));
  b.sex=$("bp_sex").value; b.diab=on("bp_diab"); b.meds=on("bp_meds"); BPSYM.forEach(([k])=>b[k]=on("bp_"+k));
  const pairs=[[b.s1,b.d1],[b.s2,b.d2],[b.s3,b.d3]].filter(([s,d])=>isFinite(s)&&isFinite(d));
  b.n=pairs.length; b.sys=pairs.length?Math.round(pairs.reduce((a,p)=>a+p[0],0)/pairs.length):NaN; b.dia=pairs.length?Math.round(pairs.reduce((a,p)=>a+p[1],0)/pairs.length):NaN;
  b.bmi=b.height>0&&b.weight>0?703*b.weight/(b.height*b.height):NaN;
  return b;
}
function bpModel(b){
  const n=v=>isFinite(v)?v:null;
  const r={ age:n(b.age), male:b.sex==="M"?1:0, smoker:isFinite(b.cigs)?(b.cigs>0?1:0):null, cigs:n(b.cigs), diabetes:b.diab?1:0, chol:n(b.chol), bmi:n(b.bmi), hr:n(b.hr), logGlucose:isFinite(b.gluc)?Math.log(b.gluc):null };
  let z=BP_MODEL.b; const c=[];
  BP_MODEL.cols.forEach(col=>{ const x=r[col.f]==null?0:(r[col.f]-col.mean)/col.sd; z+=col.w*x; c.push([BPLABEL[col.f],col.w*x]); });
  return { p:1/(1+Math.exp(-z)), contrib:c.filter(x=>Math.abs(x[1])>0.02).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])) };
}
const BPLABEL={age:"Age",male:"Sex",smoker:"Smoking",cigs:"Cigarettes per day",diabetes:"Diabetes",chol:"Cholesterol",bmi:"BMI",hr:"Resting heart rate",logGlucose:"Blood glucose"};
function renderBP(){
  const b=readBP(), sym=BPSYM.filter(([k])=>b[k]);
  const cat = b.n ? bpCategory(b.sys,b.dia) : null;
  let alert;
  if(cat && cat[2]===4 && sym.length) alert=["bad","Call 911 now",`A blood pressure of ${b.sys}/${b.dia} with ${sym.map(([,l])=>l.toLowerCase()).join(", ")} can mean organ damage (a hypertensive emergency). Don't drive yourself.`];
  else if(sym.some(([k])=>["numb","speech","vision"].includes(k))) alert=["bad","Call 911 now","Numbness, weakness, trouble speaking or vision changes can be a stroke, whatever your blood pressure. Note the time they started."];
  else if(cat && cat[2]===4) alert=["warn","Recheck in 5 minutes",`${b.sys}/${b.dia} is in the crisis range. Sit quietly and measure again. If it's still above 180/120, contact your clinician today. Call 911 if any symptoms start.`];
  else if(cat && cat[2]===3) alert=["warn","See a clinician soon",`An average of ${b.sys}/${b.dia} is stage 2 high blood pressure. Make an appointment within a month${b.meds?" to review your treatment":""}; most people at this level need medicine as well as lifestyle changes.`];
  else if(cat && cat[2]===2) alert=["warn","Bring this up at your next visit",`An average of ${b.sys}/${b.dia} is stage 1. Lifestyle changes help a lot here, and your clinician will consider medicine based on your overall heart risk.`];
  else if(cat) alert=["ok",cat[2]===1?"Slightly above normal":"Your readings are normal",cat[2]===1?"Elevated pressure often rises over time. The changes below can bring it back to normal.":"Keep checking at least once a year, more often if you have diabetes or kidney disease."];
  else alert=["ok","No reading entered","Measure your blood pressure if you can: it's the only way to know. The model below estimates your chances in the meantime."];
  $("bpAlert").innerHTML=`<div class="alert ${alert[0]}"><strong>${alert[1]}</strong><span>${alert[2]}</span></div>`;
  $("bpCat").innerHTML = cat ? `<div class="factors"><h3>Your average of ${b.n} reading${b.n>1?"s":""}</h3><div class="erow"><span><strong style="font-family:var(--mono)">${b.sys}/${b.dia}</strong></span><span class="bar"><i style="width:${Math.min(100,(b.sys-80)/1.2).toFixed(0)}%;background:var(--${cat[1]})"></i></span><span class="v">${cat[0].replace(" high blood pressure","")}</span></div><span class="note">Categories from the 2017 American Heart Association guideline. One high reading isn't a diagnosis; readings on several days are.</span></div>` : "";
  if(b.meds){
    $("bpNum").textContent="—"; $("bpPill").textContent="Already treated"; $("bpPill").className="pill info"; setGauge("bparc",0);
    $("bpLine").textContent="The estimate is for people who haven't been diagnosed. For most adults on treatment the goal is under 130/80."; $("bpFactors").innerHTML="";
  } else {
    const m=bpModel(b), pct=m.p*100, base=BP_MODEL.metrics.baseRate*100;
    $("bpNum").textContent=pct.toFixed(0)+"%";
    const band=pct<20?["Lower than average","ok"]:pct<45?["About average","warn"]:["Higher than average","bad"];
    $("bpPill").textContent=band[0]; $("bpPill").className="pill "+band[1]; setGauge("bparc",m.p,band[1]);
    $("bpLine").textContent=`Chance of a reading of 140/90 or higher, from people like you in the Framingham study (average ${base.toFixed(0)}%). ${cat?"Your actual readings matter more than this estimate.":pct>=20?"Worth getting measured soon.":"Still worth a yearly check."}`;
    $("bpFactors").innerHTML=barRows(m.contrib,"What the model is weighing","Red raises the chance, green lowers it (log-odds). Blank answers count as average.");
  }
  $("bpLife").innerHTML = BPLIFE.map(([l,mm,unit])=>`<div class="erow"><span>${l}</span><span class="bar"><i style="width:${(mm/11*100).toFixed(0)}%;background:var(--ok)"></i></span><span class="v">−${/^\d/.test(unit||"")?unit:mm} mmHg${unit&&!/^\d/.test(unit)?" "+unit.replace("per ","/"):""}</span></div>`).join("") + `<span class="note">${isFinite(b.bmi)&&b.bmi>=25?`At your weight, losing 10 lb could lower your top number by about 5 points. `:""}Changes add up: two or three together can equal a blood pressure medicine.</span>`;
  renderBPHistory();
  return {b,cat};
}
function renderBPCard(){
  const x=BP_MODEL.metrics;
  $("bpStats").innerHTML=[[x.n.toLocaleString(),`people (${(x.baseRate*100).toFixed(0)}% with high blood pressure)`],[x.testAUC.toFixed(2),`AUC on ${x.nTest} test people`],[x.ageOnlyAUC.toFixed(2),"AUC using age alone"],[(x.specificity*100).toFixed(0)+"%","of people without high BP cleared at 50%"]]
    .map(([v,t])=>`<div class="stat"><b>${v}</b><small>${t}</small></div>`).join("");
}
function renderBPHistory(){
  const rows=bpHist.slice(-12).reverse();
  $("bpHistNote").textContent = bpHist.length ? `${bpHist.length} saved${bpHist.length>=3?` · average of last 3: ${Math.round(bpHist.slice(-3).reduce((a,h)=>a+h.sys,0)/3)}/${Math.round(bpHist.slice(-3).reduce((a,h)=>a+h.dia,0)/3)}`:""}` : "No saved readings yet";
  $("bpHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Average</th><th>Readings</th><th>Category</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.sys)}/${show(h.dia)}</td><td>${show(h.n)}</td><td style="font-family:var(--body)">${esc(h.cat)}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save readings on different days. A week of morning and evening readings gives your clinician a clear picture.</td></tr>`;
}
$("bpSymChks").innerHTML = BPSYM.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="bp_${k}"> ${l}</label>`).join("");
$("bpform").addEventListener("input",renderBP); $("bpform").addEventListener("change",renderBP);
$("bpform").addEventListener("submit",e=>{ e.preventDefault(); const {b,cat}=renderBP();
  if(!b.n){ $("bp_saveMsg").textContent="Enter at least one reading (top and bottom number) to save."; return; }
  bpHist.push({date:fmtDate(new Date()), sys:b.sys, dia:b.dia, n:b.n, cat:cat[0]});
  $("bp_saveMsg").textContent = saveList(BP_KEY, bpHist) ? `Saved ${b.sys}/${b.dia}.` : "Saved for this visit only. This browser is blocking storage."; renderBPHistory(); });
$("bp_clear").addEventListener("click",()=>{ bpHist=[]; saveList(BP_KEY,bpHist); $("bp_saveMsg").textContent="Blood pressure history cleared."; renderBPHistory(); });
