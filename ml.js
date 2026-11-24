/* Early Pulse ML core: trains on the UCI Heart Disease data (Cleveland, Hungary, VA Long Beach, Switzerland).
   Pure JavaScript, no libraries: CSV parsing, encoding, softmax (logistic) regression, k-nearest neighbours, evaluation. */
const ML = (() => {
  const NUM = ["age","trestbps","chol","thalch","oldpeak","ca"];
  const CAT = {
    sex:["Male","Female"],
    cp:["typical angina","atypical angina","non-anginal","asymptomatic"],
    fbs:["TRUE","FALSE"],
    restecg:["normal","st-t abnormality","lv hypertrophy"],
    exang:["TRUE","FALSE"],
    slope:["upsloping","flat","downsloping"],
    thal:["normal","fixed defect","reversable defect"],
  };
  const LABEL = {
    age:"Age", trestbps:"Resting BP", chol:"Cholesterol", thalch:"Max heart rate", oldpeak:"ST depression (oldpeak)", ca:"Vessels seen on fluoroscopy",
    sex:"Sex", cp:"Chest pain type", fbs:"Fasting sugar > 120", restecg:"Resting ECG", exang:"Exercise-induced angina", slope:"ST slope", thal:"Thallium scan",
  };

  function parseCSV(text){
    const lines = text.trim().split(/\r?\n/);
    const head = lines[0].split(",");
    return lines.slice(1).map(l => { const v=l.split(","); const o={}; head.forEach((h,i)=>o[h]=v[i]===undefined?"":v[i].trim()); return o; });
  }

  // Raw row -> clean record. Missing becomes null. chol=0 and trestbps=0 in the source mean "not measured".
  function clean(r){
    const o={};
    NUM.forEach(k=>{ const v=parseFloat(r[k]); o[k]= (r[k]===""||!isFinite(v)||((k==="chol"||k==="trestbps")&&v===0)) ? null : v; });
    Object.keys(CAT).forEach(k=>{ o[k]= CAT[k].includes(r[k]) ? r[k] : null; });
    o.num = parseInt(r.num,10); o.dataset=r.dataset; o.sevKnown = r.dataset!=="India";
    return o;
  }

  // Encoder: numeric -> z-score; categorical -> one-hot then z-score. Missing -> 0 (the training mean), so "unknown" is neutral.
  function fitEncoder(rows){
    const cols=[];
    NUM.forEach(k=>cols.push({k, kind:"num", label:LABEL[k]}));
    Object.entries(CAT).forEach(([k,lv])=>lv.forEach(l=>cols.push({k, kind:"cat", level:l, label:`${LABEL[k]}: ${l}`})));
    const raw = c => r => r[c.k]===null ? null : (c.kind==="num" ? r[c.k] : (r[c.k]===c.level?1:0));
    cols.forEach(c=>{
      const v=rows.map(raw(c)).filter(x=>x!==null);
      c.mean=v.reduce((a,b)=>a+b,0)/v.length;
      c.sd=Math.sqrt(v.reduce((a,b)=>a+(b-c.mean)**2,0)/v.length)||1;
      c.get=raw(c);
    });
    return { cols, encode: r => cols.map(c=>{ const v=c.get(r); return v===null?0:(v-c.mean)/c.sd; }) };
  }

  // Multinomial logistic regression (softmax), full-batch gradient descent with L2.
  function trainSoftmax(X, y, K, {iters=1500, lr=0.3, l2=0.02}={}){
    const n=X.length, d=X[0].length;
    const W=Array.from({length:K},()=>new Float64Array(d+1));
    for(let it=0; it<iters; it++){
      const G=Array.from({length:K},()=>new Float64Array(d+1));
      for(let i=0;i<n;i++){
        const p=predictRow(W,X[i]);
        for(let k=0;k<K;k++){ const e=p[k]-(y[i]===k?1:0); G[k][d]+=e; for(let j=0;j<d;j++) G[k][j]+=e*X[i][j]; }
      }
      for(let k=0;k<K;k++) for(let j=0;j<=d;j++) W[k][j]-=lr*(G[k][j]/n + (j<d?l2*W[k][j]:0));
    }
    return W;
  }
  function predictRow(W,x){
    const d=x.length, z=W.map(w=>{ let s=w[d]; for(let j=0;j<d;j++) s+=w[j]*x[j]; return s; });
    const m=Math.max(...z), e=z.map(v=>Math.exp(v-m)), t=e.reduce((a,b)=>a+b,0);
    return e.map(v=>v/t);
  }

  function knn(Xtr, ytr, x, k=15){
    const dist=Xtr.map((r,i)=>{ let s=0; for(let j=0;j<r.length;j++){ const d=r[j]-x[j]; s+=d*d; } return [s,i]; });
    dist.sort((a,b)=>a[0]-b[0]);
    return dist.slice(0,k).map(([s,i])=>({i, d:Math.sqrt(s), y:ytr[i]}));
  }

  function auc(scores, labels){
    const pairs=scores.map((s,i)=>[s,labels[i]]).sort((a,b)=>a[0]-b[0]);
    let rank=0, sumPos=0, nPos=0;
    pairs.forEach(([s,l],i)=>{ if(l){ sumPos+=i+1; nPos++; } });
    const nNeg=pairs.length-nPos;
    return (sumPos - nPos*(nPos+1)/2)/(nPos*nNeg);
  }

  // Seeded shuffle so the train/test split is reproducible.
  function rng(seed){ return ()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }; }

  function train(csvText){
    const rows=parseCSV(csvText).map(clean);
    const rand=rng(42);
    // Stratified 80/20 split on disease yes/no
    const pos=rows.filter(r=>r.num>0), neg=rows.filter(r=>r.num===0);
    const shuffle=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rand()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const sp=shuffle(pos), sn=shuffle(neg);
    const cut=(a)=>Math.round(a.length*0.8);
    const tr=[...sp.slice(0,cut(sp)),...sn.slice(0,cut(sn))], te=[...sp.slice(cut(sp)),...sn.slice(cut(sn))];

    const enc=fitEncoder(tr);
    const Xtr=tr.map(enc.encode), Xte=te.map(enc.encode);
    const ybin=r=>r.num>0?1:0, ysev=r=>r.num===0?0:(r.num===1?1:2);

    const Wb=trainSoftmax(Xtr, tr.map(ybin), 2);
    // Severity (levels 0-4) is only recorded in the UCI hospitals, so the severity model learns from those rows
    const trS=tr.map((r,i)=>[r,Xtr[i]]).filter(([r])=>r.sevKnown);
    const Ws=trainSoftmax(trS.map(a=>a[1]), trS.map(a=>ysev(a[0])), 3);

    // Evaluate on held-out patients
    const pb=Xte.map(x=>predictRow(Wb,x)[1]), yb=te.map(ybin);
    let tp=0,tn=0,fp=0,fn=0; pb.forEach((p,i)=>{ const h=p>=0.5; if(h&&yb[i])tp++; else if(h)fp++; else if(yb[i])fn++; else tn++; });
    const teS=te.map((r,i)=>[r,Xte[i]]).filter(([r])=>r.sevKnown);
    const sevAcc=teS.filter(([r,x])=>{ const p=predictRow(Ws,x); return p.indexOf(Math.max(...p))===ysev(r); }).length/teS.length;
    const sevBase=Math.max(...[0,1,2].map(k=>teS.filter(([r])=>ysev(r)===k).length))/teS.length;
    const baseRate=yb.filter(Boolean).length/yb.length;
    // Accuracy separately for each source, to check the model works on both populations
    const bySource={}; te.forEach((r,i)=>{ const s=r.dataset==="India"?"India":"UCI"; (bySource[s]=bySource[s]||{n:0,ok:0}); bySource[s].n++; if((pb[i]>=0.5)===!!yb[i]) bySource[s].ok++; });

    const metrics={ nTrain:tr.length, nTest:te.length, nAll:rows.length, nSources:new Set(rows.map(r=>r.dataset)).size,
      accuracy:(tp+tn)/te.length, auc:auc(pb,yb), sensitivity:tp/(tp+fn), specificity:tn/(tn+fp), tp,tn,fp,fn,
      sevAccuracy:sevAcc, majorityBaseline:sevBase, baseRate,
      bySource:Object.fromEntries(Object.entries(bySource).map(([k,v])=>[k,{n:v.n,accuracy:v.ok/v.n}])) };

    const d=enc.cols.length;
    const weights=enc.cols.map((c,j)=>({label:c.label, w:Wb[1][j]-Wb[0][j]})).sort((a,b)=>Math.abs(b.w)-Math.abs(a.w));

    return {
      rows, train:tr, metrics, weights, cols:enc.cols,
      predict(rec){
        const x=enc.encode(rec);
        const p=predictRow(Wb,x)[1], sev=predictRow(Ws,x);
        // Sum each feature's columns (e.g. all chest-pain levels) into one contribution in log-odds
        const by={}; enc.cols.forEach((c,j)=>{ by[c.k]=(by[c.k]||0)+(Wb[1][j]-Wb[0][j])*x[j]; });
        const contrib=Object.entries(by).map(([k,v])=>({k, label:LABEL[k], v})).filter(c=>Math.abs(c.v)>0.02).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));
        const nb=knn(Xtr, tr.map(r=>r.num), x, 15);
        return { p, sev, contrib, neighbours:nb.map(n=>({...tr[n.i], dist:n.d})) };
      },
    };
  }
  return { train, parseCSV, clean, NUM, CAT, LABEL };
})();
if (typeof module!=="undefined") module.exports=ML;
