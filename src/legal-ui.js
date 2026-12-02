/* ================= PRIVACY: delete all my data ================= */
// Removes everything Early Pulse saved on this device (every key starting with "earlypulse."), after a second tap to confirm.
function legalDeleteAll(){
  const b=$("delAll");
  if(b.dataset.armed!=="1"){
    b.dataset.armed="1"; b.textContent="Tap again to delete everything";
    $("delMsg").textContent="This removes every saved check, your drive time and your settings from this device. It can't be undone.";
    setTimeout(()=>{ if(b.dataset.armed==="1"){ b.dataset.armed=""; b.textContent="Delete all my data"; $("delMsg").textContent=""; } }, 8000);
    return;
  }
  let n=0;
  try{ for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i); if(k && k.startsWith("earlypulse.")){ localStorage.removeItem(k); n++; } } }
  catch(e){ $("delMsg").textContent="This browser is blocking storage, so nothing was saved here to delete."; return; }
  b.dataset.armed=""; b.disabled=true;
  $("delMsg").textContent = n ? `Deleted ${n} saved items. Reloading…` : "There was nothing saved on this device.";
  // reload so nothing deleted stays in memory
  if(n) setTimeout(()=>{ location.hash="#privacy"; location.reload(); }, 1200); else b.disabled=false;
}
$("delAll").addEventListener("click", legalDeleteAll);

/* ================= BEFORE YOU START: one-time agreement before the checks ================= */
// Shown before the checks and the symptom checker until accepted. Never shown on the home page, the 911 advice,
// "When to see a doctor", the ER finder, prevention, or the Privacy and Terms pages, so nothing blocks emergency help.
// Accepting is remembered on this device with the terms version, so a change to the terms asks again.
const TERMS_VERSION = "2026-12-02";
const GATED = ["heart","diabetes","lungs","xray","parkinsons","breast","kidney","thyroid","stroke","bp","symptoms"];
let gateOkThisVisit = false;          // if storage is blocked, accepting still counts until the page is closed
function termsAccepted(){ if(gateOkThisVisit) return true; try{ return localStorage.getItem("earlypulse.terms")===TERMS_VERSION; }catch(e){ return false; } }
function gateCheck(v){
  const show = GATED.includes(v) && !termsAccepted(), g=$("termsGate");
  if(g.hidden===!show) return;
  g.hidden = !show;
  if(typeof document!=="undefined" && document.body && document.body.classList) document.body.classList.toggle("gated", show);
  if(show && $("gateYes").focus) setTimeout(()=>$("gateYes").focus(), 0);
}
$("gateYes").addEventListener("click",()=>{
  gateOkThisVisit = true; try{ localStorage.setItem("earlypulse.terms", TERMS_VERSION); }catch(e){}
  gateCheck("");
});
$("gateNo").addEventListener("click",()=>{ gateCheck(""); location.hash = "#home"; });
// keyboard: Esc means "Not now"; Tab stays inside the card
$("termsGate").addEventListener("keydown",e=>{
  if(e.key==="Escape"){ e.preventDefault(); $("gateNo").click(); return; }
  if(e.key!=="Tab") return;
  const f=[...$("termsGate").querySelectorAll("a[href],button")]; if(!f.length) return;
  const first=f[0], last=f[f.length-1], a=document.activeElement;
  if(e.shiftKey && a===first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && a===last){ e.preventDefault(); first.focus(); }
});
