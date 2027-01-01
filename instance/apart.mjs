// apart.mjs: A WORD'S TRANSLATIONS THAT STAND ON A PAGE OF THEIR OWN ("water/translations"). The full copy gives them back to the word (Panini read-dump.mjs); a day's changes bring one page without the other, so what the other gave is taken
// from the pack in use, or a small edit to "water" would lose every translation it has.
//   join({ last, held, giveBack })   last: Map title → { w, e, waits? } (the changes, changed here) · held(word) → its entries in the pack in use, or null · waits: the page sends its reader to that other page
// A PAGE IN PARTS ("a", "a/languages A to L", "a/languages M to Z"): a day brings one without the others, so the word keeps, of what the pack holds, every language that what was brought does not have. TYPED GAP: a language taken off such a page stays until the next full copy.
const PART = /\/languages \p{Lu} to \p{Lu}$/u; // regex-ok: how Wiktionary names a part of a page
const TAIL = "/translations", same = (a, b) => a.n === b.n && a.p === b.p;
export function join({ last, held, giveBack }) {
  const apart = [...last].filter(([w, r]) => w.endsWith(TAIL) && r.e); let kept = 0, given = 0;
  for (const [w, r] of last) { if (!r.waits || last.get(w + TAIL)?.e) continue; const was = held(w) ?? [], used = new Set(); for (const e of r.e ?? []) { if (e.t) continue; const o = was.find((x) => x.t && same(x, e) && !used.has(x)); if (o) { used.add(o); Object.assign(e, { t: o.t }, o.ts ? { ts: o.ts } : {}); kept++; } } }
  for (const [w, r] of apart) { last.delete(w); const word = w.slice(0, -TAIL.length), now = last.get(word), subs = r.e.filter((x) => x.sub).map((x) => ({ ...x, w: word }));
    const to = now?.e ?? held(word)?.map((e) => { if (!subs.some((x) => same(x, e))) return e; const { t, ts, ...rest } = e; return rest; }); if (!to?.length || !subs.length) continue; given += giveBack(to, subs); if (!now?.e) last.set(word, { ...r, w: word, e: to }); }
  const words = new Set([...last].filter(([, r]) => r.parts && r.e).map(([w]) => w)), cut = [...last].filter(([w]) => PART.test(w)); for (const [w] of cut) words.add(w.replace(PART, ""));
  for (const word of words) { const own = last.get(word), P = cut.filter(([w]) => w.replace(PART, "") === word), now = [own, ...P.map(([, r]) => r)].filter((r) => r?.e), came = now.flatMap((r) => r.e).map((e) => ({ ...e, w: word })), have = new Set(came.map((e) => e.n)); for (const [w] of P) last.delete(w); if (!came.length) continue;
    last.set(word, { ...now[0], w: word, rev: Math.max(...now.map((r) => r.rev ?? 0)), e: [...came, ...(held(word) ?? []).filter((e) => !have.has(e.n))] }); }
  return { kept, given };
}
