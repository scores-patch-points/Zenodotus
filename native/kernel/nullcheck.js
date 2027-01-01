// native/kernel/nullcheck.js — THE SHUFFLE-AND-COUNT LOOP, SHARED
// (2026-09-22).
//
// "No hand-set thresholds, prefer a measured null" runs through this whole
// engine — a candidate cut, split, or boundary is only accepted once it
// beats what random draws of the same material would give. A repo-wide
// search found this exact loop — draw a null, recompute a statistic, count
// how many draws are at least as extreme as what was observed — written out
// independently in at least seven places (the-fold/medium.js, form-prior.js,
// kind-memory.js, relative.js, kernel/for-whom.js, kernel/notes.js,
// kernel/surprise-segments.js), each with its own draws/rnd/seed plumbing.
//
// WHAT IS SHARED HERE, AND WHAT ISN'T: only the counting loop. The p-value
// FORMULA is a real, deliberate choice each caller makes for itself —
// medium.js's uniformityP returns a plain atLeastAsExtreme/draws ratio;
// kind-memory.js's splitProposal adds a Laplace +1 correction on both sides
// so a null of zero observed exceedances never reads as p=0 from a finite
// sample. Forcing one formula onto both would be a behavior change dressed
// as a refactor. permutationCount hands back the raw count and lets the
// caller finish the arithmetic its own way.
//
// NOT YET MIGRATED: kernel/for-whom.js's trajectoryNull, kernel/notes.js's
// dietBoundaries, kernel/surprise-segments.js's segmentBySurprise, and
// the-fold/relative.js's nullBand all run the same shape of loop but were
// not read closely enough this session to migrate without risk — in a
// shared, live checkout, touching a file's exact statistical convention
// without having verified it first is not a refactor, it is a guess.

/**
 * permutationCount(draws, drawNull, isAtLeastAsExtreme) — run `draws` draws
 * of the null (drawNull() → one null statistic), count how many satisfy
 * isAtLeastAsExtreme(nullStat). Returns { ge, draws }; the caller turns
 * that into whatever p-value convention it already uses.
 */
export function permutationCount(draws, drawNull, isAtLeastAsExtreme) {
  let ge = 0;
  for (let d = 0; d < draws; d += 1) if (isAtLeastAsExtreme(drawNull())) ge += 1;
  return { ge, draws };
}

/**
 * HOW MANY DRAWS OF CHANCE sets itself (the owner, 2026-12-31: "It should self set the draws based on dmd", the difference that makes a difference). It starts from one draw for each thing observed (n) and doubles,
 * until a doubling that moves the figure as far as the last one did would make no difference to what is said. `draws` is only for a caller that must say how many.
 * Measured on invented numbers, two groups alike or 1 standard deviation apart (EXPLORATORY; 1500 each; fooled / sees it):
 *   against a line of 5%      7 and 7  3.9 / 44% (400 draws: 5.3 / 53)    15 and 15  5.9 / 84% (4.3 / 86)    30 and 30  4.9 / 98% (5.3 / 98)
 *   past every draw           5 and 5  3.5 / 28% (499 draws: 0.0 / 2)     10 and 10  1.9 / 46% (0.1 / 16)    30 and 30  0.5 / 85% (0.1 / 74)
 * TYPED GAP: where it stops depends on what it drew, so a line of 5% is kept only about that well, never as a guarantee.
 */
const firstOf = (n) => Math.max(1, Math.floor(n) || 1);
/** is `seen` past everything chance gives? A draw that reaches it ends it: no. -> { beats, max, draws, xs } */
export function pastChance(n, draw, seen, { draws = null } = {}) {
  const xs = []; let max = -Infinity; const end = (beats) => ({ beats, max, draws: xs.length, xs });
  const to = (m) => { while (xs.length < m) { const x = draw(xs.length); xs.push(x); if (x > max) max = x; if (!draws && x >= seen) return false; } return true; };
  if (Number.isNaN(seen)) return end(false);
  if (draws) { to(draws); return end(seen > max); }
  if (!to(firstOf(n))) return end(false);
  for (;;) { const was = max; if (!to(2 * xs.length)) return end(false); if (max === -Infinity || seen - max > max - was) return end(seen > max); }
}
/** how often does chance reach `seen`, against a declared line? p = (reached + 1) / (draws + 1). -> { p, under, reached, draws, xs } */
export function chanceOf(n, draw, seen, line, { draws = null } = {}) {
  const xs = []; let reached = 0; const to = (m) => { while (xs.length < m) { const x = draw(xs.length); xs.push(x); if (x >= seen) reached++; } return (reached + 1) / (xs.length + 1); };
  const end = (p) => ({ p, under: p <= line, reached, draws: xs.length, xs });
  if (Number.isNaN(seen)) return end(1);
  if (draws) return end(to(draws));
  for (let was = to(firstOf(n)); ;) { const p = to(2 * xs.length); if ((p <= line) === (p + (p - was) <= line)) return end(p); was = p; }
}
