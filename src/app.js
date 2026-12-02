/* ================= Router: home picker and the separate checks ================= */
const VIEWS = ["home","heart","diabetes","lungs","xray","parkinsons","breast","kidney","thyroid","stroke","bp","symptoms","prevent","distance","about","privacy","terms"];
let diabStarted = false, lungStarted = false, parkStarted = false, breastStarted = false, kidneyStarted = false, thyStarted = false, strokeStarted = false, bpStarted = false, sxStarted = false, pvStarted = false, dtStarted = false;
function route(){
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
  VIEWS.forEach(n=>$("view-"+n).hidden = n!==v);
  gateCheck(v);
  $("greet").hidden = v!=="home"; $("hero").className = v==="home" ? "hero home" : "hero";
  if(v==="home") renderHome();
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
// Home: greeting by time of day, "saved" badges from each check's history, folded detailed checks
function renderHome(){
  const h=new Date().getHours(); $("hello").innerHTML = "Good <b>"+(h<12?"morning":h<18?"afternoon":"evening")+"</b>";
  document.querySelectorAll(".badge[data-key]").forEach(b=>{ const n=loadList(b.dataset.key).length; b.hidden=!n; b.textContent=n+" saved"; });
  const er=$("erBadge"); let m=null; try{ m=parseInt(localStorage.getItem("earlypulse.erMinutes"),10); }catch(e){} er.hidden=!(m>0); if(m>0) er.textContent=m+" min to ER";
  // step 3 stays folded; it shows how many checks have saved results, and remembers if you opened it
  const keys=["earlypulse.history.v1","earlypulse.bp.v1","earlypulse.stroke.v1","earlypulse.lungs.v1","earlypulse.diabetes.v1","earlypulse.kidney.v1","earlypulse.thyroid.v1","earlypulse.breast.v1","earlypulse.parkinsons.v1"];
  const used=keys.filter(k=>loadList(k).length).length; $("moreSaved").hidden=!used; $("moreSaved").textContent=used+(used===1?" check":" checks")+" with saved results";
  let open=false; try{ open=localStorage.getItem("earlypulse.moreOpen")==="1"; }catch(e){} $("moreChecks").open=open; moreLabel();
}
function moreLabel(){ $("moreLabel").textContent=$("moreChecks").open?"Hide detailed checks":"Show all 10 detailed checks"; }
$("moreChecks").addEventListener("toggle",()=>{ moreLabel(); try{ localStorage.setItem("earlypulse.moreOpen",$("moreChecks").open?"1":"0"); }catch(e){} });
window.addEventListener("hashchange", route);
route();
