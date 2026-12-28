// holes.mjs — WHICH DAYS OF WIKTIONARY'S CHANGES ARE A HOLE (sync.mjs folds nothing over one). A hole is a day whose fetch failed, or a day that is not here while a later day is.
// A day Wikimedia has not put out yet, with nothing after it, is no hole: there is only nothing newer. Before 2026-12-26 such a day counted as missing because it lay before today, so from
// midnight UTC until that day's file came out every install and every update was refused ("could not be read; nothing is folded over a hole").
/** holes(days, have, failed) → the days that stop the fold. `days`: every day since the checkout, in order; `have(day)`: its changes are here; `failed`: { day: why } for a fetch that broke */
export const holes = (days, have, failed = {}) => { const last = days.findLast((d) => have(d)); return days.filter((d) => failed[d] || (last !== undefined && d < last && !have(d))); };
