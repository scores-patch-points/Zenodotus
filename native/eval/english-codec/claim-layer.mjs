// eval/english-codec/claim-layer.mjs — the CLAIM LAYER alone: the same GOLD rows read into claims by the retired grammar-en.js and by the
// generic grammar-ud.js, and every difference counted by the field it is in. No parser is involved, so every difference is the claim code
// or its closed classes. Matched claims: same predicate word (vid) and relation; then same predicate word.
//   node native/eval/english-codec/claim-layer.mjs --old=<checkout with grammar-en.js> --conllu=<file> [--show=<field>] [--k=8]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { parseConllu } from "../../kernel/eot-rich.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const A = await import(pathToFileURL(path.join(arg("old"), "native/adapters/text/grammar-en.js")).href);
const UD = await import(pathToFileURL(path.join(ROOT, "adapters/text/grammar-ud.js")).href);
const B = UD.makeGrammar("en", { model: null, tokenizer: null });
const sents = parseConllu(fs.readFileSync(arg("conllu"), "utf8")).filter((s) => s.text && s.tokens.length && s.tokens.every((t) => t.head !== null));
const goldRows = (s) => { let at = 0; return s.tokens.map((t) => { const i = s.text.indexOf(t.form, at), start = i >= 0 ? i : at, end = i >= 0 ? i + t.form.length : at; if (i >= 0) at = end; return { id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats || "_", head: t.head, deprel: t.deprel, start, end }; }); };
const end = (e, k) => (e == null ? null : k === "figs" ? JSON.stringify(e.figs) : k === "names" ? e.names.join(" ") : k === "keys" ? e.keys.join(" ") : k === "aliases" ? (e.aliases ?? []).join(" ") : k === "nmods" ? (e.nmods ?? []).map((n) => `${n.head}:${n.conj}`).join(" ") : k === "agent" ? e.agent?.head ?? null : e[k] ?? null);
const FIELDS = ["rel", "polarity", "tense", "asserted", "main", "asym", "alias", "OBL", "time", "unread"];
for (const a of ["ARG0", "ARG1", "ARG2"]) for (const k of ["head", "text", "names", "keys", "aliases", "figs", "quant", "sup", "nmods", "agent"]) FIELDS.push(`${a}.${k}`);
const get = (c, f) => { if (f.includes(".")) { const [a, k] = f.split("."); return end(c[a], k); } if (f === "OBL") return (c.OBL || []).map((o) => `${o?.head}`).join(","); if (f === "unread") return (c.unread ?? []).map((u) => (typeof u === "string" ? u : u.form ?? JSON.stringify(u))).join(" "); if (f === "time") return c.time ? String(c.time) : null; return c[f] ?? null; };
const show = arg("show"), K = Number(arg("k", "8")); let shown = 0;
const diff = {}; const n = { old: 0, new: 0, paired: 0, onlyOld: 0, onlyNew: 0, oldFig: 0, newFig: 0, figPaired: 0 }; const onlyOldBy = {}, onlyNewBy = {}, figDiff = {};
for (const s of sents) {
  const ca = A.claimsOf(s.text, goldRows(s)), cb = B.claimsOf(s.text, goldRows(s)), R = goldRows(s);
  const pa = ca.filter((c) => c.rel !== "fig"), pb = cb.filter((c) => c.rel !== "fig"); n.old += pa.length; n.new += pb.length;
  const used = new Set(), pairs = [];
  for (const loose of [false, true]) for (const a of pa) { if (pairs.some((p) => p[0] === a)) continue; const b = pb.find((x) => !used.has(x) && x.vid === a.vid && (loose || x.rel === a.rel) && (loose || x.ARG0?.hid === a.ARG0?.hid && x.ARG1?.hid === a.ARG1?.hid)); if (b) { used.add(b); pairs.push([a, b]); } }
  n.paired += pairs.length;
  const tag = (c) => { const v = R.find((r) => r.id === c.vid); return `${c.rel === "be" ? "be" : "verb"}:${v ? `${v.upos}/${v.deprel}` : "appos"}`; };
  for (const a of pa) if (!pairs.some((p) => p[0] === a)) { n.onlyOld++; onlyOldBy[tag(a)] = (onlyOldBy[tag(a)] ?? 0) + 1; if (show === `onlyOld:${tag(a)}` && shown++ < K) console.log(s.text, "\n  old only:", a.rel, a.ARG0?.text, "|", a.ARG1?.text); }
  for (const b of pb) if (!used.has(b)) { n.onlyNew++; onlyNewBy[tag(b)] = (onlyNewBy[tag(b)] ?? 0) + 1; if (show === `onlyNew:${tag(b)}` && shown++ < K) console.log(s.text, "\n  new only:", b.rel, b.ARG0?.text, "|", b.ARG1?.text); }
  for (const [a, b] of pairs) for (const f of FIELDS) { const x = get(a, f), y = get(b, f); if (JSON.stringify(x) !== JSON.stringify(y)) { diff[f] = (diff[f] ?? 0) + 1; if (show === f && shown++ < K) console.log(s.text, `\n  [${a.rel}] old ${JSON.stringify(x)}  new ${JSON.stringify(y)}`); } }
  const fa = ca.filter((c) => c.rel === "fig"), fb = cb.filter((c) => c.rel === "fig"); n.oldFig += fa.length; n.newFig += fb.length;
  const fu = new Set();
  for (const a of fa) { const b = fb.find((x) => !fu.has(x) && x.ids[0] === a.ids[0]); if (!b) { figDiff.onlyOld = (figDiff.onlyOld ?? 0) + 1; if (show === "fig.onlyOld" && shown++ < K) console.log(s.text, "\n  old fig:", JSON.stringify(a.fig), a.ARG0?.head); continue; } fu.add(b); n.figPaired++;
    for (const f of ["measure", "attribute", "event", "base", "hiBase", "approx"]) if (JSON.stringify(a.fig[f] ?? null) !== JSON.stringify(b.fig[f] ?? null)) { figDiff[f] = (figDiff[f] ?? 0) + 1; if (show === `fig.${f}` && shown++ < K) console.log(s.text, `\n  fig ${f}: old ${JSON.stringify(a.fig[f])} new ${JSON.stringify(b.fig[f])}`); }
    for (const f of ["polarity", "tense", "asserted", "time"]) if (JSON.stringify(a[f] ?? null) !== JSON.stringify(b[f] ?? null)) figDiff[f] = (figDiff[f] ?? 0) + 1;
    if ((a.ARG0?.head ?? null) !== (b.ARG0?.head ?? null)) { figDiff.being = (figDiff.being ?? 0) + 1; if (show === "fig.being" && shown++ < K) console.log(s.text, `\n  fig being: old ${a.ARG0?.head} new ${b.ARG0?.head}`); } }
  for (const b of fb) if (!fu.has(b)) { figDiff.onlyNew = (figDiff.onlyNew ?? 0) + 1; if (show === "fig.onlyNew" && shown++ < K) console.log(s.text, "\n  new fig:", JSON.stringify(b.fig), b.ARG0?.head); }
}
if (!show) { console.log(JSON.stringify(n)); console.log("only old, by predicate", JSON.stringify(onlyOldBy)); console.log("only new, by predicate", JSON.stringify(onlyNewBy)); console.log("fields differing in paired claims", JSON.stringify(Object.fromEntries(Object.entries(diff).sort((a, b) => b[1] - a[1])))); console.log("figures", JSON.stringify(figDiff)); }
