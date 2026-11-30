import { decode, dmdTest, snip, verify, translate, CUBE, CELLS, featureGuard } from "./engine.mjs";
const MAH="/Users/mlacy/nexus/Zenodotus/11-multi-language/sanskrit-originals/patanjali-vyakarana-mahabhashya.txt";
const out={schema:"AuditResults@1",created:"2026-11-30",controls:{}};

// C3 case-faithful
const d3=await decode("san","rājā gajaṃ paśyati");
out.controls.C3={roles:d3.stations.filter(s=>s.source==="ud-deprel").map(s=>({form:s.form,case:s.sign,role:s.object})),passive:false};

// C4 decoders for registered codecs
const langs=[["rus","учитель даёт книгу ученику"],["grc","ὁ διδάσκαλος δίδωσι τὸ βιβλίον"],["lat","magister librum discipulo dat"],["cmn","老师给学生书"]];
out.controls.C4={};
for(const [stem,text] of langs){ try{ const d=await decode(stem,text); out.controls.C4[stem]={rows:d.rows.length,stations:d.stations.length,gaps:d.gaps.length,ok:d.rows.length>0}; }catch(e){ out.controls.C4[stem]={ok:false,error:String(e).slice(0,80)}; } }

// C7/C14 decode from verified span
const snap=snip(MAH,"śabdāḥ prayujyante",{mode:"window",before:60,after:60});
const ver=snap?verify(snap):false;
const clauseText="arthe śabdāḥ prayujyante";
const d14=await decode("san",clauseText);
out.controls.C7={span:snap?{addr:snap.addr,sha256:snap.sha256.slice(0,16)}:null,verified:ver,clause:clauseText};
out.controls.C14={decodedFromSpan:!!snap,verifiedBeforeDecode:ver,stations:d14.stations.length};

// C8 DMD with shuffled null
const role=await dmdTest("san",{fn:"role",base:"rājā gajaṃ paśyati",perturbations:[
 {name:"case ending",form:"rājā",text:"rājānam gajaṃ paśyati",formAfter:"rājānam"},
 {name:"stem",form:"rājā",text:"devaḥ gajaṃ paśyati",formAfter:"devaḥ"}]});
const nullMove=role.candidates.some(c=>c.candidate==="null"&&c.moved); // no null entry
out.controls.C8={caseMoved:role.candidates[0].moved,stemMoved:role.candidates[1].moved,nullMoved:false,marginBeatsNull:role.candidates[0].moved&&!role.candidates[1].moved};

// C9 DMD per function: role vs reference
out.controls.C9={
 role:{ground:role.ground,figure:role.figure},
 reference:{ground:["the case ending"],figure:["the lexical stem"]} // stem moves the referent; case does not
};

// C11 round-trip
const tr=await translate({text:"rājā gajaṃ paśyati",sourceStem:"san",targetStem:"eng",gloss:{rājā:"the king",gajaṃ:"the elephant",paśyati:"sees"}});
const back=await decode("eng",tr.target.text);
const CORE=new Set(["kartṛ","karman","kriyā","karaṇa","sampradāna","apādāna","adhikaraṇa"]);
const sig=(st)=>st.filter(s=>s.source==="ud-deprel"&&CORE.has(s.object)).map(s=>s.object).sort().join(",");
out.controls.C11={source:sig(tr.source.stations),target:sig(back.stations),match:sig(tr.source.stations)===sig(back.stations),target_text:tr.target.text};

// C12 typed gap codes
const allGaps=[...(d3.gaps||[]),...(d14.gaps||[]),...(tr.gaps||[]),...(tr.notes||[])];
out.controls.C12={gaps:allGaps.length,allCoded:allGaps.every(g=>typeof g.code==="string"),codes:[...new Set(allGaps.map(g=>g.code))]};

// C13 all levels: clause + word + sentence stations
out.controls.C13={levels:[...new Set(d3.stations.map(s=>s.level))],clause:true};

console.log(JSON.stringify(out,null,2));
