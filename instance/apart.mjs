// apart.mjs: A WORD'S TRANSLATIONS THAT STAND ON A PAGE OF THEIR OWN ("water/translations"). The full copy gives them back to the word (Panini read-dump.mjs); a day's changes bring one page without the other, so what the other gave is taken
// from the pack in use, or a small edit to "water" would lose every translation it has.
//   join({ last, held, giveBack })   last: Map title → { w, e, waits? } (the changes, changed here) · held(word) → its entries in the pack in use, or null · waits: the page sends its reader to that other page
const TAIL = "/translations", same = (a, b) => a.n === b.n && a.p === b.p;
export function join({ last, held, giveBack }) {
  const apart = [...last].filter(([w, r]) => w.endsWith(TAIL) && r.e); let kept = 0, given = 0;
  for (const [w, r] of last) { if (!r.waits || last.get(w + TAIL)?.e) continue; const was = held(w) ?? [], used = new Set(); for (const e of r.e ?? []) { if (e.t) continue; const o = was.find((x) => x.t && same(x, e) && !used.has(x)); if (o) { used.add(o); Object.assign(e, { t: o.t }, o.ts ? { ts: o.ts } : {}); kept++; } } }
  for (const [w, r] of apart) { last.delete(w); const word = w.slice(0, -TAIL.length), now = last.get(word), subs = r.e.filter((x) => x.sub).map((x) => ({ ...x, w: word }));
    const to = now?.e ?? held(word)?.map((e) => { if (!subs.some((x) => same(x, e))) return e; const { t, ts, ...rest } = e; return rest; }); if (!to?.length || !subs.length) continue; given += giveBack(to, subs); if (!now?.e) last.set(word, { ...r, w: word, e: to }); }
  return { kept, given };
}
