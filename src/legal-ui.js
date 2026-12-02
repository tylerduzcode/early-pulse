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
