/* ================= Router: home picker and the separate checks ================= */
const VIEWS = ["home","heart","diabetes","lungs","xray","parkinsons","breast","kidney","thyroid","stroke","bp","symptoms","prevent","distance","about"];
let diabStarted = false, lungStarted = false, parkStarted = false, breastStarted = false, kidneyStarted = false, thyStarted = false, strokeStarted = false, bpStarted = false, sxStarted = false, pvStarted = false, dtStarted = false;
function route(){
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
  VIEWS.forEach(n=>$("view-"+n).hidden = n!==v);
  $("greet").hidden = v!=="home"; $("hero").className = v==="home" ? "hero home" : "hero";
  if(v==="home") renderHome();
  document.querySelectorAll("#tabs a").forEach(a=>{ if(a.dataset.view===v) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  if(v==="heart") startHeart();
  if(v==="diabetes" && !diabStarted){ diabStarted=true; renderDiabCard(); renderDiab(); }
  if(v==="lungs" && !lungStarted){ lungStarted=true; renderLung(); }
  if(v==="xray") startXray();
  if(v==="breast" && !breastStarted){ breastStarted=true; renderBreastCard(); renderBreast(); }
  if(v==="kidney" && !kidneyStarted){ kidneyStarted=true; renderKidneyCard(); renderKidney(); }
  if(v==="thyroid" && !thyStarted){ thyStarted=true; renderThyCard(); renderThy(); }
  if(v==="stroke" && !strokeStarted){ strokeStarted=true; renderStrokeCard(); renderStroke(); }
  if(v==="bp" && !bpStarted){ bpStarted=true; renderBPCard(); renderBP(); }
  if(v==="symptoms" && !sxStarted){ sxStarted=true; renderSx(); }
  if(v==="prevent" && !pvStarted){ pvStarted=true; renderPrevent(); }
  if(v==="distance" && !dtStarted){ dtStarted=true; renderDistanceStatic(); renderDistance(); erLoad(); }
  if(v==="parkinsons" && !parkStarted){ parkStarted=true; renderParkStats(); renderPark(); }
  window.scrollTo(0,0);
}
// Home: greeting by time of day, "saved" badges from each check's history, dismissible notice
function renderHome(){
  const h=new Date().getHours(); $("hello").innerHTML = "Good <b>"+(h<12?"morning":h<18?"afternoon":"evening")+"</b>";
  document.querySelectorAll(".badge[data-key]").forEach(b=>{ const n=loadList(b.dataset.key).length; b.hidden=!n; b.textContent=n+" saved"; });
  const er=$("erBadge"); let m=null; try{ m=parseInt(localStorage.getItem("earlypulse.erMinutes"),10); }catch(e){} er.hidden=!(m>0); if(m>0) er.textContent=m+" min to ER";
  let gone=false; try{ gone=localStorage.getItem("earlypulse.noticeClosed")==="1"; }catch(e){}
  $("homeNotice").hidden=gone;
}
$("noticeClose").addEventListener("click",()=>{ $("homeNotice").hidden=true; try{ localStorage.setItem("earlypulse.noticeClosed","1"); }catch(e){} });
window.addEventListener("hashchange", route);
route();
