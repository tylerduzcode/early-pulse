/* ================= LUNG DISEASE CHECK (symptoms; separate from the X-ray check) ================= */
const LUNG_KEY = "earlypulse.lungs.v1";
let lungHist = loadList(LUNG_KEY);
let lungSelected = null;
const LSYM = [["fever","Fever or feeling feverish"],["chills","Chills or shaking"],["sob","Short of breath"],["pleur","Sharp chest pain when breathing in"],
  ["wheeze","Wheezing"],["sputum","Coughing up yellow or green mucus"],["blood","Coughing up blood"],["nightsweats","Drenching night sweats"],
  ["weightloss","Losing weight without trying"],["fatigue","Very tired"],["aches","Body or muscle aches"],["taste","Lost taste or smell"],
  ["throat","Sore throat or runny nose"],["headache","Headache"],["confusion","New confusion"],["bluelips","Bluish lips or face"]];
const LRISK = [["tbContact","Close contact with someone who has TB"],["tbRegion","Lived in or traveled to a place where TB is common"],
  ["immuno","Weakened immune system (HIV, chemo, steroids, transplant)"],["diabetes","Diabetes"],["copdAsthma","Have asthma or COPD"],
  ["covidContact","Exposed to COVID-19 in the last 2 weeks"],["hospital","Recent hospital or nursing-home stay"],["unvax","Not up to date on flu, COVID or pneumonia vaccines"]];
const LSIGNS = { coughShort:"Cough under 3 weeks", coughLong:"Cough 3+ weeks", feverRead:"Temperature ≥ 100.4°F", loO2:"SpO₂ below 92%", midO2:"SpO₂ 92–94%", tachy:"Heart rate ≥ 100", fastBreath:"Breathing ≥ 22 per minute" };

const LCOND = {
  bact:{ name:"Bacterial pneumonia", urgency:"warn", urgencyText:"See a doctor today", prior:.04,
    p:{fever:.8,feverRead:.7,chills:.6,sob:.65,pleur:.5,sputum:.7,coughShort:.8,coughLong:.1,fatigue:.6,aches:.3,confusion:.15,loO2:.35,midO2:.3,tachy:.5,fastBreath:.45,blood:.08,headache:.2,throat:.2},
    summary:"An infection of the air sacs in the lungs, most often by Streptococcus pneumoniae. The sacs fill with fluid or pus, which causes cough with mucus, fever and trouble breathing. Antibiotics treat it, and starting them early matters.",
    warn:["Oxygen below 92%, breathing fast or hard, blue lips","New confusion, especially in older adults","Fever that returns after improving"],
    risk:["Age 65 or older, or under 2","Smoking, COPD, asthma, heart failure, diabetes","Recent hospital stay or nursing home","Not vaccinated against pneumococcus or flu"],
    tests:["Listening to the lungs and pulse oximetry","Chest X-ray","Blood tests and sometimes a sputum culture"],
    rural:"A home pulse oximeter catches silent drops in oxygen. A telehealth visit can often start antibiotics the same day, so you only travel if you need oxygen or IV treatment.",
    q:"bacterial pneumonia", plus:"community acquired" },
  viral:{ name:"Viral pneumonia", urgency:"warn", urgencyText:"See a doctor today", prior:.04,
    p:{fever:.7,feverRead:.6,chills:.4,sob:.55,pleur:.3,sputum:.3,coughShort:.85,coughLong:.1,fatigue:.75,aches:.6,throat:.45,headache:.45,loO2:.25,midO2:.3,tachy:.35,fastBreath:.35,wheeze:.2,confusion:.08},
    summary:"Pneumonia caused by viruses such as flu, RSV or adenovirus. It often starts like a cold or flu and then spreads into the lungs. Antibiotics don't help, but antiviral medicines can for flu, and rest, fluids and oxygen if needed are the main treatment.",
    warn:["Oxygen below 92% or breathing getting harder","Symptoms that improve and then get worse (a bacterial infection can follow)"],
    risk:["Age 65+, young children, pregnancy","Chronic heart or lung disease, weakened immune system","Not vaccinated against flu or RSV"],
    tests:["Viral swab (flu, RSV, COVID-19)","Chest X-ray","Pulse oximetry"],
    rural:"Flu antivirals work best within 48 hours of symptoms, so call early. Many clinics can prescribe by phone or video.",
    q:"viral pneumonia", plus:"influenza RSV" },
  covid:{ name:"COVID-19", urgency:"warn", urgencyText:"Test and watch oxygen", prior:.05,
    p:{fever:.65,feverRead:.55,chills:.4,sob:.45,pleur:.2,sputum:.2,coughShort:.7,coughLong:.1,fatigue:.8,aches:.6,taste:.45,throat:.5,headache:.55,loO2:.2,midO2:.25,tachy:.3,fastBreath:.25,confusion:.06},
    summary:"An infection with the SARS-CoV-2 virus. Most people recover at home, but it can cause pneumonia and low oxygen, especially in older adults and people with other conditions. Antiviral pills can lower the risk of severe illness if started within 5 days.",
    warn:["Trouble breathing, oxygen below 92%","Chest pain or pressure, confusion, bluish lips"],
    risk:["Age 65+","Heart or lung disease, diabetes, obesity, weakened immune system","Not up to date on vaccines"],
    tests:["Home antigen test (repeat in 48 hours if negative)","PCR test","Pulse oximetry"],
    rural:"Test early. If you're high risk, ask about antiviral treatment by telehealth within 5 days of symptoms.",
    q:"COVID-19", plus:"treatment outpatient" },
  tb:{ name:"Tuberculosis (TB)", urgency:"warn", urgencyText:"Get tested within days", prior:.005,
    p:{coughLong:.85,coughShort:.1,blood:.3,nightsweats:.55,weightloss:.6,fever:.5,feverRead:.35,fatigue:.7,sob:.3,pleur:.3,sputum:.5,chills:.3,loO2:.08,midO2:.15},
    summary:"A bacterial infection, usually of the lungs, that spreads through the air when someone with active TB coughs. It develops slowly over weeks to months. TB is curable with several months of antibiotics, and public health departments often provide testing and treatment for free.",
    warn:["Coughing up blood","Cough lasting 3 weeks or more with night sweats, fever or weight loss"],
    risk:["Close contact with someone who has TB","Living in or travel to places where TB is common","HIV or other weakened immunity, diabetes","Living in crowded settings (shelters, prisons)"],
    tests:["TB skin test or blood test (IGRA)","Chest X-ray","Sputum tests for TB bacteria"],
    rural:"Your county or state health department can test and treat TB, often at no cost. Until you're tested, cover coughs and wear a mask around others.",
    q:"tuberculosis", plus:"diagnosis treatment" },
  copd:{ name:"Asthma or COPD flare", urgency:"warn", urgencyText:"Use your action plan", prior:.04,
    p:{wheeze:.8,sob:.9,coughShort:.5,coughLong:.4,sputum:.5,pleur:.15,fatigue:.4,loO2:.35,midO2:.4,tachy:.4,fastBreath:.6,fever:.15,feverRead:.1},
    summary:"A sudden worsening of narrowed airways. Asthma flares are often set off by allergens, cold air or infections. COPD (usually from smoking) flares bring more breathlessness, cough and mucus. Inhalers, steroids and sometimes antibiotics treat them.",
    warn:["Rescue inhaler not helping, or needed more than every 4 hours","Too breathless to speak in full sentences","Oxygen below 90%, blue lips"],
    risk:["Diagnosed asthma or COPD","Smoking (current or former)","Colds, flu, smoke, pollen or cold air"],
    tests:["Peak flow or spirometry","Pulse oximetry","Chest X-ray to rule out pneumonia"],
    rural:"Keep a written action plan and spare rescue inhaler. A home peak-flow meter and oximeter help you and your clinician decide when to come in.",
    q:"COPD exacerbation", plus:"asthma attack" },
  cold:{ name:"Cold, flu or bronchitis", urgency:"ok", urgencyText:"Usually home care", prior:.25,
    p:{coughShort:.8,coughLong:.05,throat:.75,headache:.45,fever:.4,feverRead:.3,aches:.45,fatigue:.6,sputum:.35,chills:.25,sob:.1,wheeze:.1,taste:.1},
    summary:"Viral infections of the nose, throat or main airways. Most get better in 1 to 3 weeks with rest and fluids. A cough from bronchitis can linger for a few weeks.",
    warn:["Trouble breathing, oxygen below 94%","Fever above 102°F or lasting more than 3 days","Symptoms that improve and then get worse"],
    risk:["Close contact with sick people","Winter months"],
    tests:["Usually none needed","Flu or COVID-19 test if high risk"],
    rural:"Home care is usually enough. Call a nurse line if breathing gets harder or the fever won't break.",
    q:"acute bronchitis", plus:"common cold" },
  well:{ name:"No serious lung condition", urgency:"ok", urgencyText:"Keep monitoring", prior:.58,
    p:{fatigue:.15,coughShort:.05,throat:.05,headache:.1},
    summary:"Nothing you entered points strongly to a lung illness. If symptoms appear or change, run the check again.",
    warn:["New shortness of breath, coughing blood, or a cough that lasts 3 weeks"],
    risk:["Smoking is the biggest preventable cause of lung disease"],
    tests:["Ask about lung cancer screening if you're 50–80 and have a heavy smoking history"],
    rural:"Keep vaccines up to date: flu, COVID-19 and pneumococcal.",
    q:"lung health", plus:"prevention" },
};

function readLung(){
  const r={}; ["spo2","temp","hr","rr","age"].forEach(k=>r[k]=num("l_"+k));
  r.smoking=$("l_smoking").value; r.cough=$("l_cough").value;
  LSYM.forEach(([k])=>r[k]=on("ls_"+k)); LRISK.forEach(([k])=>r[k]=on("lr_"+k));
  return r;
}
function lungSigns(r){
  return { ...Object.fromEntries(LSYM.map(([k])=>[k,r[k]])),
    coughShort:r.cough==="short", coughLong:r.cough==="long", feverRead:r.temp>=100.4,
    loO2:r.spo2<92, midO2:r.spo2>=92&&r.spo2<95, tachy:r.hr>=100, fastBreath:r.rr>=22 };
}
function matchLung(r){
  const s=lungSigns(r);
  const mult = {
    tb:(r.tbContact?20:1)*(r.tbRegion?5:1)*(r.immuno?5:1)*(r.diabetes?2:1),
    bact:(r.immuno?2:1)*(r.diabetes?1.5:1)*(r.copdAsthma?1.5:1)*(r.hospital?3:1)*(r.unvax?1.5:1)*(r.age>=65?2:1)*(r.smoking==="current"?1.5:1),
    viral:(r.immuno?2:1)*(r.unvax?1.5:1)*(r.age>=65?1.5:1),
    covid:(r.covidContact?8:1)*(r.unvax?1.5:1)*(r.age>=65?1.5:1),
    copd:(r.copdAsthma?10:1)*(r.smoking==="current"?3:r.smoking==="former"?1.5:1)*(r.age<40&&!r.copdAsthma?.3:1),
  };
  const sc=Object.entries(LCOND).map(([id,c])=>{
    let ll=Math.log(c.prior*(mult[id]||1));
    Object.keys(s).forEach(k=>{ const p=c.p[k]??.03; ll+=Math.log(s[k]?p:1-p); });
    return {id,ll};
  });
  const m=Math.max(...sc.map(x=>x.ll)), t=sc.reduce((a,x)=>a+Math.exp(x.ll-m),0);
  return { signs:s, any:Object.values(s).some(Boolean), list:sc.map(x=>({...x,p:Math.exp(x.ll-m)/t})).sort((a,b)=>b.p-a.p) };
}
function lungTriage(r){
  const now=[], today=[], soon=[];
  if(r.spo2<90) now.push(`Blood oxygen ${r.spo2}% is dangerously low.`);
  if(r.bluelips) now.push("Bluish lips or face can mean not enough oxygen.");
  if(r.confusion && (r.fever||r.temp>=100.4||r.spo2<94)) now.push("New confusion with fever or low oxygen can mean a severe infection.");
  if(r.rr>=30) now.push(`Breathing ${r.rr} times a minute is very fast.`);
  if(r.spo2>=90 && r.spo2<94) today.push(`Blood oxygen ${r.spo2}% is below normal.`);
  if(r.temp>=102 && r.cough!=="none") today.push(`A fever of ${r.temp}°F with a cough should be checked today.`);
  if(r.sob && (r.fever||r.temp>=100.4)) today.push("Shortness of breath with fever can be pneumonia.");
  if(r.rr>=22 && r.rr<30) today.push(`Breathing ${r.rr} times a minute is faster than normal.`);
  if(r.blood) today.push("Coughing up blood should be checked today. Call 911 if it's more than a teaspoon or you feel faint.");
  if((r.fever||r.temp>=100.4) && r.cough!=="none" && (r.age>=65||r.immuno)) today.push("Fever and cough are riskier at your age or with a weakened immune system.");
  if(r.wheeze && r.sob && r.copdAsthma) today.push("Breathlessness with wheezing: follow your asthma or COPD action plan, and get help if your rescue inhaler isn't working.");
  if(r.cough==="long") soon.push(`A cough lasting 3 weeks or more should be checked${(r.nightsweats||r.weightloss||r.tbContact||r.tbRegion)?", including a TB test. Cover coughs and wear a mask around others until then":""}.`);
  if(r.taste || r.covidContact) soon.push("Take a COVID-19 test. If you're high risk and it's positive, ask about antiviral treatment within 5 days.");
  return {now, today, soon};
}
function renderLung(){
  const r=readLung(), {now,today,soon}=lungTriage(r), res=matchLung(r);
  $("lAlert").innerHTML = now.length ? `<div class="alert bad"><strong>Call 911 now</strong><span>Don't drive yourself.</span><ul>${[...now,...today,...soon].map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : today.length ? `<div class="alert warn"><strong>See a clinician today</strong><ul>${[...today,...soon].map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : soon.length ? `<div class="alert warn"><strong>Make an appointment soon</strong><ul>${soon.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : `<div class="alert ok"><strong>No warning signs</strong><span>Run the check again if symptoms start or change.</span></div>`;
  const top=res.list.filter(c=>c.p>=0.01).slice(0,6);
  if(!lungSelected || !top.find(c=>c.id===lungSelected)) lungSelected=top[0].id;
  const readings=Object.entries(LSIGNS).filter(([k])=>res.signs[k] && !["coughShort","coughLong"].includes(k)).map(([,v])=>v);
  $("lConds").innerHTML = (res.any?"":`<p class="note">Nothing selected yet. Tick your symptoms to rank conditions.</p>`)
    + (readings.length?`<p class="note">Also using your readings: ${readings.join(", ")}.</p>`:"")
    + top.map(c=>{ const C=LCOND[c.id]; return `<button type="button" class="cond" data-id="${c.id}" aria-pressed="${c.id===lungSelected}"><span class="nm">${C.name}</span><span class="pct">${(c.p*100).toFixed(0)}%</span><span class="pb"><i style="width:${(c.p*100).toFixed(1)}%"></i></span><span><span class="pill ${C.urgency}">${C.urgencyText}</span></span></button>`; }).join("");
  renderLungResearch(lungSelected, res.signs);
  renderLungHistory();
  return {r, res};
}
function renderLungResearch(id, signs){
  const C=LCOND[id], enc=encodeURIComponent;
  const label=k=>(LSYM.find(s=>s[0]===k)||[k,LSIGNS[k]])[1];
  const matched=Object.keys(C.p).filter(k=>signs&&signs[k]).map(label);
  $("lResearch").innerHTML = `
    <div class="panel-head"><h2>${C.name}</h2><span class="pill ${C.urgency}">${C.urgencyText}</span></div>
    <p>${C.summary}</p>
    ${matched.length?`<p class="note">Matches what you entered: ${matched.join(", ")}.</p>`:""}
    <div class="rgrid">
      <div><h3>Warning signs</h3><ul>${C.warn.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>Risk factors</h3><ul>${C.risk.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>How it's diagnosed</h3><ul>${C.tests.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>If you live far from care</h3><p>${C.rural}</p></div>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px"><h3>Research further</h3><div class="sources">
      <a href="https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&query=${enc(C.q)}" target="_blank" rel="noopener">MedlinePlus (patient guide)</a>
      <a href="https://pubmed.ncbi.nlm.nih.gov/?term=${enc(C.q+" "+C.plus)}" target="_blank" rel="noopener">PubMed studies</a>
      <a href="https://pubmed.ncbi.nlm.nih.gov/?term=${enc(C.q+" chest x-ray deep learning")}" target="_blank" rel="noopener">AI and X-ray research</a>
      <a href="https://clinicaltrials.gov/search?cond=${enc(C.q)}" target="_blank" rel="noopener">Clinical trials</a>
    </div></div>`;
}
function renderLungHistory(){
  const rows=lungHist.slice(-10).reverse();
  $("lHistNote").textContent = lungHist.length ? `${lungHist.length} saved` : "No saved checks yet";
  $("lHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>SpO₂</th><th>Temp</th><th>Cough</th><th>Best match</th></tr>` +
    rows.map(h=>`<tr><td>${h.date}</td><td>${show(h.spo2)}</td><td>${show(h.temp)}</td><td>${{none:"No",short:"< 3 wk",long:"3+ wk"}[h.cough]||"–"}</td><td style="font-family:var(--body)">${LCOND[h.top]?LCOND[h.top].name:"–"}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check to track oxygen, temperature and symptoms over time.</td></tr>`;
}

$("lSymChks").innerHTML = LSYM.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="ls_${k}"${["fever","sob","sputum","fatigue"].includes(k)?" checked":""}> ${l}</label>`).join("");
$("lRiskChks").innerHTML = LRISK.map(([k,l])=>`<label class="chk"><input type="checkbox" id="lr_${k}"> ${l}</label>`).join("");
$("lform").addEventListener("input",renderLung);
$("lform").addEventListener("change",renderLung);
$("lform").addEventListener("submit",e=>{
  e.preventDefault(); const {r,res}=renderLung();
  const rec=clean({date:fmtDate(new Date()), spo2:r.spo2, temp:r.temp, cough:r.cough, top:res.list[0].id});
  lungHist.push(rec);
  $("l_saveMsg").textContent = saveList(LUNG_KEY, lungHist) ? `Saved lung check for ${rec.date}.` : "Saved for this visit only. This browser is blocking storage.";
  renderLungHistory();
});
$("lConds").addEventListener("click",e=>{
  const b=e.target.closest(".cond"); if(!b) return; lungSelected=b.dataset.id;
  document.querySelectorAll("#lConds .cond").forEach(x=>x.setAttribute("aria-pressed", x.dataset.id===lungSelected));
  renderLungResearch(lungSelected, lungSigns(readLung()));
});

/* ================= LUNG X-RAY CHECK (neural network) ================= */
let XNET = null, XMETA = null, xStarted = false;
const XSAMPLES = [["samples/xray-normal.jpg","Normal"],["samples/xray-tb.jpg","Tuberculosis"],["samples/xray-bacterial.jpg","Bacterial Pneumonia"],["samples/xray-viral.jpg","Viral Pneumonia"],["samples/xray-covid.jpg","COVID-19"]];
const XADVICE = {
  "Normal":["ok","The model doesn't see the patterns it learned for TB, pneumonia or COVID-19.","That doesn't mean your lungs are healthy. This model can't see many problems, and symptoms matter more than this result. If you're breathless or have a lasting cough, see a clinician."],
  "Tuberculosis":["warn","The X-ray resembles the TB X-rays the model learned from.","See a clinician within a few days and ask about a TB skin or blood test and sputum test. Cover coughs and wear a mask around others until you're tested. TB is curable, and health departments often treat it for free."],
  "Bacterial Pneumonia":["warn","The X-ray resembles bacterial pneumonia X-rays.","See a clinician today, especially with fever, cough or shortness of breath. Bacterial pneumonia is treated with antibiotics. Call 911 if oxygen is below 90%, lips look blue or breathing is very hard."],
  "Viral Pneumonia":["warn","The X-ray resembles viral pneumonia X-rays.","See a clinician today if you have fever, cough or shortness of breath, and ask about flu or RSV testing. Watch your oxygen level."],
  "COVID-19":["warn","The X-ray resembles COVID-19 pneumonia X-rays.","Take a COVID-19 test and contact a clinician, especially if you're over 65 or have other conditions. Antiviral treatment works best within 5 days of symptoms. Call 911 if oxygen is below 90% or breathing is very hard."],
};
function startXray(){
  if(xStarted) return; xStarted=true;
  $("xSamples").innerHTML = XSAMPLES.map(([src,lab],i)=>`<button type="button" data-i="${i}"><img src="${src}" alt="Sample chest X-ray labeled ${lab}">${lab}</button>`).join("");
  Promise.all([fetch("lung-model.json").then(r=>{ if(!r.ok) throw 0; return r.json(); }), fetch("lung-weights.json").then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(j=>{ const bin=atob(j.float32_base64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u.buffer; })])
    .then(([meta,buf])=>{
      if(buf.byteLength!==LUNG.nParams*4) throw new Error("size");
      XMETA=meta; XNET=LUNG.makeNet(new Float32Array(buf));
      $("xStatus").textContent="Model ready. Choose an X-ray or try a sample.";
      renderXCard();
    }).catch(()=>{ $("xStatus").textContent="The X-ray model didn't load. Reload to try again."; });
}
function renderXCard(){
  const m=XMETA, pc=v=>(v*100).toFixed(0)+"%";
  $("xStats").innerHTML = [[(m.nTrain+m.nVal+m.nTest).toLocaleString(),"chest X-rays used"],[pc(m.testAccuracy),`accuracy on ${m.nTest.toLocaleString()} unseen test X-rays`],["20%","accuracy from random guessing (5 classes)"],[m.params.toLocaleString(),"learned weights"]]
    .map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
  $("xPerClass").innerHTML = `<h3>How often each condition was caught (test set)</h3>` + m.perClass.map(p=>`<div class="erow"><span>${p.cls}</span><span class="bar"><i style="width:${(p.recall*100).toFixed(1)}%;background:var(--accent-2)"></i></span><span class="v">${pc(p.recall)} of ${p.n}</span></div>`).join("");
  const short=c=>({"Bacterial Pneumonia":"Bact.","COVID-19":"COVID","Normal":"Normal","Tuberculosis":"TB","Viral Pneumonia":"Viral"})[c];
  $("xConf").innerHTML = `<table class="cm"><tr><th>True ↓ / Said →</th>${m.classes.map(c=>`<th>${short(c)}</th>`).join("")}</tr>` +
    m.confusion.map((row,i)=>`<tr><th>${short(m.classes[i])}</th>${row.map((v,j)=>`<td class="${i===j?"diag":""}">${v}</td>`).join("")}</tr>`).join("") + `</table>`;
}
function analyzeImage(img, trueLabel){
  if(!XNET){ $("xStatus").textContent="The model is still loading. Try again in a moment."; return; }
  const maxD=1024, k=Math.min(1, maxD/Math.max(img.naturalWidth, img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*k)), h=Math.max(1,Math.round(img.naturalHeight*k));
  const c=document.createElement("canvas"); c.width=w; c.height=h; const ctx=c.getContext("2d"); ctx.drawImage(img,0,0,w,h);
  const bytes=LUNG.toGray64(ctx.getImageData(0,0,w,h).data, w, h, 4);
  const sm=$("xSmall").getContext("2d"), id=sm.createImageData(64,64);
  for(let i=0;i<4096;i++){ id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=bytes[i]; id.data[i*4+3]=255; }
  sm.putImageData(id,0,0);
  $("xView").hidden=false;
  const probs=XNET.predictBytes(bytes), order=probs.map((p,i)=>[p,i]).sort((a,b)=>b[0]-a[0]);
  const [pTop,iTop]=order[0], cls=LUNG.CLASSES[iTop], adv=XADVICE[cls], unsure=pTop<0.55;
  $("xResult").innerHTML = `
    <div class="alert ${unsure?"warn":adv[0]}"><strong>${unsure?"The model isn't sure":`Most like: ${cls} (${Math.min(99,Math.round(pTop*100))}%)`}</strong>
      <span>${unsure?`Its best guess is ${cls} at ${(pTop*100).toFixed(0)}%, which is too low to lean on. Image quality, angle or a condition it wasn't trained on can cause this.`:adv[1]}</span></div>
    ${trueLabel?`<p class="note">This sample's real label: <strong>${trueLabel}</strong>. The model was ${trueLabel===cls?"right":"wrong"}.</p>`:""}
    <div class="factors"><h3>How closely it matches each pattern</h3>${order.map(([p,i])=>`<div class="erow"><span>${LUNG.CLASSES[i]}</span><span class="bar"><i style="width:${(p*100).toFixed(1)}%;background:${i===iTop?"var(--accent)":"var(--accent-3)"}"></i></span><span class="v">${(p*100).toFixed(1)}%</span></div>`).join("")}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><h3>What to do</h3><p style="margin:0">${adv[2]}</p></div>`;
}
function loadXFile(file){
  if(!file || !/^image\//.test(file.type)){ $("xResult").innerHTML=`<p class="note">That file isn't an image. Choose a JPEG or PNG chest X-ray.</p>`; return; }
  const url=URL.createObjectURL(file), img=$("xImg");
  img.onload=()=>{ analyzeImage(img,null); URL.revokeObjectURL(url); $("xFile").value=""; };   // clearing lets the same file be chosen again
  img.onerror=()=>{ $("xResult").innerHTML=`<p class="note">This image couldn't be opened. Try a JPEG or PNG.</p>`; };
  img.src=url;
}
$("xFile").addEventListener("change",e=>loadXFile(e.target.files[0]));
const xd=$("xDrop");
["dragenter","dragover"].forEach(t=>xd.addEventListener(t,e=>{ e.preventDefault(); xd.classList.add("over"); }));
["dragleave","drop"].forEach(t=>xd.addEventListener(t,e=>{ e.preventDefault(); xd.classList.remove("over"); }));
xd.addEventListener("drop",e=>loadXFile(e.dataTransfer && e.dataTransfer.files[0]));
$("xSamples").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return; const [src,lab]=XSAMPLES[+b.dataset.i], img=$("xImg");
  img.onload=()=>analyzeImage(img,lab);
  if(img.getAttribute("src")===src && img.complete) analyzeImage(img,lab); else img.src=src;   // same sample again: onload would not fire
});
