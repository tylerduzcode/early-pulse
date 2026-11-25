/* ================= BREAST HEALTH CHECK ================= */
const BREAST_KEY = "earlypulse.breast.v1";
let breastHist = loadList(BREAST_KEY);
const BSYM = [["lump","A new lump or thick area"],["armpit","A lump in the armpit"],["dimple","Skin dimpling or puckering"],["inverted","Nipple newly turned inward"],
  ["discharge","Nipple discharge without squeezing, or bloody"],["redness","Redness, warmth or swelling; skin like orange peel"],["shape","Change in size or shape of one breast"],["pain","Pain in one spot that won't go away"]];
const BRISK = [["family","Mother, sister or daughter with breast or ovarian cancer"],["gene","Known BRCA1, BRCA2 or other high-risk gene"],["radiation","Chest radiation before age 30"],
  ["prior","Had breast cancer, or a biopsy showing atypical cells"],["dense","Told I have dense breasts"]];
const BLABEL = Object.fromEntries([...BSYM, ...BRISK]);

function readBreast(){
  const b={ age:num("b_age"), sex:$("b_sex").value, mammo:$("b_mammo").value };
  [...BSYM,...BRISK].forEach(([k])=>b[k]=on("b_"+k));
  return b;
}
function renderBreast(){
  const b=readBreast();
  const signs=BSYM.filter(([k])=>b[k] && k!=="pain").map(([k])=>k);
  const highRisk = b.gene || b.radiation || b.prior;
  let alert;
  if(b.redness) alert=["warn","See a clinician within a few days","Redness, warmth and swelling are usually an infection, which needs treatment. Rarely, they're a sign of inflammatory breast cancer, which grows quickly, so don't wait.",signs];
  else if(signs.length) alert=["warn","Make an appointment in the next 1–2 weeks","Most breast changes turn out not to be cancer, but each new one should be examined. The clinician may order an ultrasound or mammogram.",signs];
  else if(b.pain) alert=["ok","Pain alone is rarely cancer","Breast pain on its own is very common and usually linked to hormones. Get it checked if it stays in one spot for more than a few weeks.",[]];
  else alert=["ok","No warning signs","Keep up with screening and get to know how your breasts normally look and feel.",[]];
  $("bAlert").innerHTML=`<div class="alert ${alert[0]}"><strong>${alert[1]}</strong><span>${alert[2]}</span>${alert[3].length?`<ul>${alert[3].map(k=>`<li>${BLABEL[k]}</li>`).join("")}</ul>`:""}</div>`;
  const scr=[];
  if(b.sex==="M"){ scr.push("Routine mammograms aren't recommended for men, but men do get breast cancer. Any lump, nipple change or discharge should be checked."); if(b.gene) scr.push("With a BRCA2 gene, ask about yearly breast exams and prostate screening."); }
  else {
    if(highRisk) scr.push("Your history puts you at higher risk. Ask about starting screening earlier and adding a yearly breast MRI.");
    else if(b.family) scr.push("A close relative with breast or ovarian cancer can raise your risk. Ask your clinician whether genetic counseling or earlier screening makes sense.");
    if(b.age>=40 && b.age<75){ scr.push(b.mammo==="recent"?"You're up to date. US guidelines recommend a mammogram every 2 years from age 40 to 74.":"US guidelines recommend a mammogram every 2 years from age 40 to 74. You're due, so ask your clinic to schedule one."); }
    else if(b.age<40) scr.push(highRisk||b.family?"Under 40, screening depends on your risk. Ask your clinician.":"Routine mammograms usually start at 40.");
    else if(b.age>=75) scr.push("After 75, whether to keep screening depends on your health. Talk it over with your clinician.");
    if(b.dense) scr.push("Dense breasts make mammograms harder to read. Ask whether an ultrasound or MRI would help.");
  }
  if(b.mammo!=="recent" && b.sex==="F" && b.age>=40) scr.push("Far from a hospital? Mobile mammography vans visit many rural areas, and programs exist for people without insurance.");
  $("bScreen").innerHTML=scr.map(x=>`<li>${x}</li>`).join("");
  $("bTips").innerHTML=["About 4 in 5 breast lumps that are biopsied turn out not to be cancer.","Know your normal: notice how your breasts usually look and feel so changes stand out.","Limiting alcohol, staying active and keeping a healthy weight lower breast cancer risk."].map(x=>`<li>${x}</li>`).join("");
  renderBreastHistory();
  return {b, alert};
}
function renderBreastCard(){
  const m=BREAST_META, pc=v=>(v*100).toFixed(0)+"%";
  $("bStats").innerHTML=[[m.n,"biopsies (212 cancer, 357 benign)"],[pc(m.cvAccuracy),"accuracy in 10-fold cross-validation"],[pc(m.test.acc),`accuracy on ${m.nTest} held-out biopsies`],[`${m.test.fn} / ${m.test.fp}`,"cancers missed / false alarms on the test set"]]
    .map(([v,t])=>`<div class="stat"><b>${v}</b><small>${t}</small></div>`).join("");
  const keys=Object.keys(m.demo[0].show);
  $("bDemo").innerHTML=`<table><tr><th>Biopsy</th>${keys.map(k=>`<th>${k}</th>`).join("")}<th>Model</th><th>Real result</th></tr>`+
    m.demo.map(c=>{ const said=c.p>=.5?"Cancer":"Benign", right=(c.p>=.5)===c.truth.startsWith("Cancer");
      return `<tr><td>#${c.id}</td>${keys.map(k=>`<td>${(+c.show[k]).toFixed(k.includes("area")?0:3)}</td>`).join("")}<td>${said} ${(Math.max(c.p,1-c.p)*100).toFixed(0)}%</td><td style="font-family:var(--body)">${c.truth} ${right?"✓":"✗"}</td></tr>`; }).join("")+`</table>`;
}
function renderBreastHistory(){
  const rows=breastHist.slice(-10).reverse();
  $("bHistNote").textContent = breastHist.length ? `${breastHist.length} saved` : "No saved checks yet";
  $("bHistTable").innerHTML = rows.length ? `<tr><th>Date</th><th>Changes noticed</th><th>Result</th></tr>`+rows.map(h=>`<tr><td>${h.date}</td><td style="font-family:var(--body)">${esc(h.signs||"None")}</td><td style="font-family:var(--body)">${esc(h.title)}</td></tr>`).join("")
    : `<tr><td class="note" style="font-family:var(--body)">Save a check to keep a dated record of any changes to show your clinician.</td></tr>`;
}
$("bSymChks").innerHTML = BSYM.map(([k,l])=>`<label class="chk sym"><input type="checkbox" id="b_${k}"> ${l}</label>`).join("");
$("bRiskChks").innerHTML = BRISK.map(([k,l])=>`<label class="chk"><input type="checkbox" id="b_${k}"${k==="family"?" checked":""}> ${l}</label>`).join("");
$("bform").addEventListener("input",renderBreast);
$("bform").addEventListener("change",renderBreast);
$("bform").addEventListener("submit",e=>{
  e.preventDefault(); const {b,alert}=renderBreast();
  const rec={date:fmtDate(new Date()), signs:BSYM.filter(([k])=>b[k]).map(([,l])=>l).join("; "), title:alert[1]};
  breastHist.push(rec);
  $("b_saveMsg").textContent = saveList(BREAST_KEY, breastHist) ? `Saved breast check for ${rec.date}.` : "Saved for this visit only. This browser is blocking storage.";
  renderBreastHistory();
});
