/* ================= Router: home picker / heart / diabetes ================= */
const VIEWS = ["home","heart","diabetes"];
let diabStarted = false;
function route(){
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
  VIEWS.forEach(n=>$("view-"+n).hidden = n!==v);
  $("tabs").hidden = v==="home";
  document.querySelectorAll("#tabs a").forEach(a=>{ if(a.dataset.view===v) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  if(v==="heart") startHeart();
  if(v==="diabetes" && !diabStarted){ diabStarted=true; renderDiabCard(); renderDiab(); }
  window.scrollTo(0,0);
}
window.addEventListener("hashchange", route);
route();
