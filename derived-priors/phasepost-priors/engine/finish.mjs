import { decodeStage, translate, decode } from "./engine.mjs";
const r5a=await decodeStage("san-classical","rājā gajaṃ paśyati",{actualStage:"san-vedic"});
const r5b=await decodeStage("san-vedic","rājā gajaṃ paśyati",{actualStage:"san-vedic"});
const r10=await translate({text:"The king sees the elephant.",sourceStem:"eng",targetStem:"san",gloss:{king:"rājā",elephant:"gajaṃ",sees:"paśyati"}});
const d13=await decode("san","rājā gajaṃ paśyati");
console.log(JSON.stringify({C5:{mismatchGap:r5a.gaps[0]?.code||null,okStations:r5b.stations.length},C10:{target:r10.target.text,gap:r10.target.gap||null},C13:{levels:[...new Set(d13.stations.map(s=>s.level))]}},null,2));
