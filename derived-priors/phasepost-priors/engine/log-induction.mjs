import fs from "node:fs";
import { spawnSync } from "node:child_process";
const P="/Users/mlacy/Documents/claude code/pharos/bin/pharos.mjs";
const L="/Users/mlacy/Documents/claude code/pharos/research/staal-1972/log";
const PP="/Users/mlacy/Documents/claude code/eo-frontier/Zenodotus/derived-priors/phasepost-priors";
const C=JSON.parse(fs.readFileSync(PP+"/induced-codec-v1.json","utf8"));
const R=JSON.parse(fs.readFileSync(PP+"/induced-read-v1.json","utf8"));
const run=(a)=>spawnSync("node",[P,...a],{env:{...process.env,PHAROS:L},encoding:"utf8"});
const kind=(name,cell)=>{ const r=run(["weave","--cell","DEF·Figure","--kind","kind","--addr","kind:"+name,"--body",JSON.stringify({name,cell})]); return r.status===0 || /KIND_REDECLARED/.test(r.stdout); };
kind("induction:SYN·Pattern","SYN·Pattern"); kind("induced-read:CON·Figure","CON·Figure"); kind("meta:REC·Pattern","REC·Pattern");
const put=(cell,k,addr,body)=>{ const r=run(["weave","--cell",cell,"--kind",k,"--addr",addr,"--body",JSON.stringify(body)]); return r.status===0; };
const steps=[
 ["split",{step:"split",material:C.source_material,train:C.train_rows,test:C.test_rows}],
 ["align",{step:"align",stem_pairs:Object.keys(C.stem_map).length,rewrite_rules:C.rewrite_rules.length}],
 ["heldout",{step:"heldout",accuracy:C.heldout.accuracy,null_accuracy:C.heldout.null_accuracy,lift:C.heldout.lift}],
 ["codec",{step:"codec",id:C.id,confidence:C.confidence,status:C.status}]
];
let ok=0;
for(const [s,b] of steps) if(put("SYN·Pattern","induction:SYN·Pattern","induction:"+C.id+":"+s,b)) ok++;
if(put("CON·Figure","induced-read:CON·Figure","read:"+C.id,{step:"read",codec:C.id,coverage:R.coverage,gaps:R.stations.filter(x=>x.gap).length,confidence:R.confidence})) ok++;
if(put("REC·Pattern","meta:REC·Pattern","meta:"+C.id,{step:"meta",inducer:"stem-lcp",giver:C.giver,score:C.heldout.accuracy,lift:C.heldout.lift,selected:true})) ok++;
const fold=run(["fold"]); let counts={};
try{ const j=JSON.parse(fold.stdout); for(const e of j.entries||[]){ const k=String(e.kind); if(k.startsWith("induction:")||k.startsWith("induced-read:")||k.startsWith("meta:")) counts[k]=(counts[k]||0)+1; } }catch{}
console.log(JSON.stringify({written:ok,expected:6,log:L,folded:counts},null,2));
