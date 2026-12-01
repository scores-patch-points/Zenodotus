// blind/score.mjs — test 10 (and test 9 method B). node blind/score.mjs  -> results/blind.json
import fs from "node:fs";
import { wilson } from "../lib/stats.mjs";
const key = JSON.parse(fs.readFileSync("blind/key.json", "utf8")); const norm = (c) => (c || "NONE").replace(".", "·").replace(/\s/g, "");
const placers = {}; for (const [n, f] of [["opus", "blind/answers-opus.json"], ["haiku", "blind/answers-haiku.json"]]) if (fs.existsSync(f)) { const d = JSON.parse(fs.readFileSync(f, "utf8")); placers[n] = { toolCalls: d.toolCalls, ans: Object.fromEntries(d.answers.map((a) => [a.id, { cell: norm(a.cell), fit: a.fit }])) }; }
const ids = Object.keys(key); const rowsOf = (pred) => ids.filter((id) => pred(key[id]));
const sets = { repoToday: rowsOf((r) => r.src === "sheet" && r.basis === "Repo today"), proposedWithCell: rowsOf((r) => r.src === "sheet" && r.basis === "Proposed" && r.cell), proposedNoCell: rowsOf((r) => r.src === "sheet" && r.basis === "Proposed" && !r.cell), holes: rowsOf((r) => r.src.startsWith("X")) };
const out = { sets: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.length])), placers: {}, pair: {}, holes: [] };
const grain = (c) => c.split("·")[1], op = (c) => c.split("·")[0];
for (const [n, p] of Object.entries(placers)) {
  const agree = (list, f) => { const k = list.filter(f).length; return { n: list.length, agree: k, rate: k / list.length, wilson: wilson(k, list.length) }; };
  const cell = (id) => key[id].cell; const mine = (id) => p.ans[id].cell;
  const modal = (() => { const cnt = {}; for (const id of sets.repoToday.concat(sets.proposedWithCell)) cnt[mine(id)] = (cnt[mine(id)] || 0) + 1; return Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; })();
  out.placers[n] = { toolCalls: p.toolCalls, exactRepoToday: agree(sets.repoToday.filter((id) => cell(id)), (id) => mine(id) === cell(id)), exactProposed: agree(sets.proposedWithCell, (id) => mine(id) === cell(id)),
    operatorOnlyRepo: agree(sets.repoToday.filter((id) => cell(id)), (id) => mine(id) !== "NONE" && op(mine(id)) === op(cell(id))), operatorOnlyProposed: agree(sets.proposedWithCell, (id) => mine(id) !== "NONE" && op(mine(id)) === op(cell(id))),
    grainOnlyRepo: agree(sets.repoToday.filter((id) => cell(id)), (id) => mine(id) !== "NONE" && grain(mine(id)) === grain(cell(id))), grainOnlyProposed: agree(sets.proposedWithCell, (id) => mine(id) !== "NONE" && grain(mine(id)) === grain(cell(id))),
    noCellRowsAnsweredNone: agree(sets.proposedNoCell, (id) => mine(id) === "NONE"), modalCellAndCount: modal, nNoneAll: ids.filter((id) => mine(id) === "NONE").length,
    byFit: Object.fromEntries(["Strong", "Medium", "Loose", "None"].map((f) => [f, agree(sets.proposedWithCell.filter((id) => p.ans[id].fit === f), (id) => mine(id) === cell(id))])) };
}
const names = Object.keys(placers);
if (names.length === 2) { const [a, b] = names; const both = (list) => { const k = list.filter((id) => placers[a].ans[id].cell === placers[b].ans[id].cell).length; return { n: list.length, agree: k, rate: k / list.length, wilson: wilson(k, list.length) }; }; out.pair = { repoToday: both(sets.repoToday), proposedWithCell: both(sets.proposedWithCell), holes: both(sets.holes), all: both(ids) };
  const mineOf = { X01: "NONE", X02: "NONE", X03: "SIG·Ground", X04: "NONE", X05: "NONE", X06: "EVA·Ground", X07: "NONE", X08: "NONE", X09: "SYN·Figure", X10: "REC·Figure" };
  for (const id of sets.holes) { const x = key[id].src; const A = placers[a].ans[id], B = placers[b].ans[id]; const noneBoth = (A.cell === "NONE" || A.fit === "None") && (B.cell === "NONE" || B.fit === "None"); const placedBoth = A.cell !== "NONE" && B.cell !== "NONE"; const disagree = placedBoth && A.cell !== B.cell && A.cell !== mineOf[x] && B.cell !== mineOf[x]; out.holes.push({ x, concept: key[id].concept.slice(0, 50), mine: mineOf[x], [a]: `${A.cell}/${A.fit}`, [b]: `${B.cell}/${B.fit}`, hole: noneBoth || disagree, why: noneBoth ? "both NONE" : disagree ? "all three differ" : "" }); }
  out.karaka = Object.fromEntries(["kāla", "hetu", "prayojana"].map((w) => { const id = ids.find((i) => key[i].concept.includes(w)); return [w, { [a]: `${placers[a].ans[id].cell}/${placers[a].ans[id].fit}`, [b]: `${placers[b].ans[id].cell}/${placers[b].ans[id].fit}` }]; }));
  out.disagreements = sets.proposedWithCell.concat(sets.repoToday).filter((id) => key[id].cell && placers[a].ans[id].cell !== key[id].cell && placers[b].ans[id].cell !== key[id].cell).map((id) => ({ concept: key[id].concept, basis: key[id].basis, sheet: key[id].cell, [a]: placers[a].ans[id].cell, [b]: placers[b].ans[id].cell }));
}
fs.writeFileSync("results/blind.json", JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.placers, null, 0).slice(0, 1200)); console.log(JSON.stringify(out.pair)); console.log(JSON.stringify(out.holes));
