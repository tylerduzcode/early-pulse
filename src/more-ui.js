/* ================= KIDNEY CHECK ================= */
const KIDNEY_KEY = "earlypulse.kidney.v1";
let kidneyHist = loadList(KIDNEY_KEY);
const KSYM = [["swelling","Swollen ankles, feet or legs"],["appetite","Poor appetite"],["anemia","Told I have anemia (low blood count)"],["foamy","Foamy or bubbly urine"],
  ["night","Peeing more at night"],["itch","Itchy skin all over"],["family","A parent or sibling has kidney disease"],["nsaid","Take ibuprofen or naproxen most days"],["littleurine","Peeing very little or not at all today"]];
// eGFR from creatinine: CKD-EPI 2021 equation (no race term), mL/min/1.73m²
function egfr(cr, age, female){
  const k=female?0.7:0.9, a=female?-0.241:-0.302;
  return 142*Math.min(cr/k,1)**a*Math.max(cr/k,1)**-1.2*0.9938**age*(female?1.012:1);
}
const STAGES = [[90,"G1","Normal or high"],[60,"G2","Mildly decreased"],[45,"G3a","Mild to moderately decreased"],[30,"G3b","Moderately to severely decreased"],[15,"G4","Severely decreased"],[0,"G5","Kidney failure"]];
function readKidney(){
  const k={ age:num("k_age"), sex:$("k_sex").value, htn:$("k_htn").value, dm:$("k_dm").value, cad:$("k_cad").value, creat:num("k_creat"), hemo:num("k_hemo"), prot:$("k_prot").value, gluc:num("k_gluc") };
  KSYM.forEach(([id])=>k[id]=on("k_"+id));
  return k;
}
function kidneyModel(k){
  const b=v=>v===""?null:+v, lg=v=>isFinite(v)&&v>0?Math.log(v):null;
  const r={ age:isFinite(k.age)?k.age:null, htn:b(k.htn), dm:b(k.dm), cad:b(k.cad), poorAppetite:k.appetite?1:0, swelling:k.swelling?1:0, anemia:k.anemia?1:0,
    creatinine:lg(k.creat), hemoglobin:isFinite(k.hemo)?k.hemo:null, urineProtein:k.prot===""?null:+k.prot, urineSG:null, glucose:lg(k.gluc), urea:null };
  const full = r.creatinine!=null || r.hemoglobin!=null || r.urineProtein!=null, m=full?KIDNEY_MODEL.full:KIDNEY_MODEL.screen;
  let z=m.b; const contrib=[];
  m.cols.forEach(c=>{ const x=r[c.f]==null?0:(r[c.f]-c.mean)/c.sd; z+=c.w*x; contrib.push([KLABEL[c.f]||c.f, c.w*x]); });
  return { p:1/(1+Math.exp(-z)), full, contrib:contrib.filter(c=>Math.abs(c[1])>0.02).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])) };
}
const KLABEL={age:"Age",htn:"High blood pressure",dm:"Diabetes",cad:"Heart disease",poorAppetite:"Poor appetite",swelling:"Swelling",anemia:"Anemia",creatinine:"Creatinine",hemoglobin:"Hemoglobin",urineProtein:"Urine protein",urineSG:"Urine concentration",glucose:"Blood glucose",urea:"Urea"};
function renderKidney(){
  const k=readKidney(), m=kidneyModel(k), pct=m.p*100;
  const e = isFinite(k.creat)&&isFinite(k.age) ? egfr(k.creat, k.age, k.sex==="F") : null, st = e==null?null:STAGES.find(s=>e>=s[0]);
  const now=[], soon=[];
  if(k.littleurine) now.push("Peeing very little or nothing can mean the kidneys have suddenly stopped working. Get care today, or call 911 if you're also confused, short of breath or very swollen.");
  if(e!=null && e<15) now.push(`An eGFR of ${e.toFixed(0)} is in the kidney failure range. Contact your clinician or a kidney specialist today.`);
  if(e!=null && e>=15 && e<30) soon.push(`An eGFR of ${e.toFixed(0)} means severely reduced kidney function. Ask to see a kidney specialist (nephrologist) soon.`);
  if(e!=null && e>=30 && e<60) soon.push(`An eGFR of ${e.toFixed(0)} is below 60. If a repeat test in 3 months is also below 60, that's chronic kidney disease.`);
  if(k.prot!=="" && +k.prot>=1) soon.push("Protein in the urine can be an early sign of kidney damage. Ask for a urine albumin-to-creatinine test (ACR) to confirm.");
  if(isFinite(k.hemo) && k.hemo<10) soon.push(`Hemoglobin of ${k.hemo} g/dL is low (anemia), which can come with kidney disease.`);
  if(!now.length && !soon.length && pct>=50) soon.push("Your answers look like the kidney disease patients in the data. Ask for two simple tests: a blood creatinine (eGFR) and a urine ACR.");
  $("kAlert").innerHTML = now.length ? `<div class="alert bad"><strong>Get care today</strong><ul>${now.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : soon.length ? `<div class="alert warn"><strong>Make an appointment soon</strong><ul>${soon.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : `<div class="alert ok"><strong>No warning signs</strong><span>Kidney disease is usually silent early on, so testing matters more than symptoms.</span></div>`;
  $("kNum").textContent=(pct<1?pct.toFixed(1):pct.toFixed(0))+"%";
  const band=pct<15?["Low match","ok"]:pct<50?["Some match","warn"]:["Strong match","bad"];
  $("kPill").textContent=band[0]+" to kidney disease"; $("kPill").className="pill "+band[1]; setGauge("karc", m.p, band[1]);
  $("kLine").textContent = m.full ? "Full model, using your lab results." : "Screening model, no tests needed. Add a creatinine or urine result for a sharper estimate.";
  $("kEgfr").innerHTML = st ? `<div class="factors"><h3>Kidney function (eGFR)</h3><div class="erow"><span>eGFR ${e.toFixed(0)} · stage ${st[1]}</span><span class="bar"><i style="width:${Math.min(100,e/1.2).toFixed(1)}%;background:${e>=60?"var(--ok)":e>=30?"var(--warn)":"var(--bad)"}"></i></span><span class="v">${st[2]}</span></div><span class="note">Calculated from your creatinine, age and sex. Above 60 is normal for most people; one low result should be repeated.</span></div>` : "";
  $("kFactors").innerHTML = barRows(m.contrib, "What the model is weighing", "Red raises the match, green lowers it (log-odds). Unknown answers count as average.");
  const tips=[];
  if(k.dm==="1"||k.htn==="1"||k.age>=60||k.family) tips.push("With diabetes, high blood pressure, age 60+ or family history, ask for a yearly eGFR blood test and urine ACR test. Both are cheap and catch kidney disease years before symptoms.");
  if(k.htn==="1") tips.push("Keeping blood pressure under control is the best way to protect your kidneys. The Heart check can track it.");
  if(k.dm==="1") tips.push("Keeping blood sugar in your target range protects your kidneys. Some newer diabetes medicines (SGLT2 inhibitors) also slow kidney disease; ask your clinician.");
  if(k.nsaid) tips.push("Taking ibuprofen or naproxen often can harm the kidneys. Ask about safer pain relief.");
  tips.push("Drink water when thirsty, limit salt, and don't smoke.");
  $("kTips").innerHTML=tips.map(t=>`<li>${t}</li>`).join("");
  renderKidneyHistory();
  return {k,m,e};
}
function renderKidneyCard(){
  const pc=v=>(v*100).toFixed(0)+"%", s=KIDNEY_MODEL.screen.metrics, f=KIDNEY_MODEL.full.metrics;
  $("kStats").innerHTML=[[KIDNEY_MODEL.n,"patients (250 with kidney disease)"],[pc(s.accuracy),"screening model on 80 test patients (no labs)"],[pc(s.sensitivity),"of kidney disease caught by screening"],[pc(f.accuracy),"full model with labs (see note)"]]
    .map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
}
function renderKidneyHistory(){
  const rows=kidneyHist.slice(-10).reverse();
  $("kHistNote").textContent = kidneyHist.length ? `${kidneyHist.length} saved` : "No saved checks yet";
  $("kHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Creatinine</th><th>eGFR</th><th>Urine protein</th><th>Match</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.creat)}</td><td>${isNum(h.egfr)?h.egfr.toFixed(0):"–"}</td><td>${h.prot===""||h.prot==null?"–":(+h.prot?h.prot+"+":"Neg")}</td><td>${isNum(h.p)?(h.p*100).toFixed(0)+"%":"–"}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check each time you get kidney labs to watch your eGFR over time.</td></tr>`;
}
$("kSymChks").innerHTML = KSYM.map(([k,l])=>`<label class="chk${k==="littleurine"?" sym":""}"><input type="checkbox" id="k_${k}"${k==="swelling"?" checked":""}> ${l}</label>`).join("");
$("kform").addEventListener("input",renderKidney); $("kform").addEventListener("change",renderKidney);
$("kform").addEventListener("submit",e=>{ e.preventDefault(); const {k,m,e:g}=renderKidney();
  kidneyHist.push(clean({date:fmtDate(new Date()), creat:k.creat, egfr:g, prot:k.prot, p:m.p}));
  $("k_saveMsg").textContent = saveList(KIDNEY_KEY, kidneyHist) ? "Saved kidney check." : "Saved for this visit only. This browser is blocking storage."; renderKidneyHistory(); });

/* ================= THYROID CHECK ================= */
const THY_KEY = "earlypulse.thyroid.v1";
let thyHist = loadList(THY_KEY);
const THIST = [["onThyroxine","Take thyroid hormone (levothyroxine)"],["onAntithyroid","Take antithyroid medicine (methimazole)"],["surgery","Had thyroid surgery or radioactive iodine"],["goitre","Swelling at the front of the neck"],["pregnant","Pregnant"]];
const THYPO = [["tired","Tired all the time"],["cold","Feel cold when others don't"],["gain","Weight gain without eating more"],["constip","Constipation"],["dry","Dry skin or thinning hair"],["slow","Slow heartbeat or slowed thinking"],["low","Low mood"]];
const THYPER = [["loss","Weight loss despite a good appetite"],["heat","Feel hot, sweating a lot"],["racing","Racing or pounding heartbeat"],["tremor","Shaky hands"],["anxious","Anxious, irritable or restless"],["bowel","More frequent bowel movements"],["eyes","Bulging, gritty or irritated eyes"]];
const TURG = [["fever","High fever"],["confused","Confused or very drowsy"],["veryfast","Heart racing over 140, or chest pain"]];
function readThy(){ const t={ age:num("t_age"), sex:$("t_sex").value, tsh:num("t_tsh") }; [...THIST,...THYPO,...THYPER,...TURG].forEach(([k])=>t[k]=on("t_"+k)); return t; }
function thyModel(t){
  const r={ age:isFinite(t.age)?t.age:null, female:t.sex==="F"?1:0, onThyroxine:t.onThyroxine?1:0, onAntithyroid:t.onAntithyroid?1:0, pregnant:t.pregnant?1:0, surgery:t.surgery?1:0, goitre:t.goitre?1:0,
    logTSH:isFinite(t.tsh)?Math.log(t.tsh+0.01):null, T3:null, TT4:null, FTI:null, T4U:null };
  const z=THY_MODEL.b.map((b,k)=>THY_MODEL.cols.reduce((s,c)=>s+c.w[k]*(r[c.f]==null?0:(r[c.f]-c.mean)/c.sd),b));
  const mx=Math.max(...z), e=z.map(v=>Math.exp(v-mx)), s=e.reduce((a,b)=>a+b,0); return e.map(v=>v/s);
}
function renderThy(){
  const t=readThy(), nHypo=THYPO.filter(([k])=>t[k]).length, nHyper=THYPER.filter(([k])=>t[k]).length;
  const now=[], soon=[];
  if((t.fever||t.veryfast) && (nHyper>=2||t.onAntithyroid) && (t.confused||t.veryfast)) now.push("Fever, a very fast heartbeat or confusion with an overactive thyroid can be a thyroid storm, which is an emergency. Call 911.");
  else if(t.confused && (nHypo>=3||t.onThyroxine)) now.push("Confusion or extreme drowsiness with signs of an underactive thyroid can be dangerous. Call 911.");
  else if(t.veryfast) now.push("A heart rate over 140 at rest or chest pain needs emergency care. Call 911.");
  if(isFinite(t.tsh)){
    if(t.tsh>10) soon.push(`TSH of ${t.tsh} is high, which usually means an underactive thyroid${t.onThyroxine?" or a dose that's too low":""}.`);
    else if(t.tsh>4.5) soon.push(`TSH of ${t.tsh} is mildly high. It's often rechecked with a free T4 test in a few weeks.`);
    else if(t.tsh<0.1) soon.push(`TSH of ${t.tsh} is very low, which usually means an overactive thyroid${t.onThyroxine?" or a dose that's too high":""}.`);
    else if(t.tsh<0.4) soon.push(`TSH of ${t.tsh} is mildly low. Ask about rechecking with free T4 and T3.`);
  } else if(nHypo>=3||nHyper>=3||t.goitre) soon.push("Your symptoms are worth a simple blood test. Ask for a TSH test (and free T4).");
  if(t.eyes) soon.push("Eye bulging or irritation with an overactive thyroid (Graves' disease) should be checked by a doctor.");
  $("tAlert").innerHTML = now.length ? `<div class="alert bad"><strong>Call 911 now</strong><ul>${now.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : soon.length ? `<div class="alert warn"><strong>Make an appointment soon</strong><ul>${soon.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : `<div class="alert ok"><strong>No warning signs</strong><span>${isFinite(t.tsh)?`TSH of ${t.tsh} is in the usual range (about 0.4–4.5).`:"Nothing you entered points strongly to a thyroid problem."}</span></div>`;
  $("tPattern").innerHTML = `<h3>Symptom pattern</h3><div class="erow"><span>Underactive signs</span><span class="bar"><i style="width:${(nHypo/7*100).toFixed(0)}%;background:var(--accent-2)"></i></span><span class="v">${nHypo} of 7</span></div><div class="erow"><span>Overactive signs</span><span class="bar"><i style="width:${(nHyper/7*100).toFixed(0)}%;background:var(--warn)"></i></span><span class="v">${nHyper} of 7</span></div><span class="note">These symptoms are common and have many causes, so they point to a blood test, not an answer.</span>`;
  if(isFinite(t.tsh)){
    const p=thyModel(t);
    $("tModel").innerHTML = `<h3>Thyroid model (uses your TSH)</h3>${THY_MODEL.classes.map((c,i)=>`<div class="erow"><span>${c}</span><span class="bar"><i style="width:${(p[i]*100).toFixed(1)}%;background:${i===p.indexOf(Math.max(...p))?"var(--accent)":"var(--accent-3)"}"></i></span><span class="v">${(p[i]*100).toFixed(0)}%</span></div>`).join("")}<span class="note">Trained on 2,793 patients; right for ${(THY_MODEL.accuracy*100).toFixed(0)}% of 967 test patients.</span>`;
  } else $("tModel").innerHTML = `<p class="note">Enter a TSH result to run the thyroid model.</p>`;
  const tips=[];
  if(t.onThyroxine) tips.push("Take levothyroxine on an empty stomach, 30–60 minutes before breakfast, and not with calcium or iron. Your TSH is usually checked 6–8 weeks after any dose change.");
  if(t.pregnant) tips.push("Thyroid levels matter a lot in pregnancy. Make sure your prenatal care includes a TSH test.");
  if(nHypo+nHyper>=2 && !isFinite(t.tsh)) tips.push("A TSH blood test is cheap and widely available, including at many community health centers.");
  tips.push("Both underactive and overactive thyroid are very treatable once diagnosed.");
  $("tTips").innerHTML=tips.map(x=>`<li>${x}</li>`).join("");
  renderThyHistory();
  return {t, nHypo, nHyper};
}
function renderThyCard(){
  const m=THY_MODEL, pc=v=>(v*100).toFixed(0)+"%";
  $("tStats").innerHTML=[[(m.nTrain+m.nTest).toLocaleString(),"patients"],[pc(m.accuracy),`accuracy on ${m.nTest} test patients`],[pc(m.recall[1]),"of underactive cases caught"],[pc(m.recall[2]),"of overactive cases caught"]]
    .map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
}
function renderThyHistory(){
  const rows=thyHist.slice(-10).reverse();
  $("tHistNote").textContent = thyHist.length ? `${thyHist.length} saved` : "No saved checks yet";
  $("tHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>TSH</th><th>Underactive signs</th><th>Overactive signs</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.tsh)}</td><td>${h.hypo}</td><td>${h.hyper}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check after each TSH test to see the trend.</td></tr>`;
}
$("tHistChks").innerHTML = THIST.map(([k,l])=>`<label class="chk"><input type="checkbox" id="t_${k}"> ${l}</label>`).join("");
$("tHypoChks").innerHTML = THYPO.map(([k,l])=>`<label class="chk"><input type="checkbox" id="t_${k}"${["tired","cold","gain"].includes(k)?" checked":""}> ${l}</label>`).join("");
$("tHyperChks").innerHTML = THYPER.map(([k,l])=>`<label class="chk"><input type="checkbox" id="t_${k}"> ${l}</label>`).join("");
$("tUrgChks").innerHTML = TURG.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="t_${k}"> ${l}</label>`).join("");
$("tform").addEventListener("input",renderThy); $("tform").addEventListener("change",renderThy);
$("tform").addEventListener("submit",e=>{ e.preventDefault(); const {t,nHypo,nHyper}=renderThy();
  thyHist.push(clean({date:fmtDate(new Date()), tsh:t.tsh, hypo:nHypo, hyper:nHyper}));
  $("t_saveMsg").textContent = saveList(THY_KEY, thyHist) ? "Saved thyroid check." : "Saved for this visit only. This browser is blocking storage."; renderThyHistory(); });
