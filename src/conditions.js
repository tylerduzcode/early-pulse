/* ================= Symptom knowledge base for the heart check's matcher ================= */
const SYMPTOMS = [
  ["chest","Chest pain or pressure"],["arm","Pain in arm, jaw, neck or back"],["breath","Short of breath"],["sweat","Cold sweat / nausea"],
  ["exertion","Symptoms get worse with activity"],["palp","Racing or fluttering heartbeat"],["faint","Dizzy or faint"],["tired","Unusual fatigue"],
  ["swell","Swollen ankles or legs"],["cough","Cough"],["heartburn","Burning after meals / lying down"],["panic","Sudden fear or panic"],
  ["face","Face droop / slurred speech"],["numb","Weakness or numbness on one side"],["headache","Sudden severe headache"],
];
// Vital-sign findings are derived automatically from the readings above
const SIGNS = { hiBP:"BP ≥ 180/120", loO2:"SpO₂ below 92%", tachy:"Resting HR ≥ 110", fever:"Temperature ≥ 100.4°F" };

const CONDITIONS = {
  mi:{ name:"Heart attack", urgency:"bad", urgencyText:"Emergency", prior:.02,
    p:{chest:.7,arm:.45,breath:.55,sweat:.55,faint:.2,tired:.5,exertion:.3,tachy:.2,panic:.2,heartburn:.15,palp:.15},
    summary:"A heart attack (myocardial infarction) happens when a coronary artery is blocked, usually by a ruptured plaque and clot, and part of the heart muscle stops getting oxygen. Every minute of delay loses heart muscle.",
    warn:["Chest pressure, squeezing or fullness lasting more than a few minutes","Pain spreading to arm, jaw, neck or back","Shortness of breath, cold sweat, nausea or lightheadedness","Women, older adults and people with diabetes often have only fatigue, nausea or breathlessness"],
    risk:["High blood pressure, high LDL cholesterol, diabetes","Smoking","Family history of early heart disease; inherited conditions such as familial hypercholesterolemia and high Lp(a)","Age, inactivity, obesity"],
    tests:["12-lead ECG within 10 minutes of arrival","Blood troponin levels","Coronary angiography (cardiac catheterization)"],
    rural:"Call 911 instead of driving. EMS can send an ECG ahead to the hospital so the team is ready, and give clot-dissolving drugs when a cath lab is too far away. Chew aspirin only if the dispatcher tells you to.",
    q:"myocardial infarction", plus:"heart attack"},
  cad:{ name:"Coronary artery disease / angina", urgency:"warn", urgencyText:"See a doctor soon", prior:.06,
    p:{chest:.8,exertion:.8,arm:.3,breath:.4,tired:.3,sweat:.1},
    summary:"Coronary artery disease is a buildup of plaque in the arteries that feed the heart. Stable angina is chest discomfort that comes on with exertion and eases with rest. It is the condition the UCI model on this page was trained to detect.",
    warn:["Angina that is new, more frequent, or happens at rest (unstable angina) needs emergency care","Chest pain lasting longer than 5 minutes or not relieved by rest"],
    risk:["Same as heart attack: blood pressure, LDL, diabetes, smoking, family history","In the UCI data: exercise-induced angina, flat or downsloping ST segment, low max heart rate and abnormal thallium scans"],
    tests:["Exercise stress test (ECG, echo or nuclear)","Coronary CT angiography and calcium score","Cardiac catheterization"],
    rural:"Ask your primary care clinic about a stress test or telecardiology referral. Many rural clinics can do an ECG and send it to a cardiologist remotely.",
    q:"coronary artery disease", plus:"angina", data:true},
  stroke:{ name:"Stroke", urgency:"bad", urgencyText:"Emergency", prior:.01,
    p:{face:.7,numb:.8,headache:.3,faint:.3,hiBP:.3},
    summary:"A stroke happens when blood flow to part of the brain is blocked (ischemic) or a vessel bleeds (hemorrhagic). Treatments that dissolve or remove clots work best in the first few hours.",
    warn:["BE FAST: Balance loss, Eyes (vision loss), Face drooping, Arm weakness, Speech trouble, Time to call 911","Sudden severe headache unlike any before"],
    risk:["High blood pressure (the biggest one)","Atrial fibrillation","Smoking, diabetes, high cholesterol"],
    tests:["CT or MRI of the brain","CT angiography of head and neck vessels","Blood sugar check to rule out low sugar mimicking stroke"],
    rural:"Note the exact time symptoms started. Many rural hospitals use telestroke, where a neurologist examines the patient by video and decides on clot-busting treatment.",
    q:"stroke", plus:"telestroke rural"},
  afib:{ name:"Atrial fibrillation", urgency:"warn", urgencyText:"See a doctor soon", prior:.04,
    p:{palp:.8,tachy:.6,tired:.5,breath:.4,faint:.25,chest:.2},
    summary:"Atrial fibrillation is an irregular, often fast heart rhythm. Blood can pool and clot in the heart, raising stroke risk about five-fold. Smartwatches with ECG or irregular-rhythm alerts can detect it.",
    warn:["Fast irregular heartbeat with chest pain, fainting or breathlessness needs emergency care","Any stroke sign"],
    risk:["Age, high blood pressure, heart failure","Sleep apnea, obesity, heavy alcohol use","Thyroid disease"],
    tests:["ECG or wearable ECG strip","Holter or patch monitor for 1–14 days","Echocardiogram"],
    rural:"Save smartwatch ECG strips and irregular-rhythm alerts to share with your clinician. A patch monitor can be mailed and worn at home.",
    q:"atrial fibrillation", plus:"smartwatch detection"},
  hf:{ name:"Heart failure", urgency:"warn", urgencyText:"See a doctor today", prior:.03,
    p:{breath:.8,swell:.7,tired:.7,exertion:.6,cough:.3,loO2:.3,tachy:.3},
    summary:"Heart failure means the heart can't pump or fill well enough to meet the body's needs, so fluid backs up into the lungs and legs.",
    warn:["Breathless lying flat or waking up gasping","Weight gain of 2–3 lb in a day or 5 lb in a week","Breathlessness at rest or pink frothy cough needs emergency care"],
    risk:["Previous heart attack or coronary artery disease","Long-standing high blood pressure","Diabetes, valve disease, obesity"],
    tests:["BNP / NT-proBNP blood test","Echocardiogram (ejection fraction)","Chest X-ray"],
    rural:"Daily weights and home BP readings let a care team adjust medicines remotely. Many health systems run remote heart-failure monitoring programs.",
    q:"heart failure", plus:"remote monitoring"},
  htn:{ name:"Hypertensive crisis", urgency:"bad", urgencyText:"Urgent", prior:.01,
    p:{hiBP:.97,headache:.5,chest:.25,breath:.2,faint:.15,numb:.1,face:.05},
    summary:"Blood pressure of 180/120 or higher. With symptoms such as chest pain, breathlessness, vision change or confusion it is an emergency that can damage the heart, brain and kidneys.",
    warn:["BP ≥ 180/120 with chest pain, breathlessness, back pain, numbness, vision or speech change","Recheck after 5 minutes of rest; if still high without symptoms, call your clinician the same day"],
    risk:["Untreated or under-treated high blood pressure","Missed medication doses","Kidney disease, stimulants"],
    tests:["Repeat BP readings in both arms","Blood and urine tests for kidney injury","ECG"],
    rural:"Keep a validated home cuff and log readings. Rural hypertension programs often use pharmacists and community health workers to adjust treatment.",
    q:"hypertensive crisis", plus:"hypertensive emergency"},
  pe:{ name:"Pulmonary embolism", urgency:"bad", urgencyText:"Emergency", prior:.01,
    p:{breath:.85,chest:.6,tachy:.6,loO2:.5,faint:.2,swell:.3,cough:.3,sweat:.2},
    summary:"A blood clot, usually from a leg vein, that travels to the lungs. It causes sudden breathlessness and sharp chest pain that worsens with breathing.",
    warn:["Sudden shortness of breath","Sharp chest pain on breathing in","Coughing blood, fainting","One swollen, painful leg"],
    risk:["Recent surgery, long travel or bed rest","Cancer, pregnancy, estrogen medicines","Previous clots"],
    tests:["D-dimer blood test","CT pulmonary angiogram","Leg ultrasound"],
    rural:"Sudden breathlessness with low oxygen is a 911 call. Long car rides to appointments count as long travel: stop to walk every couple of hours.",
    q:"pulmonary embolism", plus:"diagnosis"},
  pneu:{ name:"Pneumonia / respiratory infection", urgency:"warn", urgencyText:"See a doctor today", prior:.06,
    p:{cough:.85,fever:.7,breath:.6,tired:.7,loO2:.3,tachy:.3,chest:.3,sweat:.2},
    summary:"Infection of the lungs by bacteria or viruses (including COVID-19 and flu). Older adults may have confusion or low oxygen with little fever.",
    warn:["SpO₂ below 92%","Breathing fast or hard","Confusion or bluish lips"],
    risk:["Age 65+","Smoking, COPD, diabetes, heart failure","Not up to date on flu, COVID-19 or pneumococcal vaccines"],
    tests:["Chest X-ray","Pulse oximetry","Viral swab (COVID-19, flu, RSV)"],
    rural:"A home pulse oximeter catches silent drops in oxygen. Telehealth visits can start treatment early and decide who needs to travel in.",
    q:"pneumonia", plus:"pulse oximetry"},
  panic:{ name:"Panic attack", urgency:"ok", urgencyText:"Routine", prior:.06,
    p:{panic:.9,palp:.7,breath:.6,chest:.45,sweat:.5,faint:.4,tachy:.4,numb:.2},
    summary:"A sudden surge of intense fear with strong physical symptoms that peaks within minutes. It can feel like a heart attack, so first-time episodes should still be checked.",
    warn:["A first episode, or chest pain in someone with heart risk factors, should be evaluated to rule out a heart cause"],
    risk:["Stress, family history of anxiety","Caffeine and stimulants","Other anxiety or mood disorders"],
    tests:["Diagnosis after ruling out heart, thyroid and lung causes","ECG and basic blood tests"],
    rural:"Cognitive behavioral therapy works well over video. Many states fund rural telehealth mental health services.",
    q:"panic disorder", plus:"treatment"},
  gerd:{ name:"Acid reflux (GERD)", urgency:"ok", urgencyText:"Routine", prior:.10,
    p:{heartburn:.9,chest:.5,cough:.2},
    summary:"Stomach acid flowing back into the esophagus causes burning chest pain, often after meals or when lying down. It is one of the most common causes of non-cardiac chest pain.",
    warn:["Chest pain with exertion, sweating or breathlessness is not reflux until a heart cause is ruled out","Trouble swallowing, vomiting blood, black stools"],
    risk:["Obesity, large or late meals","Smoking, alcohol","Hiatal hernia, pregnancy"],
    tests:["Trial of acid-reducing medicine","Upper endoscopy if alarm symptoms"],
    rural:"Usually manageable through primary care or telehealth.",
    q:"gastroesophageal reflux", plus:"non-cardiac chest pain"},
  hypo:{ name:"Low blood sugar", urgency:"warn", urgencyText:"Act now", prior:.03,
    p:{sweat:.7,faint:.6,panic:.4,palp:.4,tired:.5,tachy:.3,numb:.1},
    summary:"Blood glucose below 70 mg/dL, most often in people taking insulin or sulfonylureas. It causes shakiness, sweating, confusion and can lead to seizures.",
    warn:["Confusion, seizure or unable to swallow: call 911","Check sugar if you have a meter; if low, take 15 g of fast sugar and recheck in 15 minutes"],
    risk:["Insulin or sulfonylurea use","Skipped meals, extra exercise, alcohol","Kidney disease"],
    tests:["Fingerstick or continuous glucose monitor reading"],
    rural:"Continuous glucose monitors can alert family members remotely. Keep glucose tablets in the car for long drives.",
    q:"hypoglycemia", plus:"diabetes"},
  well:{ name:"No serious condition", urgency:"ok", urgencyText:"Keep monitoring", prior:.60,
    p:{tired:.15,heartburn:.05,sweat:.01,breath:.01},
    summary:"Nothing you entered points strongly to a specific condition. Keep logging check-ins so changes from your normal stand out.",
    warn:["Any new chest pain, stroke sign, or breathlessness at rest"],
    risk:["Keep blood pressure, cholesterol and blood sugar checked yearly"],
    tests:["Routine yearly check-up"],
    rural:"Use telehealth visits for questions and save in-person trips for tests.",
    q:"cardiovascular disease prevention", plus:"rural"},
};

function matchConditions(r, modelP){
  const sym={}; SYMPTOMS.forEach(([k])=>sym[k]=r["s_"+k]);
  sym.hiBP = r.sbp>=180||r.dbp>=120; sym.loO2 = r.spo2<92; sym.tachy = r.hr>=110; sym.fever = r.temp>=100.4;
  // Clinic results showing angina (chest-pain type, or chest pain on the exercise test) are strong evidence of
  // coronary artery disease. Counted only when entered, so leaving clinic results blank changes nothing.
  const clinAngina = r.exang==="TRUE" || r.cp==="typical angina" || r.cp==="atypical angina";
  const any = Object.values(sym).some(Boolean) || clinAngina;
  const scores = Object.entries(CONDITIONS).map(([id,c])=>{
    let prior=c.prior;
    // The trained heart model is evidence about coronary artery disease, so scale by its odds vs. the data's base rate (45% → odds 0.82)
    if(id==="cad" && modelP!=null) prior*=Math.min(20,Math.max(.2,(modelP/(1-modelP))/(.45/.55)));
    if(id==="mi" && modelP!=null) prior*=Math.min(3,Math.max(.3,modelP/.45));
    if(r.diab){ if(id==="hypo") prior*=3; if(id==="mi") prior*=1.5; }
    if(r.age>=65 && ["mi","stroke","afib","hf","pneu"].includes(id)) prior*=2;
    if(r.smoke && ["mi","stroke","pe","pneu"].includes(id)) prior*=1.5;
    let ll=Math.log(prior);
    Object.keys(sym).forEach(s=>{ const p=c.p[s]??.03; ll+=Math.log(sym[s]?p:1-p); });
    if(clinAngina) ll+=Math.log(({cad:.8, mi:.3, gerd:.1, well:.02})[id] ?? .05);
    return {id, ll};
  });
  const m=Math.max(...scores.map(s=>s.ll)), t=scores.reduce((a,s)=>a+Math.exp(s.ll-m),0);
  return {any, list:scores.map(s=>({...s, p:Math.exp(s.ll-m)/t})).sort((a,b)=>b.p-a.p), sym};
}
