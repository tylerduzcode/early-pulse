/* ================= PARKINSON'S EARLY-SIGNS CHECK ================= */
const PARK_KEY = "earlypulse.parkinsons.v1";
let parkHist = loadList(PARK_KEY);
// Movement (motor) signs: a clinician looks for slowness plus tremor at rest or stiffness
const PMOTOR = [["slow","Moving more slowly, or everyday tasks take longer"],["stiff","Stiff arms, legs or neck"],["shuffle","Shorter, shuffling steps"],
  ["armswing","One arm swings less when walking"],["writing","Handwriting has become smaller or cramped"],["face","Others say my face looks serious or blank"],
  ["voice","My voice has become softer or hoarse"],["balance","Trouble with balance or falls"],["stoop","Stooping or hunching over"]];
// Non-motor signs that can appear years earlier (prodromal)
const PEARLY = [["rbd","Acting out dreams in sleep (punching, kicking, shouting)"],["smell","Losing my sense of smell"],["constip","Constipation most days"],
  ["dizzy","Dizzy or faint when standing up"],["mood","New low mood, worry or loss of interest"],["family","A parent, brother or sister has Parkinson's"]];
const PMIMIC = [["meds","Take antipsychotic or anti-nausea medicine (e.g. haloperidol, metoclopramide)"],["thyroid","Overactive thyroid, lots of caffeine, or anxiety"],["alcohol","Shaking gets better after a drink of alcohol"]];
const PLABEL = Object.fromEntries([...PMOTOR, ...PEARLY, ...PMIMIC]);

function readPark(){
  const p={ age:num("p_age"), tremor:$("p_tremor").value, onset:$("p_onset").value };
  [...PMOTOR,...PEARLY,...PMIMIC].forEach(([k])=>p[k]=on("p_"+k));
  return p;
}
function assessPark(p){
  const restTremor = p.tremor==="rest"||p.tremor==="both", actionTremor = p.tremor==="action"||p.tremor==="both";
  const motor = PMOTOR.filter(([k])=>p[k]).map(([k])=>k), early = PEARLY.filter(([k])=>p[k] && k!=="family").map(([k])=>k);
  // The core pattern clinicians look for: slowness plus rest tremor or stiffness
  const core = p.slow && (restTremor || p.stiff);
  const motorCount = motor.length + (restTremor?1:0);
  let level, title, text;
  if(p.onset==="sudden" && (motorCount>0 || p.tremor!=="none")){
    level="bad"; title="Sudden changes need care now";
    text="Parkinson's develops slowly. Weakness, trouble speaking or walking, or a new tremor that came on suddenly can be a stroke or another urgent problem. Call 911 if it started in the last few hours or is getting worse.";
  } else if(core || motorCount>=3){
    level="warn"; title="Ask a doctor about these signs";
    text="You described the movement pattern doctors look for in Parkinson's. Many other things cause it too, and only an exam can tell. Make an appointment and ask whether you should see a neurologist.";
  } else if(motorCount>=1 || (early.length>=2 && p.age>=50) || p.rbd){
    level="warn"; title="Mention these at your next visit";
    text=p.rbd&&motorCount===0?"Acting out dreams (REM sleep behavior disorder) is worth telling a doctor about. It can have several causes, and a sleep specialist can confirm it.":"Some of what you described can be early signs, but they're also common for many other reasons. Bring them up at your next check-up, sooner if they get worse.";
  } else { level="ok"; title="No early signs found"; text="Nothing you entered points toward Parkinson's. Run the check again if anything changes."; }
  return {level,title,text,restTremor,actionTremor,motor,early,core};
}
function renderPark(){
  const p=readPark(), a=assessPark(p);
  $("pAlert").innerHTML=`<div class="alert ${a.level}"><strong>${a.title}</strong><span>${a.text}</span></div>`;
  const found=[];
  if(a.restTremor) found.push(["Tremor at rest","Typical of Parkinson's: shaking while the hand is relaxed that eases when you use it."]);
  if(a.actionTremor) found.push(["Tremor when using your hands","More typical of essential tremor, which is about 8 times more common than Parkinson's."]);
  a.motor.forEach(k=>found.push([PLABEL[k],"Movement sign"]));
  a.early.forEach(k=>found.push([PLABEL[k],"Possible early (non-movement) sign"]));
  if(p.family) found.push([PLABEL.family,"Raises risk a little; most people with a relative never get it"]);
  $("pFound").innerHTML = found.length ? `<h3>What you described</h3>${found.map(([t,d])=>`<span><strong>${t}</strong>. <span class="note">${d}</span></span>`).join("")}` : "";
  const tips=[];
  if(a.level!=="ok" && a.level!=="bad"){
    tips.push("Write down when each sign started and whether it's on one side of the body. Parkinson's usually starts on one side.");
    tips.push("If you can, take a short video of the tremor or your walking to show the doctor.");
  }
  if(p.meds) tips.push("Some medicines cause Parkinson-like symptoms that go away when the medicine is changed. Ask the prescriber; don't stop it on your own.");
  if(p.thyroid || p.alcohol || (a.actionTremor && !a.restTremor)) tips.push("Shaking with action, shaking that eases after alcohol, caffeine, anxiety or thyroid problems point toward other causes, such as essential tremor. A doctor can sort these out.");
  if(p.dizzy) tips.push("Stand up slowly and drink enough fluids. Tell a doctor if you nearly faint.");
  if(p.mood) tips.push("Low mood is treatable whatever the cause. You can call or text 988 any time if you're struggling.");
  tips.push("Regular exercise such as walking, cycling or dancing is good for movement and balance.");
  if(a.level!=="ok") tips.push("No neurologist nearby? Many offer telehealth visits, and your primary care clinician can do the first exam.");
  $("pTips").innerHTML=tips.map(t=>`<li>${t}</li>`).join("");
  renderParkHistory();
  return {p,a};
}
function renderParkStats(){
  const m=PARK_META, pc=v=>(v*100).toFixed(0)+"%";
  $("pStats").innerHTML=[["75%","scored by always guessing \"Parkinson's\""],[pc(m.allFeatures.personAcc),"of people classified right, 22 lab features"],[pc(m.appFeatures.personAcc),"with the 12 features a phone could measure"],[pc(m.allFeatures.spec),"of healthy recordings cleared (lab features)"]]
    .map(([b,t])=>`<div class="stat"><b>${b}</b><small>${t}</small></div>`).join("");
}
function renderParkHistory(){
  const rows=parkHist.slice(-10).reverse();
  $("pHistNote").textContent = parkHist.length ? `${parkHist.length} saved` : "No saved checks yet";
  $("pHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Tremor</th><th>Movement signs</th><th>Early signs</th><th>Result</th></tr>` +
    rows.map(h=>`<tr><td>${h.date}</td><td style="font-family:var(--body)">${{none:"None",rest:"At rest",action:"With use",both:"Both"}[h.tremor]||"–"}</td><td>${show(h.motor)}</td><td>${show(h.early)}</td><td style="font-family:var(--body)">${esc(h.title||"–")}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check to see whether signs change over months.</td></tr>`;
}
$("pMotorChks").innerHTML = PMOTOR.map(([k,l])=>`<label class="chk"><input type="checkbox" id="p_${k}"${["slow","writing"].includes(k)?" checked":""}> ${l}</label>`).join("");
$("pEarlyChks").innerHTML = PEARLY.map(([k,l])=>`<label class="chk"><input type="checkbox" id="p_${k}"${k==="smell"?" checked":""}> ${l}</label>`).join("");
$("pMimicChks").innerHTML = PMIMIC.map(([k,l])=>`<label class="chk"><input type="checkbox" id="p_${k}"> ${l}</label>`).join("");
$("pform").addEventListener("input",renderPark);
$("pform").addEventListener("change",renderPark);
$("pform").addEventListener("submit",e=>{
  e.preventDefault(); const {p,a}=renderPark();
  const rec={date:fmtDate(new Date()), tremor:p.tremor, motor:a.motor.length, early:a.early.length, title:a.title};
  parkHist.push(rec);
  $("p_saveMsg").textContent = saveList(PARK_KEY, parkHist) ? `Saved Parkinson's check for ${rec.date}.` : "Saved for this visit only. This browser is blocking storage.";
  renderParkHistory();
});
