import { translate, dmdTest, snip, verify, cubeGuard, appendLog, CUBE, decode, featureGuard, unplacedFeatures } from "./engine.mjs";
const MAH = "/Users/mlacy/nexus/Zenodotus/11-multi-language/sanskrit-originals/patanjali-vyakarana-mahabhashya.txt";
const clause = "rājā gajaṃ paśyati";
const dec = await decode("san", clause);
const tr = await translate({ text: clause, sourceStem: "san", targetStem: "eng", gloss: { rājā: "the king", gajaṃ: "the elephant", paśyati: "sees" } });
const dmd = await dmdTest("san", { fn: "role", base: clause, perturbations: [
  { name: "the case ending", form: "rājā", text: "rājānam gajaṃ paśyati", formAfter: "rājānam" },
  { name: "the lexical stem", form: "rājā", text: "devaḥ gajaṃ paśyati", formAfter: "devaḥ" } ]});
const snap = snip(MAH, "śabdāḥ prayujyante", { mode: "window", before: 60, after: 60 });
const real = await translate({ text: "artha śabdāḥ prayujyante", sourceStem: "san", targetStem: "eng", gloss: { artha: "meaning", śabdāḥ: "words", prayujyante: "are used" } });
const record = {
  schema: "StationLog@1", created: "2026-11-30", cube: { cells: CUBE.length },
  clean_loop: { clause, stations: dec.stations, feature_stations: dec.stations.filter(s => s.source === "ud-feat").length, translation: tr, dmd },
  real_clause: { span: snap ? { addr: snap.addr, sha256: snap.sha256.slice(0,16), text: snap.text.replace(/\s+/g," ").trim() } : null, verified: snap ? verify(snap) : false, translation: real, feature_stations: real.source.stations.filter(s => s.source === "ud-feat").length },
  feature_guard: { Case: featureGuard("Case"), Gender: featureGuard("Gender"), XYZ: featureGuard("XYZ"), unplaced_registry: unplacedFeatures().length },
  cube_guard: { unknown_accepted: cubeGuard("XYZ·Figure") }
};
appendLog(record);
const feats = dec.stations.filter(s => s.source === "ud-feat").map(s => `${s.form}.${s.id}=${s.sign}->${s.phasepost}`);
console.log(JSON.stringify({ target: tr.target.text, stations: dec.stations.length, feature_stations: record.clean_loop.feature_stations, sample_features: feats.slice(0,12), dmd: { ground: dmd.ground, figure: dmd.figure }, real_verified: record.real_clause.verified, real_gaps: real.gaps.map(g=>g.code), feature_guard: record.feature_guard, cube_guard: record.cube_guard }, null, 2));
