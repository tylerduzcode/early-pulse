/* ================= PREVENTION & AGING + DISTANCE TO CARE =================
   Every fact carries the claim ID it was checked under (see claims-to-verify.md) and a source number. */
/*__PV_REFS__*/
const PV_REF = {
 1:["NHLBI: Atherosclerosis – causes","https://www.nhlbi.nih.gov/health/atherosclerosis/causes"],
 2:["WHO: Cardiovascular diseases fact sheet","https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)"],
 3:["CDC: Benefits of quitting smoking","https://www.cdc.gov/tobacco/about/benefits-of-quitting.html"],
 4:["American Heart Association: Life's Essential 8","https://www.heart.org/en/healthy-living/healthy-lifestyle/lifes-essential-8"],
 5:["HHS: Physical Activity Guidelines for Americans, 2nd edition","https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf"],
 6:["CDC: About sleep","https://www.cdc.gov/sleep/about/index.html"],
 7:["CDC: High blood pressure facts and statistics","https://www.cdc.gov/high-blood-pressure/data-research/facts-stats/index.html"],
 8:["NIA: High blood pressure and older adults","https://www.nia.nih.gov/health/high-blood-pressure/high-blood-pressure-and-older-adults"],
 9:["ACC/AHA guideline table: lifestyle changes and blood pressure","https://pmc.ncbi.nlm.nih.gov/articles/PMC8351755/table/T7"],
 10:["American Heart Association: How much sodium per day","https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-much-sodium-should-i-eat-per-day"],
 11:["AHA/ASA 2024 primary stroke prevention guideline (news release)","https://newsroom.heart.org/news/new-guideline-preventing-a-first-stroke-may-be-possible-with-screening-lifestyle-changes"],
 12:["CDC: Stroke risk factors","https://www.cdc.gov/stroke/risk-factors/index.html"],
 13:["NINDS: Stroke prevention","https://www.ninds.nih.gov/health-information/stroke/prevention"],
 14:["CDC: Atrial fibrillation","https://www.cdc.gov/heart-disease/about/atrial-fibrillation.html"],
 15:["AHA/ASA 2026 acute ischemic stroke guideline (news release)","https://www.eurekalert.org/news-releases/1113946"],
 16:["CDC: Diabetes statistics","https://www.cdc.gov/diabetes/communication-resources/diabetes-statistics.html"],
 17:["CDC: About type 2 diabetes","https://www.cdc.gov/diabetes/about/about-type-2-diabetes.html"],
 18:["NIDDK: Diabetes Prevention Program","https://www.niddk.nih.gov/about-niddk/research-areas/diabetes/diabetes-prevention-program-dpp"],
 19:["USPSTF: Screening for prediabetes and type 2 diabetes","https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/screening-for-prediabetes-and-type-2-diabetes"],
 20:["CDC: Chronic kidney disease data","https://www.cdc.gov/kidney-disease/php/data-research/index.html"],
 21:["NIDDK: High blood pressure and kidney disease","https://www.niddk.nih.gov/health-information/kidney-disease/high-blood-pressure"],
 22:["National Kidney Foundation: Pain medicines and the kidneys","https://www.kidney.org/kidney-topics/pain-medicines-analgesics"],
 23:["Noronha et al. 2022: Kidney function and aging","https://pmc.ncbi.nlm.nih.gov/articles/PMC9519889/"],
 24:["CDC: Lung cancer risk factors","https://www.cdc.gov/lung-cancer/risk-factors/index.html"],
 25:["CDC: Cigarettes and COPD","https://www.cdc.gov/tobacco/about/cigarettes-and-copd.html"],
 26:["American Lung Association: Lung capacity and aging","https://www.lung.org/lung-health-diseases/how-lungs-work/lung-capacity-and-aging"],
 27:["USPSTF: Lung cancer screening","https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/lung-cancer-screening"],
 28:["EPA: Health risk of radon","https://www.epa.gov/radon/health-risk-radon"],
 29:["CDC: Pneumococcal vaccine recommendations","https://www.cdc.gov/pneumococcal/hcp/vaccine-recommendations/index.html"],
 30:["NCI SEER: Female breast cancer statistics","https://seer.cancer.gov/statfacts/html/breast.html"],
 31:["NCI: Breast cancer prevention (PDQ)","https://www.cancer.gov/types/breast/hp/breast-prevention-pdq"],
 32:["USPSTF: Breast cancer screening","https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/breast-cancer-screening"],
 33:["NIDDK: Hypothyroidism","https://www.niddk.nih.gov/health-information/endocrine-diseases/hypothyroidism"],
 34:["NINDS: Parkinson's disease","https://www.ninds.nih.gov/health-information/disorders/parkinsons-disease"],
 35:["Fang et al. 2018: Physical activity and Parkinson's risk (meta-analysis)","https://pmc.ncbi.nlm.nih.gov/articles/PMC6324511/"],
 36:["Tanner et al. 2011: Rotenone, paraquat and Parkinson's","https://pubmed.ncbi.nlm.nih.gov/21269927/"],
 37:["Westcott 2012: Resistance training and muscle loss","https://pubmed.ncbi.nlm.nih.gov/22777332/"],
 38:["Pew Research 2018: How far Americans live from the closest hospital","https://www.pewresearch.org/short-reads/2018/12/12/how-far-americans-live-from-the-closest-hospital-differs-by-community-type/"],
 39:["CMS: Critical Access Hospitals","https://www.cms.gov/medicare/health-safety-standards/certification-compliance/critical-access-hospitals"],
 40:["2025 ACC/AHA acute coronary syndromes guideline","https://doi.org/10.1161/CIR.0000000000001309"],
 41:["American Heart Association: Heart attack warning signs","https://www.heart.org/en/health-topics/heart-attack/warning-signs-of-a-heart-attack"],
 42:["Seymour et al. 2017 (NEJM): Time to treatment in sepsis","https://pubmed.ncbi.nlm.nih.gov/28528569/"],
 43:["CDC MMWR 2017: Leading causes of death in rural vs urban areas","https://www.cdc.gov/mmwr/volumes/66/ss/ss6601a1.htm"],
 44:["CMS Hospital General Information (hospital list for the ER finder)","https://data.cms.gov/provider-data/dataset/xubh-q36u"],
 45:["US Census Bureau Gazetteer files (ZIP code locations)","https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html"],
 46:["Saver 2006 (Stroke): Time is brain, quantified","https://pubmed.ncbi.nlm.nih.gov/16339467/"],
};
const PV_FACTS = { heart:[1,2,3,4,5,6], bp:[7,8,9,10], stroke:[11,12,13,14,15], diabetes:[16,17,18,19], kidney:[20,21,22,23], lungs:[24,25,26,27,28,29], breast:[30,31,32], thyroid:[33], parkinsons:[34,35,36], aging:[37,5] };
const DT_REFS = [15,46,38,39,40,41,42,43,44,45];

const PV_HABITS = [
  ["Don't smoke or vape","Smoking drives heart disease, stroke, COPD and lung cancer. Quitting helps at any age."],
  ["Move 150 minutes a week","Brisk walking counts. Add muscle-strengthening exercise 2 days a week."],
  ["Eat the DASH way","Vegetables, fruit, whole grains, beans and low-fat dairy; less salt, sugar and processed meat."],
  ["Sleep 7 or more hours","Short sleep is linked to high blood pressure, diabetes and heart disease."],
  ["Limit alcohol","Less is better for blood pressure and breast cancer risk."],
  ["Keep a healthy weight","Even 5–7% weight loss lowers diabetes and blood pressure risk."],
  ["Know your numbers","Blood pressure, blood sugar, cholesterol and kidney tests catch problems years early."],
  ["Get vaccines and screenings","Flu, COVID-19 and pneumococcal vaccines; cancer screening at the right ages."],
];

// Each disease: stages [20s–30s, 40s–50s, 60s+], habits that raise risk, what lowers it, screening, what you can't change.
const PV = [
  { id:"heart", name:"Heart disease", check:"heart",
    stages:["Fatty plaque can start building in the arteries in childhood and the teen years, with no symptoms.","Plaque grows faster with smoking, high blood pressure, high cholesterol and diabetes. Many first heart attacks happen in these decades.","Narrowed arteries cause chest pain, heart attacks and heart failure."],
    raise:["Smoking or vaping","High blood pressure, high LDL cholesterol, diabetes","Inactivity and extra weight","Diets high in salt, saturated fat and processed food","Poor sleep"],
    lower:["Most heart disease and stroke can be prevented by addressing risk factors such as tobacco, unhealthy diet, inactivity and harmful alcohol use (WHO).","Quitting smoking: heart attack risk drops sharply within 1 to 2 years.","The American Heart Association's Life's Essential 8: eat better, be more active, quit tobacco, sleep well, manage weight, cholesterol, blood sugar and blood pressure."],
    screen:"Blood pressure at least yearly; cholesterol every 4–6 years from age 20 (more often if high).",
    cant:"Age, family history, and being male (women's risk rises after menopause).", claims:["H1","H2","H3","H4"] },
  { id:"bp", name:"High blood pressure", check:"bp",
    stages:["Usually no symptoms. Readings creep up with weight gain, salt and inactivity.","Common: nearly half of U.S. adults (about 120 million) have it, and only about 1 in 4 of them have it under control.","Arteries stiffen with age, so the top number tends to keep rising."],
    raise:["Salty, processed food","Extra weight and inactivity","Heavy drinking","Smoking","Family history and age"],
    lower:["Typical average drops in the top number for people with high blood pressure (results vary):","DASH eating plan: about 11 points","Cutting salt: about 5–6 points","Aerobic exercise: about 5–8 points","Weight loss: about 1 point per 2.2 lb (1 kg) lost","Cutting back on alcohol: about 4 points","More potassium from food: about 4–5 points","Keep sodium under 2,300 mg a day (the American Heart Association's ideal is 1,500 mg)."],
    screen:"Check at least once a year from age 18; home cuffs and pharmacy machines make it easy.",
    cant:"Age, family history, and Black Americans have higher rates and earlier onset.", claims:["B1","B2","B3","B4"] },
  { id:"stroke", name:"Stroke", check:"stroke",
    stages:["Risk is low, but the habits that cause stroke start now.","High blood pressure quietly damages blood vessels in the brain.","Stroke risk roughly doubles every decade after 55."],
    raise:["High blood pressure (the number one risk factor)","Atrial fibrillation (about 5 times the risk of the most common type of stroke)","Smoking, diabetes, high cholesterol","Inactivity and heavy drinking"],
    lower:["Up to 80% of strokes may be preventable, according to the American Stroke Association.","Controlling blood pressure matters most, because it's the number one risk factor.","If you have atrial fibrillation, ask about blood thinners.","Learn BE FAST. Clot-busting medicine is generally given within 4.5 hours of symptoms starting, and the sooner the better."],
    screen:"Blood pressure checks; after 65, ask about a pulse check for atrial fibrillation.",
    cant:"Age, family history, a previous stroke or mini-stroke.", claims:["S1","S2","S3","S4"] },
  { id:"diabetes", name:"Type 2 diabetes", check:"diabetes",
    stages:["Insulin resistance can start years before blood sugar rises, especially with extra weight around the waist.","Prediabetes is very common: about 115 million U.S. adults (more than 2 in 5) have it, and about 8 in 10 of them don't know.","Risk keeps rising with age, especially after 45. Untreated diabetes damages eyes, kidneys, nerves and the heart."],
    raise:["Extra weight, especially around the waist","Inactivity","Sugary drinks and refined carbohydrates","Short sleep","Family history"],
    lower:["In the Diabetes Prevention Program, a lifestyle program aiming for 7% weight loss and 150 minutes of activity a week cut the risk of type 2 diabetes by 58% over about 3 years, and by 71% in people 60 and older.","Every bit of activity helps your body use insulin better."],
    screen:"Blood sugar or HbA1c test for adults 35 to 70 who are overweight, or earlier with other risk factors.",
    cant:"Age, family history, history of diabetes in pregnancy, and some ethnic backgrounds.", claims:["D1","D2","D3","D4"] },
  { id:"kidney", name:"Kidney disease", check:"kidney",
    stages:["Kidneys are usually healthy; the risks are high blood pressure and diabetes starting early.","Damage builds silently. About 1 in 7 U.S. adults may have kidney disease, and about 9 in 10 of them don't know it.","Kidney function also declines slowly with normal aging, so damage adds up. About 4 in 10 adults with diabetes and 2 in 10 with high blood pressure may have kidney disease."],
    raise:["Diabetes and high blood pressure (the two leading causes)","Regular long-term use of ibuprofen or naproxen","Smoking and obesity","Family history"],
    lower:["Control blood pressure and blood sugar.","Use pain relievers like ibuprofen only as directed; ask about safer options for long-term use.","Don't smoke; stay active."],
    screen:"With diabetes or high blood pressure, a yearly blood test (eGFR) and urine test (ACR).",
    cant:"Age, family history.", claims:["K1","K2","K3","K4","K5"] },
  { id:"lungs", name:"Lung disease (COPD, lung cancer, pneumonia)", check:"lungs",
    stages:["Lungs reach their best function in your early-to-mid 20s.","Smoking, vaping and polluted air speed up the normal slow decline. COPD often appears in the 40s and later.","Lung function keeps declining slowly; pneumonia becomes more dangerous."],
    raise:["Smoking: linked to about 80% of lung cancer deaths and as many as 8 in 10 COPD deaths","Radon gas at home","Air pollution, dust and fumes at work","Secondhand smoke"],
    lower:["Never smoking, or quitting, is by far the biggest step.","Test your home for radon, the leading cause of lung cancer in people who don't smoke. Kits are cheap.","Vaccines: flu yearly, COVID-19, and pneumococcal vaccine from age 50."],
    screen:"Yearly low-dose CT scan for adults 50 to 80 who smoked 20 pack-years and still smoke or quit within 15 years.",
    cant:"Age, some genes, childhood lung problems.", claims:["L1","L2","L3","L4","L5","L6"] },
  { id:"breast", name:"Breast cancer", check:"breast",
    stages:["Uncommon in your 20s and 30s, but know how your breasts normally look and feel.","Risk rises; screening mammograms start at 40.","Most breast cancers are diagnosed at 50 or older; the typical age at diagnosis is about 64."],
    raise:["Alcohol (each daily drink raises risk by roughly 7%)","Weight gain after menopause","Inactivity","Some hormone therapies"],
    lower:["Limit alcohol.","Stay active and keep a healthy weight after menopause.","Breastfeeding, if possible, is linked to lower risk."],
    screen:"Mammogram every 2 years from 40 to 74; earlier or with MRI if you're high risk.",
    cant:"Age, being female, family history, BRCA and other genes, dense breasts.", claims:["C1","C2","C3","C4"] },
  { id:"thyroid", name:"Thyroid problems", check:"thyroid",
    stages:["Can start at any age, especially in women.","Underactive thyroid becomes more common with age, especially after 60, and is much more common in women.","Symptoms like tiredness and weight gain are easy to mistake for normal aging."],
    raise:["Family history of thyroid or autoimmune disease","Being female","Very low or very high iodine intake"],
    lower:["The most common cause, Hashimoto's disease, is autoimmune, and there's no known way to prevent it.","Iodine deficiency is rare in the U.S.; iodized salt and foods like dairy help, and pregnant women may need more. Too much iodine can also cause problems, so avoid high-dose iodine or kelp supplements unless advised.","If you have symptoms, a simple TSH blood test finds it, and treatment works well."],
    screen:"No routine screening for people without symptoms; get tested if you have symptoms or are pregnant with risk factors.",
    cant:"Genes, being female, other autoimmune conditions.", claims:["T1","T2"] },
  { id:"parkinsons", name:"Parkinson's disease", check:"parkinsons",
    stages:["Very rare; only a small share of cases start before 50.","Early signs like loss of smell, acting out dreams or constipation can appear years before movement symptoms.","Age is the biggest risk factor; the average age at onset is the early-to-mid 60s."],
    raise:["Age","Exposure to some pesticides, such as paraquat and rotenone","Head injuries"],
    lower:["There's no proven way to prevent it.","Regular exercise is linked to lower risk in studies (a link, not proof; clearest in men) and helps people who have it.","Use protective equipment when handling pesticides."],
    screen:"No screening test; tell a doctor about early signs.",
    cant:"Age, being male, family history and some genes.", claims:["P1","P2","P3"] },
  { id:"aging", name:"Muscles and strength", check:null,
    stages:["Muscle mass is at or near its peak.","Inactive adults gradually lose muscle, starting around their 30s (estimates vary; one review puts it at 3–8% per decade).","Loss speeds up in later decades, raising the risk of falls and frailty."],
    raise:["Inactivity","Not enough protein","Long periods of bed rest"],
    lower:["Strength training 2 or more days a week slows muscle loss at any age.","Balance exercises like tai chi lower fall risk in older adults."],
    screen:"Ask about a fall-risk check after 65.",
    cant:"Age.", claims:["G1","H5"] },
];

function renderPrevent(){
  $("pvHabits").innerHTML = PV_HABITS.map(([t,d])=>`<div class="habit"><strong>${t}</strong><span class="note">${d}</span></div>`).join("");
  $("pvNav").innerHTML = PV.map(d=>`<a class="chip" href="#prevent" data-jump="pv-${d.id}">${d.name.replace(/ \(.*\)/,"")}</a>`).join("");
  $("pvList").innerHTML = PV.map(d=>{
    const src = (PV_FACTS[d.id]||[]).map(i=>`<a href="${PV_REF[i][1]}" target="_blank" rel="noopener">[${i}]</a>`).join(" ");
    return `<section class="panel" id="pv-${d.id}">
      <div class="panel-head"><h2>${d.name}</h2>${d.check?`<a class="back" href="#${d.check}">Open the ${SX_CHECK_NAMES[d.check]||"check"} →</a>`:""}</div>
      <div class="timeline">${["20s–30s","40s–50s","60s and up"].map((a,i)=>`<div class="tl"><span class="age">${a}</span><span>${d.stages[i]}</span></div>`).join("")}</div>
      <div class="rgrid">
        <div><h3>Habits that raise the risk</h3><ul>${d.raise.map(x=>`<li>${x}</li>`).join("")}</ul></div>
        <div><h3>What lowers your chances</h3><ul>${d.lower.map(x=>`<li>${x}</li>`).join("")}</ul></div>
        <div><h3>Screening</h3><p>${d.screen}</p><h3 style="margin-top:10px">What you can't change</h3><p>${d.cant}</p></div>
      </div>
      ${src?`<p class="note">Sources: ${src}</p>`:""}
    </section>`; }).join("");
  $("pvSources").innerHTML = Object.entries(PV_REF).map(([i,[t,u]])=>`<li value="${i}"><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join("");
}
$("pvNav").addEventListener("click",e=>{ const a=e.target.closest("a[data-jump]"); if(!a) return; e.preventDefault(); const el=$(a.dataset.jump); if(el && el.scrollIntoView) el.scrollIntoView({behavior:"smooth", block:"start"}); });

/* ---------- Distance to care ---------- */
const DT_LEVELS = [
  { max:15, name:"Under 15 minutes", tone:"l4", lines:["You can reach emergency care quickly.","Still call 911 for chest pain or stroke signs: EMS starts treatment on the way."] },
  { max:30, name:"15–30 minutes", tone:"l3", lines:["Typical for many rural and suburban areas.","Call 911 for emergencies rather than driving.","For worrying but not emergency symptoms, call your clinic or a nurse line the same day."] },
  { max:60, name:"30–60 minutes", tone:"l2", lines:["Act earlier. Don't wait to see whether symptoms pass.","Call 911 as soon as you suspect a heart attack, stroke or severe breathing trouble.","For 'see a doctor today' symptoms, start the trip in daylight and don't go alone if you can help it."] },
  { max:Infinity, name:"Over an hour", tone:"l1", lines:["Every warning sign deserves a call. Use 911 or a nurse line at the first sign, not when it gets bad.","Ask your doctor for a written plan: when to call, where to go, and what to keep at home.","Know whether air transport serves your area, and keep your address easy to give to a dispatcher."] },
];
const DT_WHY = [
  ["Stroke","Clot-busting medicine (alteplase or tenecteplase) is generally given within 4.5 hours of symptoms starting, and every minute counts: an untreated stroke destroys an estimated 1.9 million brain cells a minute. A long drive uses up that window."],
  ["Heart attack","Guidelines aim to open a blocked artery within 90 minutes of first medical contact. When a hospital that can do this is more than 2 hours away, clot-dissolving drugs are given first."],
  ["Calling 911 instead of driving","EMS can take a heart tracing (ECG) and send it ahead, alert the hospital to get the team ready, give aspirin, and give oxygen if your level is low."],
  ["Infections and sepsis","In a large study, each hour of delay in sepsis treatment raised the odds of dying by about 4%. Distance is a reason to go sooner, not later."],
  ["Rural health gap","Rural Americans live about 10.5 miles (17 minutes) from the nearest hospital on average, versus 4.4 miles in cities, and have higher death rates from heart disease, stroke, cancer, injuries and chronic lung disease."],
  ["Small rural hospitals","Critical Access Hospitals have 25 or fewer beds, provide 24/7 emergency care, and are usually more than 35 miles from another hospital. They can stabilize you and transfer you if you need a specialist."],
];
const DT_READY = [
  "Save your nearest emergency department's name, address and phone number in your phone, and know the route.",
  "Keep a list of your medicines, allergies and conditions in your wallet or phone.",
  "Make sure your house number is visible from the road so EMS can find you.",
  "Ask your doctor what symptoms should make you call 911 versus your clinic, given how far you live.",
  "Set up a telehealth account and save your clinic's after-hours nurse line before you need it.",
  "If you have heart disease, ask whether you should keep aspirin at home and when to take it.",
];
function dtMinutes(){ const m=num("dt_min"), mi=num("dt_miles"); if(isFinite(mi) && $("dt_miles").value!=="" && (document.activeElement===$("dt_miles") || !isFinite(m))) return { m:Math.round(mi/40*60), fromMiles:true, mi }; return { m, fromMiles:false }; }
function renderDistance(){
  const d=dtMinutes(); const m=d.m;
  $("dt_conv").textContent = d.fromMiles ? `About ${m} minutes at an average 40 mph (a rough estimate).` : "";
  const L = isFinite(m) ? DT_LEVELS.find(l=>m<l.max) : null;
  try{ if(isFinite(m)) localStorage.setItem("earlypulse.erMinutes", String(m)); }catch(e){}
  $("dtTier").innerHTML = L ? `<div class="level ${L.tone}"><h3>${L.name} from an ER</h3><ul>${L.lines.map(x=>`<li>${x}</li>`).join("")}</ul></div>` : `<p class="note">Enter a drive time or distance.</p>`;
  const tips=[];
  if(L){ if(m>=30) tips.push("In the symptom checker, treat 'see a doctor today' as 'leave soon': a long drive turns a few hours into many.");
    if(m>=30) tips.push("Heart or stroke symptoms: call 911 immediately. Don't wait for symptoms to get worse or for someone to drive you.");
    tips.push("Telehealth and nurse lines can tell you whether you need to make the trip.");
    if(m>=60) tips.push("Keep a home blood pressure cuff, thermometer and pulse oximeter; the readings help a nurse or doctor decide over the phone."); }
  $("dtTips").innerHTML = tips.map(t=>`<li>${t}</li>`).join("");
}
function renderDistanceStatic(){
  $("dtWhy").innerHTML = DT_WHY.map(([h,t])=>`<div><h3>${h}</h3><p>${t}</p></div>`).join("");
  $("dtLevels").innerHTML = DT_LEVELS.map(l=>`<div class="level ${l.tone}"><h3>${l.name}</h3><ul>${l.lines.map(x=>`<li>${x}</li>`).join("")}</ul></div>`).join("");
  $("dtReady").innerHTML = DT_READY.map(t=>`<li>${t}</li>`).join("");
  $("dtSources").innerHTML = DT_REFS.map(i=>`<li value="${i}"><a href="${PV_REF[i][1]}" target="_blank" rel="noopener">${PV_REF[i][0]}</a></li>`).join("");
  try{ const saved=localStorage.getItem("earlypulse.erMinutes"); if(saved && isFinite(+saved)) $("dt_min").value=saved; }catch(e){}
}
$("dt_min").addEventListener("input",renderDistance); $("dt_miles").addEventListener("input",renderDistance);

/* ---------- Nearest emergency rooms (offline; CMS hospital list + Census ZIP points) ---------- */
let ER = null, ERZIP = null, erLoading = null;
const ROAD_FACTOR = 1.3, AVG_MPH = 40;   // rough: roads are ~30% longer than a straight line; 40 mph average including rural roads
function erLoad(){
  if(erLoading) return erLoading;
  erMapLoad();
  erLoading = fetch("data/er-locations.json").then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(d=>{
    ER=d; ERZIP=new Map(); d.zips.split(";").forEach(s=>{ const [z,a,b]=s.split(","); ERZIP.set(z,[+a,+b]); });
    $("er_status").textContent=`Ready: ${d.hospitals.filter(h=>!h[9]).length.toLocaleString()} emergency departments. Your ZIP code or location never leaves this device.`;
  }).catch(()=>{ erLoading=null; $("er_status").textContent="The hospital list didn't load. Check your connection and try again."; });
  return erLoading;
}
function miles(a,b){ const R=3958.8, r=x=>x*Math.PI/180, dl=r(b[0]-a[0]), dn=r(b[1]-a[1]);
  const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
function zipPoint(z){
  if(ERZIP.has(z)) return ERZIP.get(z);
  let best=null; for(const k of ERZIP.keys()) if(k.slice(0,3)===z.slice(0,3) && (!best || Math.abs(+k-+z)<Math.abs(+best-+z))) best=k;   // P.O.-box ZIPs
  return best ? ERZIP.get(best) : null;
}
function erShow(pt, label){
  const list=ER.hospitals.map(h=>({h, d:miles(pt,[h[7],h[8]])})).sort((a,b)=>a.d-b.d);
  const top=list.filter(x=>x.h[6]!=="V" && !x.h[9]).slice(0,3), va=list.find(x=>x.h[6]==="V" && !x.h[9]);
  const unv=list.find(x=>x.h[9] && x.d < top[0].d);          // a closer hospital whose emergency services aren't listed
  const shown=[...(unv?[unv]:[]), ...top, ...(va && va.d < top[top.length-1].d*1.5 ? [va] : [])];
  $("er_results").innerHTML = shown.map(({h,d})=>{ const road=d*ROAD_FACTOR, mins=Math.max(2,Math.round(road/AVG_MPH*60));
    const dest=encodeURIComponent(`${h[0]}, ${h[1]}, ${h[2]}, ${h[3]} ${h[4]}`);
    return `<div class="cond" style="cursor:default"><span class="nm" translate="no">${esc(h[0])}</span><span class="pct">${d<1?"<1":d.toFixed(0)} mi</span>
      <span class="note" style="grid-column:1/-1">${h[9]?'<strong style="color:var(--warn)">Emergency services not listed in federal data: call before going.</strong> ':''}<span data-t>${esc(ER.types[h[6]])}</span> · <span translate="no">${esc(h[2])}, ${esc(h[3])}</span> · <span data-t>about ${mins} min drive (estimate)</span> · <span style="font-family:var(--mono)">${esc(h[5])}</span></span>
      <span style="grid-column:1/-1"><a class="back" href="https://www.google.com/maps/dir/?api=1&destination=${dest}" target="_blank" rel="noopener">Directions →</a></span></div>`; }).join("")
    + `<p class="note">Distances are straight-line from the center of ${esc(label)} to the hospital's ZIP code, so they're approximate. Drive times assume roads about 30% longer than a straight line at 40 mph. Check directions for the real time. From the CMS hospital list (hospitals that report offering emergency services) and Census ZIP code data.</p>`;
  top.forEach((x,i)=>x.rank=i+1);
  erDrawMap(pt, label, list);
  const nearest=top[0], mins=Math.max(2,Math.round(nearest.d*ROAD_FACTOR/AVG_MPH*60));
  $("dt_min").value=mins; $("dt_miles").value=""; renderDistance();
  $("er_status").innerHTML=`<span data-t>Nearest confirmed emergency room is about ${mins} minutes away. Your caution level below is set from this.</span>${unv?` <span translate="no">${esc(unv.h[0])}</span> <span data-t>is closer, but federal data doesn't list emergency services there. Call to check, and if it does have an ER, enter its drive time above:</span> <span translate="no">${esc(unv.h[5])}</span>`:""}`;
}
async function erFind(){
  const z=$("er_zip").value.replace(/\D/g,"").slice(0,5);   // digits only, so " 55901" and "55901-1234" both work
  if(z.length!==5){ $("er_status").textContent="Enter a 5-digit US ZIP code."; return; }
  await erLoad(); if(!ER) return;
  const pt=zipPoint(z); if(!pt){ $("er_status").textContent=`ZIP code ${z} wasn't found. Check it and try again.`; return; }
  erShow(pt, "ZIP "+z);
}
function erGeo(){
  if(!navigator.geolocation){ $("er_status").textContent="Location isn't available here. Enter your ZIP code instead."; return; }
  $("er_status").textContent="Getting your location…";
  try{
    navigator.geolocation.getCurrentPosition(async p=>{ await erLoad(); if(ER) erShow([p.coords.latitude,p.coords.longitude], "your location"); },
      ()=>{ $("er_status").textContent="Location isn't available or wasn't allowed. Enter your ZIP code instead."; }, { timeout:10000, maximumAge:600000 });
  }catch(e){ $("er_status").textContent="Location isn't available here. Enter your ZIP code instead."; }
}
$("er_find").addEventListener("click",erFind);
$("er_zip").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); erFind(); } });
$("er_geo").addEventListener("click",erGeo);

/* ---------- Map of nearby emergency rooms (Leaflet). Offline by default; street tiles only if the person asks. ---------- */
let erMap=null, erLayer=null, erBase=null, erStreet=null, erStreetOn=false, erGrid=null, erLast=null, erStreetBlocked=false;
const MILE=1609.34;
const ERCOL = () => { const cs=getComputedStyle(document.documentElement), v=n=>cs.getPropertyValue(n).trim();
  return { A:v("--bad"), C:v("--warn"), R:v("--accent-2"), K:v("--ribbon"), V:v("--accent-3"), U:v("--muted"), you:v("--accent"), dot:v("--muted"), ring:erStreetOn?"#344262":v("--accent"),
    road1:"#f2a66f", road2:v("--accent-2"), road3:v("--muted"), casing:v("--surface"), border:v("--muted") }; };   // dark rings on light street tiles
// Offline base map: every Census ZIP code point drawn as a faint dot, so towns and cities show where people live
// ---- Offline road map: drawn by the app from Census data, so it works inside claude.ai and without internet ----
let MAPS=null, ROADS=new Map(), PLACES=null, mapLoading=null;
function decode(enc, q){ const out=new Float64Array(enc.length); let x=0,y=0; for(let i=0;i<enc.length;i+=2){ x+=enc[i]; y+=enc[i+1]; out[i]=x/q; out[i+1]=y/q; } return out; }
function erMapLoad(){
  if(mapLoading) return mapLoading;
  const get=f=>fetch("data/map/"+f).then(r=>r.ok?r.json():Promise.reject());
  const withBox=pts=>{ let a=180,b=90,c=-180,e=-90; for(let i=0;i<pts.length;i+=2){ if(pts[i]<a)a=pts[i]; if(pts[i]>c)c=pts[i]; if(pts[i+1]<b)b=pts[i+1]; if(pts[i+1]>e)e=pts[i+1]; } return {pts,bb:[a,b,c,e]}; };
  const poly=(rings,q)=>{ const rs=rings.map(r=>withBox(decode(r,q))); const bb=[180,90,-180,-90]; rs.forEach(r=>{ bb[0]=Math.min(bb[0],r.bb[0]); bb[1]=Math.min(bb[1],r.bb[1]); bb[2]=Math.max(bb[2],r.bb[2]); bb[3]=Math.max(bb[3],r.bb[3]); }); return {rings:rs.map(r=>r.pts),bb}; };
  mapLoading = Promise.all([get("states.json"), get("places.json"), get("water.json"), get("parks.json"), get("urban.json")])
    .then(([st,pl,wa,pk,ur])=>{ MAPS={ q:st.q, files:st.roadsFiles, borders:st.borders.map(b=>({abbr:b.abbr, rings:b.rings.map(r=>decode(r,st.q))})),
        ocean:wa.ocean.map(r=>withBox(decode(r,wa.q))), lakes:wa.lakes.map(l=>poly(l.r,wa.q)), rivers:wa.rivers.map(r=>({w:r.w, ...withBox(decode(r.p,wa.q))})),
        parks:pk.parks.map(p=>poly(p.r,pk.q)), urban:ur.urban.map(u=>poly(u,ur.q)) }; PLACES=pl.places; })
    .catch(()=>{ mapLoading=null; });
  return mapLoading;
}
// Load the road files for states within ~120 miles of a point
async function erEnsureRoads(pt){
  await erMapLoad(); if(!MAPS) return;
  const pad=1.8, need=MAPS.files.filter(f=>pt[1]>=f.bbox[0]-pad && pt[1]<=f.bbox[2]+pad && pt[0]>=f.bbox[1]-pad && pt[0]<=f.bbox[3]+pad && !ROADS.has(f.fips));
  await Promise.all(need.map(f=>fetch("data/map/roads-"+f.fips+".json").then(r=>r.ok?r.json():null).then(d=>{ if(!d) return;
    ROADS.set(f.fips, d.roads.map(([kind,name,enc])=>{ const pts=decode(enc,d.q); let a=180,b=90,c=-180,e=-90; for(let i=0;i<pts.length;i+=2){ if(pts[i]<a)a=pts[i]; if(pts[i]>c)c=pts[i]; if(pts[i+1]<b)b=pts[i+1]; if(pts[i+1]>e)e=pts[i+1]; } return {kind,name,pts,bb:[a,b,c,e]}; })); }).catch(()=>{})));
}
// Google-Maps-like palettes (light and dark)
function mapPalette(){
  const bg=getComputedStyle(document.body).backgroundColor.match(/\d+/g)||[255,255,255], dark=(+bg[0]+ +bg[1]+ +bg[2])/3<110;
  return dark ? { dark, land:"#242f3e", water:"#17263c", urban:"#2b3544", park:"#263c3f", border:"#4b6878", road3:"#38414e", road3c:"#212a37", road2:"#746855", road2c:"#1f2835", road1:"#8a7a5c", road1c:"#1f2835" }
              : { dark, land:"#f5f3ef", water:"#aadaff", urban:"#ebe8e2", park:"#cbe8c4", border:"#a3a3a3", road3:"#ffffff", road3c:"#d6d3cd", road2:"#ffe8a1", road2c:"#efc966", road1:"#f9c45f", road1c:"#dc9e3e" };
}
function erRoadLayer(){
  const Roads = L.GridLayer.extend({ createTile(coords){
    const t=document.createElement("canvas"), size=this.getTileSize(); t.width=size.x; t.height=size.y;
    const ctx=t.getContext("2d"), map=this._map, origin=coords.scaleBy(size), z=coords.z, c=mapPalette();
    const nw=map.unproject(origin,z), se=map.unproject(origin.add(size),z), W=nw.lng-0.05, E=se.lng+0.05, N=nw.lat+0.05, S=se.lat-0.05;
    const vis=bb=>bb[2]>=W && bb[0]<=E && bb[3]>=S && bb[1]<=N;
    const trace=(pts,close)=>{ for(let i=0;i<pts.length;i+=2){ const p=map.project([pts[i+1],pts[i]],z); i?ctx.lineTo(p.x-origin.x,p.y-origin.y):ctx.moveTo(p.x-origin.x,p.y-origin.y); } if(close) ctx.closePath(); };
    const fillPolys=(list,color)=>{ ctx.fillStyle=color; ctx.beginPath(); let any=false; for(const p of list) if(vis(p.bb)){ any=true; for(const r of p.rings) trace(r,true); } if(any) ctx.fill("evenodd"); };
    ctx.lineJoin="round"; ctx.lineCap="round";
    ctx.fillStyle=c.land; ctx.fillRect(0,0,size.x,size.y);
    if(MAPS){
      // ocean, city areas, parks, lakes, rivers
      ctx.fillStyle=c.water; ctx.beginPath(); let any=false; for(const r of MAPS.ocean) if(vis(r.bb)){ any=true; trace(r.pts,true); } if(any) ctx.fill("evenodd");
      if(z>=6) fillPolys(MAPS.urban,c.urban);
      fillPolys(MAPS.parks,c.park);
      fillPolys(MAPS.lakes,c.water);
      ctx.strokeStyle=c.water; for(const r of MAPS.rivers) if(vis(r.bb)){ ctx.lineWidth=Math.max(1,r.w*(z<8?0.7:z<10?1.1:1.6)); ctx.beginPath(); trace(r.pts,false); ctx.stroke(); }
      // state borders
      ctx.strokeStyle=c.border; ctx.lineWidth=z<7?1:1.3; ctx.setLineDash([7,4,2,4]); ctx.beginPath(); for(const b of MAPS.borders) for(const r of b.rings) trace(r,false); ctx.stroke(); ctx.setLineDash([]);
    }
    // roads: each class drawn twice (casing, then fill) like Google's road style
    const inView=[]; for(const list of ROADS.values()) for(const r of list) if(vis(r.bb)) inView.push(r);
    const W3=z<7?0:z<9?1.2:z<11?2:3, W2=z<7?1.4:z<9?2.2:z<11?3.2:4.4, W1=z<7?2:z<9?3:z<11?4.2:5.6;
    const draw=(kind,w,fill,casing)=>{ const rs=inView.filter(r=>r.kind===kind); if(!rs.length||!w) return;
      ctx.strokeStyle=casing; ctx.lineWidth=w+1.6; ctx.beginPath(); rs.forEach(r=>trace(r.pts,false)); ctx.stroke();
      ctx.strokeStyle=fill; ctx.lineWidth=w; ctx.beginPath(); rs.forEach(r=>trace(r.pts,false)); ctx.stroke(); };
    draw(3,W3,c.road3,c.road3c); draw(2,W2,c.road2,c.road2c); draw(1,W1,c.road1,c.road1c);
    return t; } });
  return new Roads({ attribution:"Map data: US Census Bureau, Natural Earth" });
}
// Town names and highway labels, placed so they don't overlap
let erLabels=null;
function erDrawLabels(){
  if(!erMap || !PLACES) return; if(!erLabels) erLabels=L.layerGroup().addTo(erMap); erLabels.clearLayers();
  if(erStreetOn) return;                                  // the street map has its own labels
  const b=erMap.getBounds().pad(-0.02), z=erMap.getZoom(), taken=[], fits=(x,y,w,h)=>{ for(const r of taken) if(x<r[0]+r[2] && x+w>r[0] && y<r[1]+r[3] && y+h>r[1]) return false; taken.push([x,y,w,h]); return true; };
  // keep space around the "you" marker and the ring labels
  const me=erLast?erMap.latLngToContainerPoint(erLast.pt):null; if(me) taken.push([me.x-14,me.y-14,28,28]);
  // highway labels: one per route, at the middle of its longest piece in view
  if(z>=7){ const best=new Map();
    for(const list of ROADS.values()) for(const r of list){ if(r.kind>2 || !r.name || !/^(I-|US )\d+$/.test(r.name)) continue;   // main routes only, not "Bus"/"Byp" variants if(!(r.bb[2]>=b.getWest() && r.bb[0]<=b.getEast() && r.bb[3]>=b.getSouth() && r.bb[1]<=b.getNorth())) continue;
      let len=0; for(let k=0;k<r.pts.length;k+=2) if(b.contains([r.pts[k+1],r.pts[k]])) len++; if(!len) continue; const cur=best.get(r.name); if(!cur || len>cur._len){ r._len=len; best.set(r.name,r); } }
    [...best.values()].sort((a,c)=>(/^I-/.test(c.name)-/^I-/.test(a.name))||(c._len-a._len)).slice(0,12).forEach(r=>{ const vis=[]; for(let k=0;k<r.pts.length;k+=2) if(b.contains([r.pts[k+1],r.pts[k]])) vis.push(k); if(!vis.length) return; const w=r.name.length*6.6+10, h=15; let ll=null;
      for(const frac of [.5,.35,.65,.2,.8]){ const i=vis[Math.floor((vis.length-1)*frac)], cand=[r.pts[i+1],r.pts[i]], pt=erMap.latLngToContainerPoint(cand); if(fits(pt.x-w/2,pt.y-h/2,w,h)){ ll=cand; break; } }
      if(!ll) return;
      L.marker(ll,{ interactive:false, keyboard:false, icon:L.divIcon({ className:"road-label "+(/^I-/.test(r.name)?"i":"us"), html:esc(r.name.replace(/ (Bus|Byp|Alt|Spur|Truck)$/,"")), iconSize:[w,h], iconAnchor:[w/2,h/2] }) }).addTo(erLabels); }); }
  let n=0; const max=z<8?14:z<10?24:34;
  for(const p of PLACES){ if(n>=max) break; if(!b.contains([p[2],p[3]])) continue;
    const pt=erMap.latLngToContainerPoint([p[2],p[3]]), big=n<4, w=p[0].length*(big?7.6:6.4)+6, h=big?16:14;
    if(!fits(pt.x-w/2,pt.y-h/2,w,h)) continue; n++;
    L.marker([p[2],p[3]],{ interactive:false, keyboard:false, icon:L.divIcon({ className:"town-label"+(big?" big":""), html:esc(p[0]), iconSize:[w,h], iconAnchor:[w/2,h/2] }) }).addTo(erLabels); }

}

function erDrawMap(pt, label, list){
  $("er_mapwrap").hidden=false;
  if(typeof L==="undefined"){ $("er_map").innerHTML='<p class="note" style="padding:12px">The map library didn&#39;t load. The list below still works.</p>'; return; }
  if(!erMap){
    erMap=L.map("er_map",{ zoomControl:true, attributionControl:true, preferCanvas:true });
    erBase=erRoadLayer().addTo(erMap); erLayer=L.layerGroup().addTo(erMap);
    erMap.on("moveend zoomend", erDrawLabels);
    erLast={pt,label,list};
    erToggleStreet();          // real street map by default; falls back to the offline map if tiles can't load
  }
  erLast={pt,label,list};
  setTimeout(()=>erMap.invalidateSize(),0);
  erEnsureRoads(pt).then(()=>{ if(erBase) erBase.redraw(); erDrawLabels(); });
  // Google Maps link for the same area (opens only if tapped; Google then sees this area)
  $("er_gmaps").href="https://www.google.com/maps/search/emergency+room/@"+pt[0].toFixed(3)+","+pt[1].toFixed(3)+",10z";
  $("er_gmaps").title="Opens Google Maps searching for emergency rooms around this area";
  const c=ERCOL(); erLayer.clearLayers();
  // radius rings at 10, 25 and 50 miles
  [10,25,50].forEach(mi=>{ L.circle(pt,{radius:mi*MILE, color:c.ring, weight:1.5, dashArray:"5 6", fill:mi===10, fillOpacity:.05, interactive:false}).addTo(erLayer);
    L.tooltip({permanent:true, direction:"top", className:"ring-label"}).setLatLng([pt[0]+mi/69.05, pt[1]]).setContent(mi+" mi").addTo(erLayer); });
  // hospitals within 75 miles, plus the nearest three wherever they are
  const near=list.filter(x=>x.d<=75 || x.rank);
  near.slice().reverse().forEach(x=>{ const h=x.h, col=h[9]?c.U:(c[h[6]]||c.A), mins=Math.max(2,Math.round(x.d*ROAD_FACTOR/AVG_MPH*60));
    const dest=encodeURIComponent(h[0]+", "+h[1]+", "+h[2]+", "+h[3]+" "+h[4]);
    const m=L.circleMarker([h[7],h[8]],{ radius:x.rank?9:5.5, color:"#ffffff", weight:x.rank?2.5:1.5, fillColor:col, fillOpacity:h[9]?.45:.95, dashArray:h[9]?"2 3":null })
      .bindPopup("<strong translate=\"no\">"+esc(h[0])+"</strong><br><span data-t>"+esc(ER.types[h[6]])+"</span>"+(h[9]?"<br><em>Emergency services not listed in federal data: call first.</em>":"")+"<br><span translate=\"no\">"+esc(h[2])+", "+esc(h[3])+"</span> · <span data-t>"+(x.d<1?"under 1":x.d.toFixed(0))+" mi straight line · about "+mins+" min</span><br><span translate=\"no\">"+esc(h[5])+"</span>"+'<br><a href="https://www.google.com/maps/dir/?api=1&destination='+dest+'" target="_blank" rel="noopener">Directions →</a>').addTo(erLayer);
    if(x.rank) m.bindTooltip(String(x.rank),{permanent:true, direction:"right", className:"rank-label", offset:[8,0]});
  });
  // you
  L.circleMarker(pt,{radius:8, color:"#ffffff", weight:3, fillColor:c.you, fillOpacity:1}).bindPopup(label==="your location"?"You are here (approximate)":"<span data-t>Center of ZIP code</span> <span translate=\"no\">"+esc(String(label).replace(/^ZIP\s*/i,""))+"</span>").addTo(erLayer);
  // start zoomed in on the town (about a 10-mile view) plus the nearest confirmed ER; zoom out for the wider rings
  const b=L.latLng(pt).toBounds(10*MILE), first=list.find(x=>x.rank===1);
  if(first) b.extend([first.h[7],first.h[8]]);
  erMap.fitBounds(b,{padding:[24,24], maxZoom:12});
  const cnt=mi=>list.filter(x=>x.d<=mi&&!x.h[9]).length;
  $("er_legend").innerHTML=[["A","Hospital"],["C","Critical Access"],["R","Rural Emergency"],["K","Children's"],["V","VA"],["U","Not listed: call first"]].map(([k,t])=>'<span><i style="background:'+c[k]+'"></i>'+t+"</span>").join("")+'<span><i style="background:'+c.you+'"></i>You</span>';
  $("er_mapnote").textContent="Confirmed emergency rooms within 10 miles: "+cnt(10)+" · 25 miles: "+cnt(25)+" · 50 miles: "+cnt(50)+". Numbers 1–3 mark the nearest. Tap a dot for details. Rings show straight-line distance; roads are longer."
    + (erStreetOn?" Street map © OpenStreetMap contributors; their servers see which area you view.":(erStreetBlocked?" Street map images can't load here, so this map is drawn from Census road data (highways and towns, not every local street). Use Open in Google Maps for every street.":" Offline map drawn from US Census data: highways, lakes, rivers, parks, city areas and town names; not every local street."));
}
function erToggleStreet(){
  if(!erMap || typeof L==="undefined") return;
  if(erStreetOn){ if(erStreet) erMap.removeLayer(erStreet); erStreetOn=false; $("er_street").textContent="Show street map"; if(erBase) erBase.addTo(erMap); $("er_map").classList.remove("street"); if(erLast) erDrawMap(erLast.pt,erLast.label,erLast.list); return; }
  let errors=0;
  erStreet=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{ maxZoom:18, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' });
  erStreet.on("tileerror",()=>{ if(++errors===3){ erMap.removeLayer(erStreet); erStreetOn=false; $("er_street").textContent="Show street map"; if(erBase) erBase.addTo(erMap); $("er_map").classList.remove("street"); if(erLast) erDrawMap(erLast.pt,erLast.label,erLast.list);
    erStreetBlocked=true; $("er_street").textContent="Try street map again";
    $("er_mapnote").textContent="Street map images can't load here (the claude.ai page blocks outside images, and they need internet), so this map is drawn from US Census road data: interstates and highways (yellow), state roads (white), lakes, rivers, parks, city areas, borders and town names. For every local street, use Open in Google Maps, the phone app or a normal browser."; } });
  erStreet.addTo(erMap); erStreet.bringToBack(); erStreetOn=true; erStreetBlocked=false; $("er_street").textContent="Use offline map (more private)";
  if(erBase) erMap.removeLayer(erBase); $("er_map").classList.add("street"); erDrawLabels(); if(erLast) erDrawMap(erLast.pt,erLast.label,erLast.list);
  $("er_mapnote").textContent="Street map from OpenStreetMap. To draw it, their servers see which map area you're viewing (not your ZIP code or results). Prefer full privacy? Switch to the offline map. Tap a dot for details. © OpenStreetMap contributors.";
}
$("er_street").addEventListener("click",erToggleStreet);
