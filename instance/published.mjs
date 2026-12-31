// published.mjs — WHERE A MACHINE BEGINS (owner, 2026-12-31): the dictionary as it was packed here for one date, kept with this library's releases and named, with its sum, in 11-multi-language/wiktionary/manifest.json.
// A machine takes that one file and folds in, by itself and with the same compression (sync.mjs, fold.mjs), every day Wiktionary has changed since. The full copy is taken and read whole only where this does not serve.
/** serves(manifest, { base, reader, first }) → may a machine begin from the published pack? `base`: the pack it has, or null; `reader`: the page reader it runs, or null; `first`: the first day Wikimedia still keeps, YYYYMMDD */
export function serves(m, { base, reader, first }) {
  if (!m?.base?.through || !m.url || !m.codes?.url) return false;
  if ((m.base.reader ?? 1) < (reader ?? 1)) return false; // an older reader made it: it would only be read again
  if (next(m.base.through).replaceAll("-", "") < first) return false; // the days after it are gone, and nothing is folded over a hole
  return !base || (base.reader ?? 1) < (m.base.reader ?? 1) || (base.through ?? base.date) < m.base.through;
}
export const next = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
