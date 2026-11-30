import fs from "node:fs";
const PP="/Users/mlacy/Documents/claude code/eo-frontier/Zenodotus/derived-priors/phasepost-priors";
const C=JSON.parse(fs.readFileSync(PP+"/induced-codec-v1.json","utf8"));
const S=JSON.parse(fs.readFileSync(PP+"/induced-codec-test-sample.json","utf8"));
const toks=s=>s.split(/\s+/).map(w=>w.replace(/^[^\wâëöüňčŃżžçšřļḑţģķņ']+|[^\wâëöüňčŃżžçšřļḑţģķņ']+$/g,"").toLowerCase()).filter(Boolean);
const stations=[]; const read=[]; let mapped=0,total=0;
for(const w of toks(S.A)){
  if(w.length<3) { stations.push({phasepost:"NUL·Figure",level:"word",function:"particle",form:w,source:"induced",confidence:C.confidence}); continue; }
  total++;
  const m=C.stem_map[w.slice(0,4)];
  if(m){ mapped++; const st={phasepost:"SIG·Figure",level:"word",function:"stem",form:w,sign:w.slice(0,4),object:m.b,predicted:m.b,source:"induced",confidence:C.confidence}; stations.push(st); read.push(m.b); }
  else { stations.push({phasepost:"SIG·Figure",level:"word",function:"stem",form:w,sign:w.slice(0,4),object:null,source:"induced",confidence:C.confidence,gap:{code:"unmapped_stem",reason:"stem not in induced map"}}); }
}
const rec={schema:"InducedRead@1",created:"2026-11-30",codec:C.id,source_codec:C.codec_pair[0],target_codec:C.codec_pair[1],
 "source_text":S.A,"target_actual":S.B,"english":S.EN,
 "stations":stations,"predicted_target_stems":read,
 "coverage":{"mapped":mapped,"tokens":total,"rate":total?+(mapped/total).toFixed(2):0},
 "confidence":C.confidence,
 "audit":"each station is source:induced with the codec's held-out confidence; unmapped stems are typed gaps, never guessed"}
fs.writeFileSync(PP+"/induced-read-v1.json",JSON.stringify(rec,null,2));
console.log(JSON.stringify({codec:C.id,coverage:rec.coverage,confidence:C.confidence,english:S.EN.slice(0,90),source:S.A.slice(0,100),predicted:read.join(" ").slice(0,140),actual:S.B.slice(0,140),gaps:stations.filter(s=>s.gap).length},null,2));
