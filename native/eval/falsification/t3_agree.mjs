// t3_agree.mjs — run 3, Parts A and B: tagger against gold (3a) and the shuffle control. Descriptive; bootstraps by sentence. node t3_agree.mjs --boots 1000
import fs from "node:fs";
import readline from "node:readline";
import { featureFamilies } from "./lib/ud.mjs";
import { loadKernel, CELL_IX } from "./lib/model.mjs";
import { rng, quantile, kappa2x2 } from "./lib/stats.mjs";
import { args } from "./common.mjs";
const A = args(); const BOOTS = +(A.boots || 1000);
const { addr } = await loadKernel();
const rd = async (p) => { const o = []; for await (const l of readline.createInterface({ input: fs.createReadStream(p) })) o.push(JSON.parse(l)); return o; };
const DIR = A.dir || "data"; const gold = await rd("data/sample3a.jsonl"), tag = await rd(`${DIR}/sample3a_tag.jsonl`), shuf = await rd(`${DIR}/sample3a_shuf_tag.jsonl`);
const feats = (toks) => (toks.length ? featureFamilies(toks.map((t, i) => ({ id: i + 1, form: t[0], lemma: t[1], upos: t[2], feats: t[3], head: t[4], deprel: t[5] })), addr) : null);
const rows = gold.map((g, i) => ({ lang: g.lang, doc: g.doc, g: feats(g.goldToks), t: feats(tag[i].toks), s: feats(shuf[i].toks), goldRoot: (g.goldToks.find((x) => x[5] === "root") || [""])[0], tagRoot: ((tag[i].toks.find((x) => x[5] === "root") || [""])[0]) })).filter((r) => r.g && r.t);
const rShuf = rows.filter((r) => r.s);
const f1 = (A_, B_) => { let tp = 0, fp = 0, fn = 0; for (const x of A_) if (B_.has(x)) tp++; else fp++; for (const x of B_) if (!A_.has(x)) fn++; return [tp, fp, fn]; };
const jac = (a, b) => { const u = new Set([...a, ...b]); if (!u.size) return 1; let i = 0; for (const x of a) if (b.has(x)) i++; return i / u.size; };
const langs = [...new Set(rows.map((r) => r.lang))]; const R = rng(20261126);
const byLang = (arr, l) => (l === "ALL" ? arr : arr.filter((r) => r.lang === l));
const pairOther = (arr, i) => { const same = arr.filter((r, j) => j !== i && r.lang === arr[i].lang); return same[Math.floor(R() * same.length)]; };
const boot = (arr, stat, reps = BOOTS) => { const v = []; for (let b = 0; b < reps; b++) { const pick = arr.map(() => arr[Math.floor(R() * arr.length)]); v.push(stat(pick)); } return [quantile(v, 0.025), quantile(v, 0.975)]; };
const F1 = (arr, other) => { let tp = 0, fp = 0, fn = 0; arr.forEach((r, i) => { const o = other ? other(arr, i) : r; const [a, b, c] = f1(r.t.G, o.g.G); tp += a; fp += b; fn += c; }); return tp + fp + fn ? 2 * tp / (2 * tp + fp + fn) : NaN; };
const out = { n: rows.length, nShuf: rShuf.length, boots: BOOTS, A1: {}, A2: {}, A3: {}, B: {} };
for (const l of [...langs, "ALL"]) {
  const arr = byLang(rows, l); const base = (() => { let s = 0; const k = 10; for (let t = 0; t < k; t++) s += F1(arr, (a, i) => pairOther(a, i)); return s / k; })();
  out.A1[l] = { n: arr.length, f1: F1(arr), ci: boot(arr, (p) => F1(p)), chanceF1: base, goldItems: arr.reduce((s, r) => s + r.g.G.size, 0), tagItems: arr.reduce((s, r) => s + r.t.G.size, 0) };
  out.A3[l] = { n: arr.length, rootAgree: arr.filter((r) => r.goldRoot.toLowerCase() === r.tagRoot.toLowerCase()).length / arr.length };
}
const kap = (arr) => { const cells = [...new Set(arr.map((r) => r.g.T))].filter((c) => c !== "none" && arr.filter((r) => r.g.T === c).length >= 10); const ks = cells.map((c) => { let a = 0, b = 0, cc = 0, d = 0; for (const r of arr) { const x = r.g.T === c, y = r.t.T === c; if (x && y) a++; else if (x) cc++; else if (y) b++; else d++; } return [c, kappa2x2(a, b, cc, d), arr.filter((r) => r.g.T === c).length]; }); const v = ks.map((k) => k[1]).filter((x) => !Number.isNaN(x)); return { per: ks, macro: v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN, acc: arr.filter((r) => r.g.T === r.t.T).length / arr.length }; };
const k0 = kap(rows); const kb = []; for (let b = 0; b < BOOTS; b++) kb.push(kap(rows.map(() => rows[Math.floor(R() * rows.length)])).macro);
const modal = (() => { const c = {}; rows.forEach((r) => { c[r.g.T] = (c[r.g.T] || 0) + 1; }); return Math.max(...Object.values(c)) / rows.length; })();
const chance = (() => { const ms = [], ac = []; for (let t = 0; t < 20; t++) { const r2 = rows.map((r, i) => ({ ...r, t: pairOther(rows, i).t })); const k = kap(r2); ms.push(k.macro); ac.push(k.acc); } const ok = ms.filter((x) => !Number.isNaN(x)); return { macro: ok.reduce((s_, x) => s_ + x, 0) / ok.length, acc: ac.reduce((s_, x) => s_ + x, 0) / ac.length }; })();
out.A2 = { perCell: k0.per.map(([c, k, n]) => ({ cell: c, kappa: k, nGold: n })), macroKappa: k0.macro, macroCI: [quantile(kb.filter((x) => !Number.isNaN(x)), 0.025), quantile(kb.filter((x) => !Number.isNaN(x)), 0.975)], agreement: k0.acc, modalBaseline: modal, chanceMacroKappa: chance.macro, chanceAgreement: chance.acc };
for (const l of [...langs, "ALL"]) {
  const arr = byLang(rShuf, l); if (!arr.length) continue; const st = (p, base) => { const o = {}; o.T = p.filter((r, i) => r.t.T === r.s.T).length / p.length; const gs = p.filter((r) => r.t.G.size > 0); o.G = gs.length ? gs.reduce((s, r) => s + [...r.t.G].filter((x) => r.s.G.has(x)).length / r.t.G.size, 0) / gs.length : NaN; o.R = p.reduce((s, r) => s + jac(r.t.R, r.s.R), 0) / p.length; o.U = p.reduce((s, r) => s + jac(r.t.U, r.s.U), 0) / p.length; return o; };
  const stB = (p) => { const o = {}; const rnd = p.map((r, i) => pairOther(p, i) || r); o.T = p.filter((r, i) => r.t.T === rnd[i].t.T).length / p.length; const gs = p.map((r, i) => [r, rnd[i]]).filter(([r]) => r.t.G.size > 0); o.G = gs.length ? gs.reduce((s, [r, q]) => s + [...r.t.G].filter((x) => q.t.G.has(x)).length / r.t.G.size, 0) / gs.length : NaN; o.R = p.reduce((s, r, i) => s + jac(r.t.R, rnd[i].t.R), 0) / p.length; o.U = p.reduce((s, r, i) => s + jac(r.t.U, rnd[i].t.U), 0) / p.length; return o; };
  const obs = st(arr); const bs = Array.from({ length: Math.min(BOOTS, 500) }, () => { const pick = arr.map(() => arr[Math.floor(R() * arr.length)]); return [st(pick), stB(pick)]; });
  out.B[l] = { n: arr.length, ...Object.fromEntries(["T", "G", "R", "U"].map((k) => { const vs = bs.map((b) => b[0][k]).filter((x) => !Number.isNaN(x)), bb = bs.map((b) => b[1][k]).filter((x) => !Number.isNaN(x)); const ci = [quantile(vs, 0.025), quantile(vs, 0.975)]; const bci = [quantile(bb, 0.025), quantile(bb, 0.975)]; return [k, { retained: obs[k], ci, baseline: stB(arr)[k], baselineCI: bci, survives: ci[0] > bci[1] }]; })) };
}
fs.writeFileSync(A.out || "results/r3-agree.json", JSON.stringify(out)); console.log("A1 pooled F1", out.A1.ALL.f1?.toFixed(3), "chance", out.A1.ALL.chanceF1?.toFixed(3), "| A2 macro kappa", out.A2.macroKappa?.toFixed(3), "agreement", out.A2.agreement.toFixed(3), "modal", out.A2.modalBaseline.toFixed(3), "| B pooled", JSON.stringify(Object.fromEntries(["T", "G", "R", "U"].map((k) => [k, +out.B.ALL?.[k]?.retained?.toFixed(3)]))));
