/* ================= SYMPTOM CHECKER: logic ================= */
const SX_KEY = "earlypulse.symptoms.v1";
let sxHist = loadList(SX_KEY);
let sxCustom = [];          // symptoms typed in that the app doesn't recognize
const CHRONIC = ["diab","hypothy","hyperthy","ckd","depress","parkinsons","hf","tb"], ACUTE = ["cold","flu","gastro","strep","ear","sinus","uti","pneu","append","kidinf","mening","anaph"];

// Returns {s} for one clear match, {options:[...]} when a word fits several symptoms, {negated:true} for "no fever", or {}.
// Everyday words for each symptom: English, plus Spanish (SX_ES, from i18n/sx-es.json). Accents are ignored.
const sxNorm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z' ]/g," ").replace(/\s+/g," ").trim();
const sxWordsOf = s => [...s.words, ...((typeof SX_ES!=="undefined" && SX_ES[s.id]) || [])].map(sxNorm);
function sxFind(text){
  const t = sxNorm(text);
  if(!t) return {};
  // an exact everyday phrase wins first, so "no puedo respirar" (can't breathe) isn't read as "no ..."
  for(const s of Object.values(SX)) if(sxNorm(s.label)===t || sxWordsOf(s).includes(t)) return { s };
  if(/^(no|not|without|never|don't have|dont have|sin|nunca|no tengo|no he tenido|tampoco)\b/.test(t)) return { negated:true };
  const hits = Object.values(SX).filter(s=>sxWordsOf(s).some(w=>w.length>=4 && (t.includes(w) || (t.length>=5 && w.includes(t)))));
  if(hits.length===1) return { s:hits[0] };
  if(hits.length>1) return { options:hits.slice(0,4) };
  return {};
}
function readSx(){
  const x={ dur:$("sx_dur").value, sev:$("sx_sev").value, temp:num("sx_temp"), age:num("sx_age"), sex:$("sx_sex").value, preg:on("sx_preg"), immune:on("sx_immune"), chronic:on("sx_chronic") };
  x.on = Object.keys(SX).filter(id=>on("sx_"+id));
  x.has = id => x.on.includes(id);
  if(isFinite(x.temp) && x.temp>=100.4 && !x.has("fever")) x.on.push("fever");     // a measured fever counts as the symptom
  return x;
}
// How common a condition is before looking at symptoms, adjusted for how long, age, sex and health. Notes explain each change.
const SX_DUR_TXT={ today:"started today", days:"1–3 days", week:"4–7 days", weeks:"1–3 weeks", long:"more than 3 weeks" };
function sxPrior(c,x){
  let prior=c.prior; const notes=[], up=t=>notes.push({up:true,t}), down=t=>notes.push({up:false,t});
  if(x.dur==="long" || x.dur==="weeks"){
    if(CHRONIC.includes(c.id)){ prior*=3; up(`Lasting ${SX_DUR_TXT[x.dur]} fits a longer-term condition like this one.`); }
    if(ACUTE.includes(c.id)){ prior*=x.dur==="long"?0.2:0.5; down(`This usually clears up sooner than ${SX_DUR_TXT[x.dur]}.`); } }
  if(x.dur==="today" || x.dur==="days"){ if(CHRONIC.includes(c.id)){ prior*=0.5; down("This usually builds up slowly, and your symptoms are recent."); } }
  if(c.longCough && x.has("cough")){ const f=x.dur==="long"?20:(x.dur==="weeks"?3:0.05); prior*=f; f>1 ? up(`A cough lasting ${SX_DUR_TXT[x.dur]} fits this.`) : down("This causes a cough that lasts weeks, and yours is recent."); }
  if(x.age>=65 && ["mi","stroke","pneu","afib","hf","sepsis"].includes(c.id)){ prior*=2; up("This is more common after 65."); }
  if(x.age<40 && ["mi","stroke","afib","hf","parkinsons"].includes(c.id)){ prior*=0.3; down("This is uncommon under 40."); }
  if(x.sex==="M" && c.id==="uti"){ prior*=0.3; down("This is less common in men."); }
  if(x.chronic && ["pneu","hf","ckd","sepsis"].includes(c.id)){ prior*=1.5; up("Heart, lung or kidney disease or diabetes raises the chance of this."); }
  return { prior, notes };
}
// Why a condition ranked where it did: each symptom's weight is how much more often it comes with this condition than in general.
function sxWhy(c,x){
  const lab=s=>SX[s]?SX[s].label:s, fits=[], against=[];
  x.on.forEach(s=>{ const r=(c.p[s] ?? (c.absent&&c.absent[s]) ?? 0.02)/0.03;
    if(r>=1.5) fits.push([r, `<li><span class="wt ${r>=20?"w3":r>=8?"w2":"w1"}">${r>=20?"Strong":r>=8?"Good":"Some"}</span><span data-t>${esc(lab(s))}</span></li>`]);
    else against.push(`<li><span class="wt w0">Unusual</span><span data-t>${esc(lab(s))}</span><span data-t>isn't typical of this</span></li>`); });
  const missing=Object.entries(c.p).filter(([s,p])=>p>=0.7 && !x.has(s)).map(([s])=>`<li><span class="wt w0">Missing</span><span data-t>Usually comes with:</span><span data-t>${esc(lab(s))}</span><span data-t>(you didn't mention it)</span></li>`);
  const pr=sxPrior(c,x).notes.map(n=>`<li><span class="wt ${n.up?"w1":"w0"}">${n.up?"More likely":"Less likely"}</span>${n.t}</li>`);
  const unk=sxCustom.length?`<p class="note">Words the checker doesn't know (${sxCustom.map(t=>"“"+esc(t)+"”").join(", ")}) don't change this ranking, only the advice on how soon to get care.</p>`:"";
  return `<details class="why"><summary>Why this?</summary><div class="whyb">${fits.length?`<p class="wh">What fits</p><ul>${fits.sort((a,b)=>b[0]-a[0]).map(f=>f[1]).join("")}</ul>`:""}${against.length+missing.length?`<p class="wh">What doesn't fit</p><ul>${against.join("")}${missing.join("")}</ul>`:""}${pr.length?`<p class="wh">Your age, health and timing</p><ul>${pr.join("")}</ul>`:""}${unk}<p class="note">“Strong” means the symptom is over 20 times more common with this condition than in general.</p></div></details>`;
}
function sxMatch(x){
  const scores = SX_CONDITIONS.map(c=>{
    let ll=Math.log(sxPrior(c,x).prior);
    x.on.forEach(s=>{ ll+=Math.log((c.p[s] ?? (c.absent&&c.absent[s]) ?? 0.02)/0.03); });
    Object.entries(c.p).forEach(([s,p])=>{ if(p>=0.7 && !x.has(s)) ll+=Math.log(1-p); });
    return {c, ll};
  });
  const m=Math.max(...scores.map(s=>s.ll)), t=scores.reduce((a,s)=>a+Math.exp(s.ll-m),0);
  return scores.map(s=>({...s, p:Math.exp(s.ll-m)/t})).sort((a,b)=>b.p-a.p);
}
function sxUrgency(x, matches){
  const h=x.has, R=[[],[],[],[]], add=(lvl,msg)=>R[lvl].push(msg);
  const fever = h("fever");
  if(h("facedroop")||h("speech")||h("numb")) add(3,"Face drooping, slurred speech or weakness on one side are possible signs of a stroke. Stroke treatment works best when it starts early, so it helps to note the time these began.");
  if(h("worsthead")) add(3,"A sudden, severe 'worst ever' headache should be checked right away, to rule out bleeding in the brain.");
  if(h("severesob")) add(3,"Having a hard time breathing is something to get help with right away.");
  if(h("throatswell")) add(3,"Swelling of the lips, tongue or throat can affect breathing. If you have an epinephrine auto-injector, use it.");
  if(h("chestpain")) (x.age>=30||h("sob")||h("coldsweat")||h("nausea")||h("faint")||h("dizzy")) ? add(3,"Chest pain or pressure, especially with sweating, nausea, breathlessness or dizziness, should be checked right away to rule out a heart attack.") : add(2,"New chest pain should be checked today.");
  if(h("confusion")) (fever||x.age>=65||h("dizzy")) ? add(3,"New confusion with fever or dizziness, or in an older adult, should be checked right away for an infection or stroke.") : add(2,"New confusion or unusual drowsiness should be checked today.");
  if(h("vomitblood")) add(3,"Vomiting blood should be checked right away for bleeding in the stomach.");
  if(h("blackstool")) (h("dizzy")||h("faint")) ? add(3,"Black or bloody stools with dizziness should be checked right away for bleeding inside the gut.") : add(2,"Black, tarry or bloody stools should be checked today.");
  if(h("stiffneck") && (fever||h("headache"))) add(3,"Fever or headache with a stiff neck should be checked right away to rule out meningitis.");
  if(fever && (h("confusion")||h("littlepee")) && (h("palp")||h("sob"))) add(3,"Fever with confusion or little urine, plus a racing heart or fast breathing, should be checked right away for sepsis (a strong reaction to an infection).");
  if(h("faint")) (h("chestpain")||h("palp")) ? add(3,"Fainting with chest pain or a racing heart should be checked right away for a heart rhythm problem.") : add(2,"Fainting should be checked today.");
  if(h("rlq")) add(2,"Severe lower-right belly pain can be appendicitis. Go to an emergency department or urgent care today.");
  if(h("legswell")) add(2,"One swollen, painful leg can be a blood clot. Get it checked today.");
  if(h("spreadred")) fever ? add(2,"Spreading redness with fever is a skin infection that needs antibiotics today.") : add(1,"Draw a line around the red area. If it spreads, get seen today.");
  if(h("flank") && fever) add(2,"Back or side pain with fever can be a kidney infection.");
  if(h("littlepee")) add(2,"Peeing very little or not at all can mean dehydration or a kidney problem.");
  if(h("coughblood")) add(2,"Coughing up blood should be checked today. Call 911 if it's more than a teaspoon.");
  if(h("vision")) add(2,"Sudden vision changes should be checked today.");
  if(h("sob")) add(2,"Shortness of breath should be checked today.");
  if(h("palp") && (h("dizzy")||h("sob"))) add(2,"A racing heartbeat with dizziness or breathlessness should be checked today.");
  if(isFinite(x.temp) && x.temp>=(x.age>=65?102:103)) add(2,`A temperature of ${x.temp}°F is high${x.age>=65?" for someone over 65":""}.`);
  if(isFinite(x.temp) && x.temp<=95) add(2,`A temperature of ${x.temp}°F is too low (hypothermia). Warm up slowly and get checked today; call 911 if confused or very drowsy.`);
  if(fever && x.age<1) add(2,"Any fever in a baby under 1 should be checked by a doctor today (under 3 months: go now).");
  if(fever && (x.preg||x.immune)) add(2,`Fever ${x.preg?"during pregnancy":"with a weakened immune system"} should be checked today.`);
  if(fever && x.age>=65 && (h("cough")||h("burnpee"))) add(2,"Infections can turn serious faster after 65.");
  if(x.sev==="severe") add(2,"Symptoms that stop you doing normal things should be seen today.");
  if(x.dur==="long") add(1,`Symptoms lasting more than 3 weeks should be checked${h("cough")?", including a TB test for a cough this long":""}.`);
  if(x.dur==="weeks" && x.sev!=="mild") add(1,"Symptoms lasting 1–3 weeks that aren't improving are worth a visit.");
  if(x.dur==="week" && x.sev==="moderate" && fever) add(1,"A fever lasting several days should be checked.");
  if(h("breast")) add(1,"Any new breast or armpit lump should be examined within 1–2 weeks.");
  if(h("mole")) add(1,"A new or changing mole should be looked at within a few weeks.");
  if(h("weightloss")||h("nightsweats")) add(1,"Unexplained weight loss or night sweats should be checked.");
  if(h("bloodpee")) add(1,"Blood in the urine should be checked.");
  if(h("thirst") && h("freqpee")) add(1,"Thirst and peeing a lot can be high blood sugar. Get a glucose or HbA1c test.");
  if(h("tremor")||h("slowmove")) add(1,"New shaking or slowness is worth mentioning to a doctor.");
  if(sxCustom.length && x.sev!=="mild") add(1,"Some of your symptoms aren't in this checker's list. If they're new or worrying, get them looked at.");
  // The best-matching condition can raise the level too (soft matches never trigger 911 on their own)
  const top = matches[0];
  if(top && top.p>=0.25 && x.on.length) { const u=Math.min(top.c.u, 2); if(u>0 && !R.slice(u).some(r=>r.length)) add(u, `<span data-t>Best fit for your symptoms:</span> <span data-t>${top.c.name}</span>. <span data-t>${u===2?"This usually needs a doctor today.":"This usually needs a visit in the next few days."}</span>`); }
  const level = [3,2,1,0].find(l=>R[l].length) ?? 0;
  return { level, reasons:R };
}
function renderSx(){
  const x=readSx();
  const chips=[...x.on.filter(id=>SX[id]).map(id=>(id==="fever"&&!on("sx_fever")) ? `<span class="chip">Fever (from your temperature)</span>` : `<button type="button" class="chip" data-rm="${id}" title="Remove">${SX[id].label} ×</button>`), ...sxCustom.map((t,i)=>`<button type="button" class="chip custom" data-rmc="${i}" title="Remove">${esc(t)} ×</button>`)];
  $("sxSelected").innerHTML = chips.length ? `<div class="factors"><h3>Your symptoms (${chips.length})</h3><div class="chips">${chips.join("")}</div>${sxCustom.length?`<span class="note">Grey ones aren't in the checker's list, but they still count toward whether to see a doctor.</span>`:""}</div>` : "";
  const none = !x.on.length && !sxCustom.length;
  const matches = none ? [] : sxMatch(x), u = sxUrgency(x, matches);
  if(none) $("sxAlert").innerHTML=`<div class="alert ok"><strong>Tell me what's going on</strong><span>Tick your symptoms or type them in. If you think it's an emergency, call 911 now.</span></div>`;
  else {
    const [title,tone]=SX_URG[u.level], list=[...u.reasons[u.level], ...(u.level<3?[]:u.reasons[2])];
    const sub = u.level===3?"This isn't a diagnosis, and it doesn't mean the worst is happening. These are signs doctors want to see right away, and paramedics can start helping on the way. Tell the dispatcher your symptoms and when they started, and let someone else do the driving."
      : u.level===2?"Call your doctor's office now. If it's closed, go to urgent care, or the emergency department if symptoms are getting worse. Far from care? A nurse line or telehealth visit can tell you where to go."
      : u.level===1?"Call your clinic for an appointment, or book a telehealth visit. Go sooner if things get worse."
      : "Rest and look after yourself at home. Get help if any of the warning signs below appear.";
    // Use the drive time saved on the "Distance to care" page
    let erMin=NaN; try{ erMin=+localStorage.getItem("earlypulse.erMinutes"); }catch(e){}
    const far = isFinite(erMin) && erMin>=30 ? (u.level===3 ? `You're about ${erMin} minutes from an ER, so calling 911 is better than driving there: care can start on the way.`
      : u.level===2 ? `You're about ${erMin} minutes from an ER, so set off early. Don't wait for it to get worse or for evening.`
      : u.level===1 && erMin>=60 ? `You live about ${erMin} minutes from an ER: if anything gets worse, act sooner than you would in town.` : "") : "";
    $("sxAlert").innerHTML=`<div class="alert ${tone}"><strong>${title}</strong><span>${sub}</span>${far?`<span class="farnote">${far}</span>`:""}${list.length?`<ul>${list.map(r=>`<li>${r}</li>`).join("")}</ul>`:""}<a class="back" href="#distance">${isFinite(erMin)&&erMin>0?"Update":"Set"} your distance to the nearest ER →</a></div>`;
  }
  $("sxCrisis").innerHTML = x.has("selfharm") ? `<div class="alert bad"><strong>You don't have to go through this alone</strong><span>Call or text <strong>988</strong> (Suicide &amp; Crisis Lifeline) any time, day or night. If you might act on these thoughts right now, call 911 or go to the nearest emergency department.</span></div>` : "";
  const shown = matches.filter(m=>m.p>=0.02).slice(0,6);
  const pill=c=>{ const tone=SX_URG[c.u][1]; return `<span class="pill ${tone}">${c.u===3?"Call 911":c.u===2?"Same day":c.u===1?"See a doctor":"Usually home care"}</span>`; };
  $("sxMatches").innerHTML = none ? `<p class="note">Possible causes will appear here.</p>` : shown.map((m,i)=>`<div class="sxopt${i===0?" top":""}"><span class="nm">${m.c.name}</span><span class="pct">${Math.min(99,Math.round(m.p*100))}%</span><span class="pb"><i style="width:${(m.p*100).toFixed(1)}%"></i></span><span class="note about">${m.c.about}</span>${sxWhy(m.c,x)}<span class="act">${pill(m.c)}${m.c.check?`<a class="gocheck${i===0?"":" ghost"}" href="#${m.c.check}">Take the ${SX_CHECK_NAMES[m.c.check]} ›</a>`:`<span class="note">No detailed check for this one. Follow the advice above.</span>`}</span></div>`).join("")
    + (shown.length?`<p class="note">How well each fits your symptoms compared with the others listed. Not a diagnosis.</p>`:"");
  // "Your next step": the detailed checks that fit the likeliest causes (one button per check)
  const nextChecks=[...new Set(shown.filter(m=>m.c.check && m.p>=0.05).map(m=>m.c.check))].slice(0,3);
  $("sxNext").innerHTML = (!none && nextChecks.length) ? `<div class="sxnext"><h3>${u.level===3?"After you've called 911":"Your next step"}</h3><p>${nextChecks.length===1?"This detailed check":"These detailed checks"} can look closer at what fits your symptoms best:</p><div class="row">${nextChecks.map(c=>`<a class="gocheck" href="#${c}">${SX_CHECK_NAMES[c]} ›</a>`).join("")}</div></div>` : "";
  // emergencies show on the symptom screen right away, without waiting for "See my results"
  $("sxLive").innerHTML = (!none && u.level===3 ? `<div class="alert bad"><strong>These symptoms warrant calling 911</strong><span>${u.reasons[3][0]||""} You can call now and come back to this later.</span></div>` : "") + (x.has("selfharm") ? `<div class="alert bad"><strong>You don't have to go through this alone</strong><span>Call or text <strong>988</strong> any time. If you might act on these thoughts right now, call 911.</span></div>` : "");
  const top=matches[0];
  $("sxCare").innerHTML = (!none && u.level<=1) ? `<div style="display:flex;flex-direction:column;gap:8px"><h3>${u.level===0?"Looking after yourself":"Until you're seen"}</h3><ul class="tips">${top&&top.c.care?`<li>${top.c.care}</li>`:""}<li>Rest and drink plenty of fluids. Acetaminophen or ibuprofen can ease fever and aches if they're safe for you.</li><li>Get help sooner if you have trouble breathing, chest pain, confusion, can't keep fluids down, stop peeing, or a fever lasts more than 3 days or comes back after getting better.</li></ul></div>` : "";
  renderSxHistory();
  return {x, u, top};
}
function sxAdd(){
  const raw=$("sx_text").value.trim(); if(!raw) return;
  const parts=raw.split(/,| and | y |;/i).map(s=>s.trim()).filter(Boolean), msgs=[];
  const ask=[];
  parts.forEach(p=>{ const f=sxFind(p);
    if(f.negated) msgs.push(`Skipped "${p}" (nothing to add for a symptom you don't have)`);
    else if(f.s){ $("sx_"+f.s.id).checked=true; msgs.push(`Added "${f.s.label}"`); }
    else if(f.options) ask.push([p,f.options]);
    else if(!sxCustom.some(c=>c.toLowerCase()===p.toLowerCase())){ sxCustom.push(p.slice(0,60)); msgs.push(`Added "${p.slice(0,60)}" (not in the list, but it still counts)`); }
  });
  $("sx_text").value="";
  // Ambiguous words ("blood") ask which symptom was meant instead of guessing
  $("sx_addMsg").innerHTML = msgs.map(m=>`<span data-t>${esc(m)}.</span>`).join(" ") + ask.map(([p,opts])=>` Which did you mean by "${esc(p)}"? ${opts.map(s=>`<button type="button" class="chip" data-pick="${s.id}">${esc(s.label)}</button>`).join(" ")}`).join("");
  renderSx();
}
function renderSxHistory(){
  const rows=sxHist.slice(-10).reverse();
  $("sxHistNote").textContent = sxHist.length ? `${sxHist.length} saved` : "No saved checks yet";
  $("sxHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Symptoms</th><th>Advice</th><th>Best match</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td style="font-family:var(--body)">${esc(h.symptoms)}</td><td style="font-family:var(--body)">${esc(h.advice)}</td><td style="font-family:var(--body)">${esc(h.top||"–")}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Saved checks help you tell a doctor how your symptoms changed.</td></tr>`;
}
$("sxGroups").innerHTML = SX_GROUPS.map(([g,list])=>`<fieldset><h3>${g}</h3><div class="chks">${list.map(([id,label])=>`<label class="chk${["facedroop","speech","numb","worsthead","severesob","throatswell","chestpain","selfharm","vomitblood","confusion"].includes(id)?" sym":""}"><input type="checkbox" id="sx_${id}"> ${label}</label>`).join("")}</div></fieldset>`).join("");
// typing suggestions in the current language
function sxSuggest(){ const es = typeof I18N!=="undefined" && I18N.lang==="es";
  const words = es ? Object.values(SX).flatMap(s=>(typeof SX_ES!=="undefined" && SX_ES[s.id]) || []) : Object.values(SX).flatMap(s=>[s.label.toLowerCase(), ...s.words]);
  $("sxWords").innerHTML = [...new Set(words)].sort().map(w=>`<option value="${esc(w)}"></option>`).join(""); }
sxSuggest();
if(typeof document!=="undefined" && document.addEventListener) document.addEventListener("langchange", sxSuggest);
$("sxform").addEventListener("input",e=>{ if(e.target.id!=="sx_text") renderSx(); });
$("sxform").addEventListener("change",e=>{ if(e.target.id!=="sx_text") renderSx(); });
$("sx_add").addEventListener("click",sxAdd);
$("sx_addMsg").addEventListener("click",e=>{ const b=e.target.closest("button[data-pick]"); if(!b) return; $("sx_"+b.dataset.pick).checked=true; $("sx_addMsg").textContent=`Added "${SX[b.dataset.pick].label}".`; renderSx(); });
$("sx_text").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); sxAdd(); } });
$("sxSelected").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.rm){ $("sx_"+b.dataset.rm).checked=false; } else if(b.dataset.rmc!=null){ sxCustom.splice(+b.dataset.rmc,1); }
  renderSx(); });
$("sx_reset").addEventListener("click",()=>{ Object.keys(SX).forEach(id=>$("sx_"+id).checked=false); sxCustom=[]; $("sx_temp").value=""; $("sx_addMsg").textContent=""; $("sx_saveMsg").textContent=""; $("sx_formMsg").textContent=""; renderSx(); });
// Voice: speak symptoms (Web Speech API where the browser has it) and hear the results read out (works offline)
const SXW = typeof window!=="undefined" ? window : {};
const sxEs = () => typeof I18N!=="undefined" && I18N.lang==="es";
const SpeechRec = SXW.SpeechRecognition || SXW.webkitSpeechRecognition;
let sxRec=null;
if(SpeechRec){ $("sx_mic").hidden=false; $("sx_micNote").hidden=false; }
$("sx_mic").addEventListener("click",()=>{
  if(sxRec){ sxRec.stop(); return; }
  sxRec=new SpeechRec(); sxRec.lang=sxEs()?"es-US":"en-US"; sxRec.interimResults=true; let heard="";
  sxRec.onresult=e=>{ heard=[...e.results].map(r=>r[0].transcript).join(" "); $("sx_text").value=heard; };
  sxRec.onerror=e=>{ $("sx_addMsg").textContent = e.error==="not-allowed"||e.error==="service-not-allowed" ? "Microphone access was blocked. You can type your symptoms instead." : e.error==="network" ? "Voice needs an internet connection. You can type your symptoms instead." : e.error==="no-speech" ? "Didn't hear anything. Tap Speak and try again." : "Voice didn't work this time. You can type your symptoms instead."; };
  sxRec.onend=()=>{ sxRec=null; $("sx_mic").textContent="🎤 Speak"; if(heard.trim()) sxAdd(); };
  $("sx_mic").textContent="■ Stop listening"; $("sx_addMsg").textContent="Listening… say your symptoms, like “sore throat and a fever”.";
  try{ sxRec.start(); }catch(e){ sxRec=null; $("sx_mic").textContent="🎤 Speak"; }
});
const sxSynth = SXW.speechSynthesis;
if(sxSynth && SXW.SpeechSynthesisUtterance) $("sx_speak").hidden=false;
function sxStopSpeaking(){ if(sxSynth) sxSynth.cancel(); $("sx_speak").textContent="🔊 Read aloud"; }
$("sx_speak").addEventListener("click",()=>{
  if(sxSynth.speaking){ sxStopSpeaking(); return; }
  const txt=el=>el?el.textContent.trim():"", alert=$("sxAlert").querySelector(".alert");
  const parts=[txt(alert&&alert.querySelector("strong")), ...[...(alert?alert.querySelectorAll("span, li"):[])].map(txt)];
  const opts=[...$("sxMatches").querySelectorAll(".sxopt")].slice(0,3).map(o=>txt(o.querySelector(".nm"))+", "+txt(o.querySelector(".pct")).replace("%",sxEs()?" por ciento":" percent"));
  const T=s=>(typeof I18N!=="undefined" && I18N.t(s)) || s;
  if(opts.length) parts.push(T("What it might be:")+" "+opts.join(". ")+".");
  const next=[...$("sxNext").querySelectorAll(".gocheck")].map(a=>txt(a).replace("›",""));
  if(next.length) parts.push(T("Your next step:")+" "+next.join(sxEs()?", o ":", or ")+".");
  parts.push(T("This is a guide to how soon to get care, not a diagnosis."));
  const u=new SXW.SpeechSynthesisUtterance(parts.filter(Boolean).join(" ")); u.lang=sxEs()?"es-US":"en-US"; u.rate=0.95;
  u.onend=u.onerror=()=>{ $("sx_speak").textContent="🔊 Read aloud"; };
  sxSynth.cancel(); sxSynth.speak(u); $("sx_speak").textContent="■ Stop reading";
});
if(SXW.addEventListener) SXW.addEventListener("hashchange",()=>{ if(sxSynth) sxStopSpeaking(); if(sxRec) sxRec.abort(); });
function sxScreen(results){ if(!results && sxSynth) sxStopSpeaking(); $("sxform").hidden=results; $("sxResults").hidden=!results; window.scrollTo(0,0); if(results && $("sxResTitle").focus) $("sxResTitle").focus(); }
$("sxform").addEventListener("submit",e=>{ e.preventDefault(); const {x}=renderSx();
  if(!x.on.length && !sxCustom.length){ $("sx_formMsg").textContent="Add at least one symptom first."; return; }
  $("sx_formMsg").textContent=""; $("sx_saveMsg").textContent=""; sxScreen(true); });
$("sx_edit").addEventListener("click",()=>sxScreen(false));
$("sx_again").addEventListener("click",()=>{ $("sx_reset").click(); sxScreen(false); });
$("sx_save").addEventListener("click",()=>{ const {x,u,top}=renderSx(); if(!x.on.length && !sxCustom.length) return;
  sxHist.push({date:fmtDate(new Date()), symptoms:[...x.on.filter(id=>SX[id]).map(id=>SX[id].label), ...sxCustom].join("; ").slice(0,200), advice:SX_URG[u.level][0], top:top?top.c.name:""});
  $("sx_saveMsg").textContent = saveList(SX_KEY, sxHist) ? "Saved. Show this to your doctor if you go." : "Saved for this visit only. This browser is blocking storage."; renderSxHistory(); });
