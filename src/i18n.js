/* ================= LANGUAGES (English / Español) =================
   The app is written in English. In Spanish, every piece of text on screen is swapped for its translation from
   i18n-es.json, including text the checks render later (a MutationObserver translates new content as it appears).
   A "unit" is an element holding only text and simple inline tags (<strong>, <a>, ...): it is translated as one
   sentence so word order stays natural. Its key replaces numbers and quoted words with {0}, {1}... and inline tags
   with <0>...</0>, so "About 41 minutes away" and "About 12 minutes away" share one translation.
   train/i18n_collect.js uses the same functions to list every string the app can show. */
var I18N = (() => {   // var: other scripts can check "typeof I18N" before this line runs
  const INLINE = new Set(["A","B","STRONG","EM","I","CODE","SUP","SUB","SMALL","BR","ABBR","U","MARK","SPAN","S","Q","KBD","TIME"]);
  const SKIP = new Set(["SCRIPT","STYLE","NOSCRIPT","TEXTAREA","INPUT","SELECT_SKIP","CANVAS","DATALIST"]);
  const ATTRS = ["placeholder","title","aria-label","alt"];
  const tag = n => String(n.tagName||"").toUpperCase();
  const attrNames = n => n.attributes ? [...n.attributes].map(a=>a.name) : Object.keys(n.attrs||{});
  const getA = (n,a) => n.getAttribute ? n.getAttribute(a) : null;
  const noTranslate = n => getA(n,"translate")==="no" || (n.classList && n.classList.contains && (n.classList.contains("leaflet-control-attribution")||n.classList.contains("town-label")||n.classList.contains("road-label")));
  const ws = s => s.replace(/\s+/g," ");
  // Numbers and quoted words become placeholders so one translation covers every value
  const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], MON_ES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const PH = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}\b|“[^”]{1,80}”|"[^"<>]{1,80}"|(?<![A-Za-z0-9_.]|[A-Za-z]-)-?\d+(?:,\d{3})*(?:\.\d+)?/g;
  function inlineTree(n){
    if(n.nodeType===3) return true;
    if(n.nodeType!==1) return true;
    if(!INLINE.has(tag(n)) || getA(n,"id") || noTranslate(n)) return false;
    if(attrNames(n).some(a=>a.startsWith("data-"))) return false;
    return [...n.childNodes].every(inlineTree);
  }
  function hasText(n){ return n.nodeType===3 ? /[A-Za-z]/.test(n.nodeValue) : [...(n.childNodes||[])].some(hasText); }
  // Canonical form of a unit: text with inline tags numbered in document order
  function canon(el){
    let k=0; const walk=n=>[...n.childNodes].map(c=>{
      if(c.nodeType===3) return c.nodeValue;
      if(c.nodeType!==1) return "";
      const i=k++; return tag(c)==="BR" ? `<${i}/>` : `<${i}>${walk(c)}</${i}>`;
    }).join("");
    return walk(el);
  }
  // key + the values pulled out of it
  function keyOf(s){
    const vals=[]; const key=ws(s).trim().split(/(<\/?\d+\/?>)/).map((part,i)=>i%2?part:part.replace(PH,m=>{ vals.push(m); return "{"+(vals.length-1)+"}"; })).join("");
    return {key, vals};
  }
  // Walk a tree, calling onUnit(el) for units, onText(textNode) for loose text, onAttr(el,name) for translatable attributes
  function walk(n, on){
    if(n.nodeType===3){ if(/[A-Za-z]/.test(n.nodeValue)) on.text(n); return; }
    if(n.nodeType!==1 || SKIP.has(tag(n)) || noTranslate(n)) return;
    for(const a of ATTRS){ const v=getA(n,a); if(v && /[A-Za-z]/.test(v)) on.attr(n,a); }
    const kids=[...n.childNodes];
    // a unit: only inline content, and either its own words ("Call <b>911</b> now") or a single child; a row of links or labels splits into pieces
    if(kids.length && hasText(n) && kids.every(inlineTree) && (kids.some(c=>c.nodeType===3&&/[A-Za-z]/.test(c.nodeValue)) || kids.filter(c=>c.nodeType===1).length===1)){ on.unit(n); kids.forEach(c=>c.nodeType===1&&attrsOnly(c,on)); return; }
    kids.forEach(c=>walk(c,on));
  }
  function attrsOnly(n,on){ for(const a of ATTRS){ const v=getA(n,a); if(v && /[A-Za-z]/.test(v)) on.attr(n,a); } [...n.childNodes].forEach(c=>c.nodeType===1&&attrsOnly(c,on)); }

  // ---------------- runtime (browser only) ----------------
  let lang="en", dict=null, loading=null, obs=null; const orig=new WeakMap(), origT=new WeakMap(), origA=new WeakMap(), missing=new Set();
  const fill=(tpl,vals)=>tpl.replace(/\{(\d+)\}/g,(m,i)=>{ let v=vals[+i]; if(v==null) return m;
    const d=v.match(/^([A-Z][a-z]{2}) (\d{1,2})$/); if(d && MON.includes(d[1])) return d[2]+" "+MON_ES[MON.indexOf(d[1])];
    // quoted words: translate the inside too ("Added "Fever"")
    const q=v.match(/^([“"])([\s\S]*)([”"])$/); if(q){ const t=look(q[2]); if(t!=null) v=q[1]+t+q[3]; } return v; });
  function look(s){ const {key,vals}=keyOf(s); if(!key) return null; const t=dict&&dict[key]; if(t==null){ if(dict) missing.add(key); return null; } return fill(t,vals); }
  function rebuild(el, tpl, inl){
    // turn "<0>text</0> more <1/>" back into nodes, reusing the original inline elements' tags and attributes
    const doc=el.ownerDocument, root=doc.createDocumentFragment(), stack=[root];
    const re=/<(\/?)(\d+)(\/?)>|([^<]+|<)/g; let m;
    while((m=re.exec(tpl))){
      if(m[4]!=null){ stack[stack.length-1].appendChild(doc.createTextNode(m[4])); continue; }
      const src=inl[+m[2]]; if(!src){ continue; }
      if(m[1]){ if(stack.length>1) stack.pop(); continue; }
      const c=src.cloneNode(false); stack[stack.length-1].appendChild(c); if(!m[3]) stack.push(c);
    }
    return root;
  }
  function inlineList(el){ const out=[]; (function w(n){ [...n.childNodes].forEach(c=>{ if(c.nodeType===1){ out.push(c); w(c); } }); })(el); return out; }
  function trUnit(el){
    const c=canon(el); const {key,vals}=keyOf(c); if(!key) return;
    const t=dict[key]; if(t==null){ missing.add(key); return; }
    const out=fill(t,vals); if(out===ws(c).trim()) return;
    const inl=inlineList(el), lead=/^\s/.test(c)?" ":"", trail=/\s$/.test(c)?" ":"";
    const kids=[...el.childNodes]; const frag=rebuild(el, lead+out+trail, inl);
    orig.set(el,{kids, mine:[...frag.childNodes]});
    el.replaceChildren(frag);
  }
  function trText(n){
    const v=n.nodeValue, t=look(v); if(t==null) return;
    const lead=v.match(/^\s*/)[0], trail=v.match(/\s*$/)[0], nv=lead+t+trail; if(nv===v) return;
    origT.set(n,v); n.nodeValue=nv;
  }
  function trAttr(el,a){ const v=el.getAttribute(a), t=look(v); if(t==null||t===v) return; const o=origA.get(el)||{}; if(!(a in o)) o[a]=v; origA.set(el,o); el.setAttribute(a,t); }
  const handlers={ unit:trUnit, text:trText, attr:trAttr };
  function translate(root){ if(lang!=="es"||!dict) return; pause(()=>walk(root,handlers)); }
  function pause(f){ if(obs) obs.disconnect(); try{ f(); } finally { if(obs){ obs.takeRecords(); observe(); } } }
  function observe(){ obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS}); }
  function restore(){
    pause(()=>{
      document.querySelectorAll("*").forEach(el=>{
        const o=orig.get(el); if(o && o.mine.length && el.firstChild===o.mine[0]) el.replaceChildren(...o.kids);
        const a=origA.get(el); if(a) Object.entries(a).forEach(([k,v])=>el.setAttribute(k,v));
      });
      const tw=document.createTreeWalker(document.body,4); let n; while((n=tw.nextNode())){ const v=origT.get(n); if(v!=null) n.nodeValue=v; }
    });
  }
  function load(){ return loading ||= fetch("i18n-es.json").then(r=>r.ok?r.json():Promise.reject(new Error("missing"))).then(d=>{ dict=d; return d; }).catch(e=>{ loading=null; throw e; }); }
  function paintSwitch(){ document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed", String(b.dataset.lang===lang))); document.documentElement.lang=lang; }
  async function set(l, save=true){
    if(save){ try{ localStorage.setItem("earlypulse.lang",l); }catch(e){} }
    if(l==="es"){
      try{ await load(); }catch(e){ const n=document.getElementById("langMsg"); if(n){ n.hidden=false; n.textContent="Spanish isn't available offline yet. Connect once to download it. / El español aún no está disponible sin conexión."; } return; }
      lang="es"; paintSwitch(); translate(document.body); document.title="Early Pulse · Señales tempranas de salud";
    } else { lang="en"; paintSwitch(); restore(); document.title="Early Pulse"; if(typeof route==="function") route(); }
    document.dispatchEvent(new CustomEvent("langchange",{detail:lang}));
  }
  function init(){
    if(typeof MutationObserver==="undefined" || typeof document==="undefined" || !document.body || !document.body.replaceChildren) return;
    obs=new MutationObserver(recs=>{ if(lang!=="es") return; const seen=new Set();
      for(const r of recs){ const t=r.type==="characterData"?r.target.parentNode:r.target; if(t && !seen.has(t)){ seen.add(t); translate(t.nodeType===1?(t.parentNode&&t.parentNode.nodeType===1&&inlineTree(t)?t.parentNode:t):t); } } });
    observe();
    document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>set(b.dataset.lang)));
    let l=null; try{ l=localStorage.getItem("earlypulse.lang"); }catch(e){}
    if(!l) l=/^es\b/i.test(navigator.language||"")?"es":"en";
    paintSwitch(); if(l==="es") set("es",false);
  }
  const t = s => (lang==="es" && dict) ? look(s) : null;
  return { walk, canon, keyOf, inlineTree, init, set, t, get lang(){ return lang; }, missing, ATTRS };
})();
if(typeof module!=="undefined") module.exports=I18N;
I18N.init();
