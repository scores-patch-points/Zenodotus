import fs from "node:fs";
import { spawnSync } from "node:child_process";
const P="/Users/mlacy/Documents/claude code/pharos/bin/pharos.mjs";
const L="/Users/mlacy/Documents/claude code/pharos/research/staal-1972/log";
const PP="/Users/mlacy/Documents/claude code/eo-frontier/Zenodotus/derived-priors/phasepost-priors";
const rec=JSON.parse(fs.readFileSync(PP+"/station-log.jsonl","utf8").trim().split("\n").pop());
const stations=[...(rec.clean_loop.stations||[]),...(rec.real_clause.translation.source.stations||[])];
const cells=[...new Set(stations.map(s=>s.phasepost))];
const run=(args)=>spawnSync("node",[P,...args],{env:{...process.env,PHAROS:L},encoding:"utf8"});
let declared=0, woven=0, errors=[];
for(const cell of cells){ const r=run(["weave","--cell","DEF·Figure","--kind","kind","--addr","kind:station:"+cell,"--body",JSON.stringify({name:"station:"+cell,cell})]); if(r.status!==0) errors.push(cell+": "+(r.stdout||r.stderr).slice(0,120)); else declared++; }
stations.forEach((s,i)=>{ const r=run(["weave","--cell",s.phasepost,"--kind","station:"+s.phasepost,"--addr",`station:${s.form}:${s.id}:${i}`,"--body",JSON.stringify({phasepost:s.phasepost,level:s.level,object:s.object,sign:s.sign,source:s.source,id:s.id})]); if(r.status!==0) errors.push(s.phasepost+": "+(r.stdout||r.stderr).slice(0,120)); else woven++; });
const fold=run(["fold"]); let entries=0; try{ const j=JSON.parse(fold.stdout); entries=(j.entries||[]).filter(e=>String(e.kind).startsWith("station:")).length; }catch{}
console.log(JSON.stringify({cells:cells.length,declared,woven,errors:errors.slice(0,5),folded_station_entries:entries},null,2));
