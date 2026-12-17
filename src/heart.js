/* ================= HEART CHECK ================= */
const HEART_KEY = "earlypulse.history.v1";
const isNum = v => typeof v === "number" && isFinite(v);
const show = v => isNum(v) ? v : "–";          // never print NaN / null
// Saved history is shown in tables. Every site on tylerduzcode.github.io shares this browser storage, so treat what
// comes back as untrusted: keep only entries that are objects, and strip < and > from every saved text so nothing
// stored here (or planted by another page) can ever become HTML.
const cleanSaved = x => typeof x==="string" ? x.replace(/[<>]/g,"") : Array.isArray(x) ? x.map(cleanSaved)
  : (x && typeof x==="object") ? Object.fromEntries(Object.entries(x).map(([k,v])=>[k,cleanSaved(v)])) : x;
function loadList(key){ try{ const v=JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v.filter(e=>e && typeof e==="object" && !Array.isArray(e)).map(cleanSaved) : []; }catch(e){ return []; } }
function saveList(key, h){ try{ localStorage.setItem(key, JSON.stringify(h)); return true; }catch(e){ return false; } }
let heartHist = loadList(HEART_KEY);
let isExample = false;
let selected = null;

function readForm(){
  const r = {};
  ["hr","sbp","dbp","spo2","hrv","temp","age","bmi","chol","hdl","dist","ex","sleep","thalch","oldpeak"].forEach(k=>r[k]=num(k));
  ["sex","cp","exang","restecg","slope","ca","thal","smoking"].forEach(k=>r[k]=$(k).value);
  ["diab","bpmed","famhx","fh","lpa","chr9"].forEach(k=>r[k]=on(k));
  r.smoke = r.smoking==="current";
  SYMPTOMS.forEach(([k])=>r["s_"+k]=on("s_"+k));
  return r;
}
// Map the form to the 13 UCI features. Blank means unknown (null), which the model treats as average.
function toUCI(r){
  const n=v=>isFinite(v)?v:null, s=v=>v===""?null:v;
  return { age:n(r.age), sex:r.sex, trestbps:n(r.sbp), chol:n(r.chol), thalch:n(r.thalch), oldpeak:n(r.oldpeak), ca:r.ca===""?null:+r.ca,
    cp:s(r.cp), fbs:r.diab?"TRUE":"FALSE", restecg:s(r.restecg), exang:s(r.exang), slope:s(r.slope), thal:s(r.thal) };
}

/* Lifestyle & genetics (not in the UCI data; rule-based weights) */
function lifestyle(r){
  const c=(v,d)=>isFinite(v)?v:d;
  return [
    ["Smoking", r.smoke?0.7:0],["BMI", 0.035*(c(r.bmi,25)-25)],["HDL", -0.022*(c(r.hdl,50)-50)],
    ["Exercise", -0.0025*(Math.min(c(r.ex,150),400)-150)],["Sleep", c(r.sleep,7)<6?0.22:(c(r.sleep,7)>9.5?0.12:0)],
    ["Family history", r.famhx?0.45:0],["Genetic variants",(r.fh?0.9:0)+(r.lpa?0.4:0)+(r.chr9?0.2:0)],["BP medication", r.bpmed?0.25:0],
  ].filter(x=>Math.abs(x[1])>0.005).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
}

function baseline(key){
  const v = heartHist.map(h=>h[key]).filter(isNum);   // skip blanks (saved as null)
  if(v.length<4) return null;
  const m = v.reduce((a,b)=>a+b,0)/v.length;
  const sd = Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1)) || 1;
  return {m, sd};
}

function triage(r){
  const urgent=[], soon=[];
  const sym = r.s_chest||r.s_arm||r.s_breath||r.s_sweat;
  const bp = `${show(r.sbp)}/${show(r.dbp)}`;
  if(r.s_chest && (r.s_arm||r.s_breath||r.s_sweat)) urgent.push("Chest pain with arm/jaw pain, breathlessness or sweating can be a heart attack.");
  else if(r.s_chest) urgent.push("New chest pain or pressure needs emergency evaluation.");
  if(r.s_face||r.s_numb) urgent.push("Face droop, slurred speech or one-sided weakness can be a stroke. Note the time symptoms started.");
  if(r.s_headache && (r.sbp>=180||r.dbp>=120)) urgent.push("Severe headache with very high blood pressure is an emergency.");
  if(r.sbp>=180 || r.dbp>=120) (sym||r.s_faint ? urgent : soon).push(`Blood pressure ${bp} is in the hypertensive-crisis range.`);
  if(r.spo2<90) urgent.push(`Blood oxygen ${r.spo2}% is dangerously low.`);
  else if(r.spo2<94) soon.push(`Blood oxygen ${r.spo2}% is below normal.`);
  if(r.hr>=130 || r.hr<40) (sym||r.s_faint?urgent:soon).push(`Resting heart rate ${r.hr} bpm is outside the safe range.`);
  if(r.temp>=103) soon.push(`Temperature ${r.temp}°F is a high fever.`);
  if(r.s_breath && !r.s_chest) soon.push("Shortness of breath should be checked today.");
  if(r.s_faint && !urgent.length) soon.push("Dizziness or fainting should be checked today.");
  if(r.s_palp && !urgent.length) soon.push("A racing or fluttering heartbeat can be atrial fibrillation. Save a watch ECG if you can.");
  // Quiet heart-attack pattern: two of fatigue / cold sweat-nausea / breathlessness together, no chest pain needed
  if(((r.s_tired&&r.s_sweat) || ((r.s_tired||r.s_sweat)&&r.s_breath)) && !urgent.length)
    soon.push(`Fatigue with sweating, nausea or breathlessness can be a heart attack without chest pain${(r.diab||r.sex==="Female"||r.age>=65)?", which is more common in women, older adults and people with diabetes":""}.`);
  const hb = baseline("hr");
  if(hb && isFinite(r.hr) && (r.hr-hb.m)/hb.sd>=2.5) soon.push(`Resting HR is ${Math.round(r.hr-hb.m)} bpm above your usual ${Math.round(hb.m)}.`);
  const vb = baseline("hrv");
  if(vb && isFinite(r.hrv) && (r.hrv-vb.m)/vb.sd<=-2.5) soon.push(`HR variability dropped well below your usual ${Math.round(vb.m)} ms, a sign of strain or illness.`);
  return {urgent, soon};
}

function vitalStatus(key,v){
  const T={hr:[[50,100],[40,130]],sbp:[[90,130],[80,180]],dbp:[[55,85],[45,120]],spo2:[[95,101],[90,101]],hrv:[[25,999],[12,999]],temp:[[97,99.6],[95,103]]};
  const [g,w]=T[key]; if(!isFinite(v)) return "";
  if(v>=g[0]&&v<=g[1]) return ""; if(v>=w[0]&&v<w[1]) return "warn"; return "bad";
}

function barRows(list, title, foot){
  const mx=Math.max(0.5,...list.map(f=>Math.abs(f[1])));
  return `<h3>${title}</h3>` + list.slice(0,8).map(([n,v])=>{
    const w=Math.abs(v)/mx*50, left=v>=0?50:50-w, col=v>=0?"var(--bad)":"var(--ok)";
    return `<div class="fac"><span>${n}</span><span class="bar"><i style="left:${left}%;width:${w}%;background:${col}"></i></span><span class="v">${v>=0?"+":"−"}${Math.abs(v).toFixed(2)}</span></div>`;
  }).join("") + (foot?`<span class="note">${foot}</span>`:"");
}
function setGauge(id, frac, tone){
  const arc=$(id), L=2*Math.PI*54;
  arc.setAttribute("stroke-dasharray",`${Math.max(0,Math.min(frac,1))*L} ${L}`);
  arc.setAttribute("stroke", tone==="ok"?"var(--ok)":tone==="warn"?"var(--warn)":tone==="bad"?"var(--bad)":"var(--accent)");
}

const SEVCOL = n => n.num===0?"var(--ok)":(n.num===1 && n.sevKnown)?"var(--warn)":"var(--bad)";
const SEVTXT = n => n.num===0?"no disease":n.sevKnown?`disease level ${n.num}`:"disease (severity not recorded)";

function render(){
  const r = readForm();
  const {urgent,soon} = triage(r);
  const far = r.dist>=30;

  $("alertBox").innerHTML = urgent.length
    ? `<div class="alert bad"><strong>Call 911 now</strong><span>Do not drive yourself.${far?` You are ${r.dist} miles from an ER, so call now and let EMS come to you.`:""}</span><ul>${urgent.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : soon.length
    ? `<div class="alert warn"><strong>Contact a clinician today</strong><span>${far?`With the nearest ER ${r.dist} miles away, call your clinic or a nurse line now rather than waiting to see if it gets worse.`:"Call your doctor, a nurse line, or visit urgent care."}</span><ul>${soon.map(x=>`<li>${x}</li>`).join("")}</ul></div>`
    : `<div class="alert ok"><strong>No warning signs today</strong><span>Keep checking in so Early Pulse can learn your normal and spot changes sooner.</span></div>`;

  let modelP=null;
  if(MODEL){
    const pr = MODEL.predict(toUCI(r)); modelP=pr.p;
    const pct=pr.p*100;
    $("riskNum").textContent = pct.toFixed(0)+"%";
    const band = pct<30?["Low match to heart disease","ok"]:pct<60?["Moderate match","warn"]:["Strong match to heart disease","bad"];
    $("riskPill").textContent=band[0]; $("riskPill").className="pill "+band[1];
    setGauge("arc", pr.p, band[1]);
    $("sevLine").textContent = `Predicted level: none ${(pr.sev[0]*100).toFixed(0)}% · mild ${(pr.sev[1]*100).toFixed(0)}% · moderate–severe ${(pr.sev[2]*100).toFixed(0)}%`;
    $("factors").innerHTML = barRows(pr.contrib.map(c=>[c.label,c.v]), "What the trained model is weighing", "Learned from the data. Red pushes toward heart disease, green away (log-odds). Unknown fields count as average.");
    const nb=pr.neighbours, sick=nb.filter(n=>n.num>0).length;
    $("dots").innerHTML = nb.map(n=>`<span style="background:${SEVCOL(n)}" title="${n.age} y ${n.sex}, ${n.dataset}: ${SEVTXT(n)}"></span>`).join("");
    $("dotsNote").textContent = `${sick} of 15 patients most like you had heart disease on angiography (k-nearest neighbours).`;
  }
  $("life").innerHTML = barRows(lifestyle(r), "Habits & genetics (not in the dataset)", "These factors aren't in the UCI data, so their weights are set by hand from published risk research rather than learned.");

  const V=[["hr","Resting HR","bpm"],["sbp","Systolic","mmHg"],["dbp","Diastolic","mmHg"],["spo2","SpO₂","%"],["hrv","HRV","ms"],["temp","Temp","°F"]];
  $("vitals").innerHTML=V.map(([k,n,u])=>{
    const v=r[k], b=baseline(k);
    const d = b&&isFinite(v)? `usual ${b.m.toFixed(k==="temp"?1:0)}` : "learning your normal";
    return `<div class="vit ${vitalStatus(k,v)}"><small>${n}</small><b>${show(v)} <small>${u}</small></b><small>${d}</small></div>`;
  }).join("");

  renderMatcher(r, modelP);
  renderHistory();
}

function renderMatcher(r, modelP){
  const res = matchConditions(r, modelP);
  const top = res.list.filter(c=>c.p>=0.01).slice(0,6);
  if(!selected || !top.find(c=>c.id===selected)) selected = top[0].id;
  const signs = Object.entries(SIGNS).filter(([k])=>res.sym[k]).map(([,v])=>v);
  $("conds").innerHTML = (res.any?"":`<p class="note">No symptoms selected. Tick how you feel in the form to rank conditions.</p>`)
    + (signs.length?`<p class="note">Also using your readings: ${tlist(signs)}.</p>`:"")
    + top.map(c=>{ const C=CONDITIONS[c.id];
      return `<button type="button" class="cond" data-id="${c.id}" aria-pressed="${c.id===selected}"><span class="nm">${C.name}</span><span class="pct">${(c.p*100).toFixed(0)}%</span><span class="pb"><i style="width:${(c.p*100).toFixed(1)}%"></i></span><span><span class="pill ${C.urgency}">${C.urgencyText}</span></span></button>`;
    }).join("");
  renderResearch(selected, res.sym);
}

function renderResearch(id, sym){
  const C=CONDITIONS[id];
  const matched = Object.keys(C.p).filter(k=>sym && sym[k]).map(k=>(SYMPTOMS.find(s=>s[0]===k)||[k,SIGNS[k]])[1]);
  const enc=encodeURIComponent;
  $("research").innerHTML = `
    <div class="panel-head"><h2>${C.name}</h2><span class="pill ${C.urgency}">${C.urgencyText}</span></div>
    <p>${C.summary}</p>
    ${matched.length?`<p class="note">Matches what you entered: ${tlist(matched)}.</p>`:""}
    <div class="rgrid">
      <div><h3>Warning signs</h3><ul>${C.warn.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>Risk factors</h3><ul>${C.risk.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>How it's diagnosed</h3><ul>${C.tests.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <div><h3>If you live far from care</h3><p>${C.rural}</p></div>
    </div>
    ${C.data && MODEL ? `<p class="note">This is the condition the heart model was trained on. See "Explore the data" below for how each factor relates to it in the 1,920 patients.</p>`:""}
    <div style="display:flex;flex-direction:column;gap:8px"><h3>Research further</h3>
      <div class="sources">
        <a href="https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&query=${enc(C.q)}" target="_blank" rel="noopener">MedlinePlus (patient guide)</a>
        <a href="https://pubmed.ncbi.nlm.nih.gov/?term=${enc(C.q+" "+C.plus)}" target="_blank" rel="noopener">PubMed studies</a>
        <a href="https://pubmed.ncbi.nlm.nih.gov/?term=${enc(C.q+" machine learning")}" target="_blank" rel="noopener">Machine learning research</a>
        <a href="https://clinicaltrials.gov/search?cond=${enc(C.q)}" target="_blank" rel="noopener">Clinical trials</a>
      </div>
    </div>`;
}

/* Model card & data explorer */
function renderModelCard(){
  const m=MODEL.metrics, pc=v=>(v*100).toFixed(0)+"%";
  $("stats").innerHTML = [
    [m.nAll.toLocaleString(),"patients from 5 hospitals in 4 countries"],[pc(m.accuracy),`accuracy on ${m.nTest} held-out patients`],[m.auc.toFixed(2),"ROC AUC (1.0 = perfect)"],
    [pc(m.sensitivity),"of sick patients caught (sensitivity)"],[pc(m.specificity),"of healthy patients cleared (specificity)"],[pc(m.sevAccuracy),`severity level accuracy (guessing: ${pc(m.majorityBaseline)})`],
  ].map(([b,s])=>`<div class="stat"><b>${b}</b><small>${s}</small></div>`).join("");
  $("learned").innerHTML = barRows(MODEL.weights.slice(0,10).map(w=>[w.label,w.w]), "Strongest learned weights", "Per one standard deviation of each input. These are what the model learned on its own from the training patients.");
  renderExplore();
}
const BINS = {
  age:{ order:["Under 40","40–49","50–59","60–69","70+"], f:v=>v<40?"Under 40":v<50?"40–49":v<60?"50–59":v<70?"60–69":"70+" },
  thalch:{ order:["Under 110","110–129","130–149","150–169","170+"], f:v=>v<110?"Under 110":v<130?"110–129":v<150?"130–149":v<170?"150–169":"170+" },
  ca:{ order:["0","1","2","3"], f:v=>String(v) },
};
function renderExplore(){
  const by=$("exploreBy").value, rows=MODEL.rows;
  const key = r => r[by]==null ? "Not recorded" : BINS[by] ? BINS[by].f(r[by]) : (by==="exang" ? (r[by]==="TRUE"?"Yes":"No") : String(r[by]));
  const g={}; rows.forEach(r=>{ const k=key(r); (g[k]=g[k]||[0,0]); g[k][0]++; if(r.num>0) g[k][1]++; });
  const rank = k => k==="Not recorded" ? 1e9 : BINS[by] ? BINS[by].order.indexOf(k) : -g[k][1]/g[k][0];
  const order = Object.keys(g).sort((a,b)=>rank(a)-rank(b));
  $("explore").innerHTML = order.map(k=>{ const [n,s]=g[k], p=s/n;
    return `<div class="erow"><span>${k}</span><span class="bar"><i style="width:${(p*100).toFixed(1)}%"></i></span><span class="v">${(p*100).toFixed(0)}% of ${n}</span></div>`; }).join("")
    + `<p class="note">Share of patients in each group diagnosed with heart disease (level 1–4). "Asymptomatic" chest pain having the highest rate is a known quirk of this data: these were people referred for testing for other reasons.</p>`;
}

/* History */
function renderHistory(){
  const all=heartHist.slice(-30), h=all.filter(d=>isNum(d.hr)&&isNum(d.sbp));
  $("histNote").textContent = heartHist.length ? `${heartHist.length} check-in${heartHist.length>1?"s":""}${isExample?" · example data":""}` : "No check-ins yet";
  const pc=v=>isNum(v)?(v*100).toFixed(0)+"%":"–";
  const rows=all.slice(-7).reverse();
  $("histTable").innerHTML = rows.length ? `<tr><th>Date</th><th>HR</th><th>BP</th><th>SpO₂</th><th>HRV</th><th>Sleep</th><th>Heart model</th></tr>`+
    rows.map(d=>`<tr><td>${esc(d.date)}</td><td>${show(d.hr)}</td><td>${show(d.sbp)}/${show(d.dbp)}</td><td>${show(d.spo2)}%</td><td>${show(d.hrv)}</td><td>${show(d.sleep)}h</td><td>${pc(d.risk)}</td></tr>`).join("") : "";
  if(h.length<2){ $("chart").innerHTML=`<p class="note">Save at least two check-ins with heart rate and blood pressure to see a trend. Use "Load example history" to preview.</p>`; return; }
  const W=720,H=220,pl=40,pr=40,pt=18,pb=28;
  const x=i=>pl+i*(W-pl-pr)/(h.length-1);
  const hrs=h.map(d=>d.hr), sb=h.map(d=>d.sbp);
  const yr=(lo,hi)=>v=>pt+(1-(v-lo)/(hi-lo))*(H-pt-pb);
  const hlo=Math.floor(Math.min(...hrs,55)/10)*10, hhi=Math.ceil(Math.max(...hrs,95)/10)*10;
  const slo=Math.floor(Math.min(...sb,100)/20)*20, shi=Math.ceil(Math.max(...sb,160)/20)*20;
  const yh=yr(hlo,hhi), ys=yr(slo,shi);
  const line=(arr,y)=>arr.map((v,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  let g="";
  for(let t=0;t<=4;t++){ const yy=pt+t*(H-pt-pb)/4;
    g+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="var(--line)"/>`;
    g+=`<text x="${pl-6}" y="${yy+4}" text-anchor="end" font-size="10" fill="var(--accent)">${Math.round(hhi-t*(hhi-hlo)/4)}</text>`;
    g+=`<text x="${W-pr+6}" y="${yy+4}" font-size="10" fill="var(--warn)">${Math.round(shi-t*(shi-slo)/4)}</text>`;}
  [...new Set([0,Math.floor((h.length-1)/2),h.length-1])].forEach(i=>g+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="10" fill="var(--muted)">${h[i].date}</text>`);
  const b=baseline("hr");
  const pts=h.map((d,i)=>{ const z=b?(d.hr-b.m)/b.sd:0; return z>=2.5?`<circle cx="${x(i)}" cy="${yh(d.hr)}" r="5" fill="var(--bad)"/>`:""; }).join("");
  $("chart").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend of resting heart rate and systolic blood pressure">
    ${g}<path d="${line(sb,ys)}" fill="none" stroke="var(--warn)" stroke-width="2"/>
    <path d="${line(hrs,yh)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
    <circle cx="${x(h.length-1)}" cy="${yh(hrs[hrs.length-1])}" r="4" fill="var(--accent)"/>${pts}
    <text x="${pl}" y="11" font-size="10" fill="var(--accent)">Resting HR (bpm)</text>
    <text x="${W-pr}" y="11" font-size="10" text-anchor="end" fill="var(--warn)">Systolic BP (mmHg)</text>
  </svg><p class="note">Red dots mark days your resting heart rate was unusually high for you (more than 2.5 standard deviations above your average).</p>`;
}

function fmtDate(d){ return d.toLocaleDateString(undefined,{month:"short",day:"numeric"}); }
// JSON turns NaN into null; store blanks as null on purpose so reloads match
const clean = r => { const o={}; for(const k in r) o[k] = (typeof r[k]==="number" && !isFinite(r[k])) ? null : r[k]; return o; };
function sample(){
  const out=[], today=new Date(), base=readForm();
  for(let i=20;i>=1;i--){
    const d=new Date(today); d.setDate(d.getDate()-i);
    const drift = i<=3 ? (4-i)*5 : 0;
    const rec={date:fmtDate(d), hr:Math.round(68+Math.sin(i)*3+drift+(i%3)), sbp:Math.round(134+Math.cos(i*1.3)*6+drift*0.6), dbp:Math.round(84+Math.sin(i*.7)*4),
      spo2:96+(i%3===0?1:0), hrv:Math.round(38+Math.cos(i)*4-drift*0.8), temp:98.4, sleep:[6,5.5,6.5,5,7][i%5]};
    rec.risk = MODEL ? MODEL.predict(toUCI(Object.assign({},base,rec))).p : null;
    out.push(rec);
  }
  return out;
}

let heartStarted = false;
function startHeart(){
  if(heartStarted) return; heartStarted = true;
  if(!heartHist.length){ heartHist=sample(); isExample=true; }
  render();
  fetch("data/heart-combined.csv").then(r=>{ if(!r.ok) throw new Error(r.status); return r.text(); }).then(text=>{
    setTimeout(()=>{
      MODEL = ML.train(text);
      if(isExample) heartHist=sample();
      renderModelCard(); render();
    }, 30);
  }).catch(()=>{
    $("riskNum").textContent="–"; $("riskPill").textContent="Training data didn't load"; $("riskPill").className="pill warn";
    $("sevLine").textContent="Reload to try again. Emergency alerts and the symptom matcher still work.";
    $("stats").innerHTML=`<p class="note">The dataset file (data/heart-combined.csv) could not be loaded, so the model is not trained.</p>`;
  });
}

$("symChks").innerHTML = SYMPTOMS.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="s_${k}"${k==="tired"?" checked":""}> ${l}</label>`).join("");
$("form").addEventListener("input",render);
$("form").addEventListener("change",render);
$("form").addEventListener("submit",e=>{
  e.preventDefault();
  if(isExample){ heartHist=[]; isExample=false; }
  const r=clean(readForm()); r.date=fmtDate(new Date()); r.risk = MODEL ? MODEL.predict(toUCI(readForm())).p : null;
  heartHist.push(r);
  const ok=saveList(HEART_KEY, heartHist);
  $("saveMsg").textContent = ok ? `Saved check-in for ${r.date}.` : `Saved for this visit only. This browser is blocking storage, so history will not be kept after you close the page.`;
  render();
});
$("conds").addEventListener("click",e=>{
  const b=e.target.closest(".cond"); if(!b) return;
  selected=b.dataset.id;
  document.querySelectorAll(".cond").forEach(x=>x.setAttribute("aria-pressed", x.dataset.id===selected));
  renderResearch(selected, matchConditions(readForm(), null).sym);
});
$("exploreBy").addEventListener("change",()=>MODEL&&renderExplore());
$("loadSample").addEventListener("click",()=>{ heartHist=sample(); isExample=true; $("saveMsg").textContent="Loaded 20 days of example readings (not saved). Your first real check-in replaces them."; render(); });
$("clearAll").addEventListener("click",()=>{ heartHist=[]; isExample=false; saveList(HEART_KEY, heartHist); $("saveMsg").textContent="Heart history cleared."; render(); });
