// hypercube.js — THE GRAMMATICAL HYPERCUBE: the 27 core phaseposts, at holonic levels of meaning. Medium-blind.
//
// The owner, 2026-11-30 (native/docs/THE-GRAMMATICAL-HYPERCUBE.md quotes it whole): "the 27 are the core phaseposts ... the layers being holonic levels of
// meaning. low = possiblity, high = probability."
//
// WHAT IS REUSED. The 27 are cube.js's own enumeration. A position's key is respects.js's key (op·grain@level). The levels are the caller's, declared part to
// whole, as respects.js requires; an unknown cell or an undeclared level is respects.js's own refusal.
//
//   POSITION     one core phasepost at one level (the writer's wording, marked as such in the doc). The same phasepost at two levels is two positions.
//   POSSIBILITY  looks DOWN: of the instances the caller offers, those at a level below the position, each with its address. Presence only: nothing is counted
//                or ranked. None is a typed gap. It is silence, never a verdict against the position.
//   PROBABILITY  looks UP: inside ONE holon at a higher level, k of its n members AT THE POSITION'S LEVEL stand at the position's phasepost. k and n are
//                reported. Members at other levels are listed and never pooled into n. k = 0 is silence in that holon: a typed gap with k and n, and no share.
//                No number is compared with a line anywhere in this file.
//
// WHAT THIS FILE CANNOT DECIDE, so the caller owns it: whether an offered instance bears on the position asked about (a sameness judgment needs a null:
// respects.js, L1), whether a listed member really lies inside its holon, whether two listings are one occurrence, and whether the declared order of levels
// is the holarchy's.
import { algebraAddresses } from "./cube.js";
import { makeRespects, cellKey, OUTCOMES, REFUSALS as RESPECTS } from "./respects.js";

const idOf = ({ op, grain }) => `${op}·${grain}`;
/** The core phaseposts: cube.js's enumeration, each with its id and the faces cube.js derives. */
export const PHASEPOSTS = Object.freeze(algebraAddresses().map((cell) => Object.freeze({ phasepost: idOf(cell), ...cell })));
const BY_ID = new Map(PHASEPOSTS.map((p) => [p.phasepost, p]));

export const REFUSALS = Object.freeze({
  UNKNOWN_CELL: RESPECTS.UNKNOWN_CELL,          // respects.js
  UNKNOWN_LEVEL: RESPECTS.UNKNOWN_LEVEL,        // respects.js
  TWO_CELLS: "two_cells",                       // a phasepost and an op or grain that name different cells
  NO_ADDRESS: "no_address",                     // an instance or a holon with no address
  NOT_A_LIST: "not_a_list",
  NOT_BELOW: "not_below",                       // offered as possibility from the position's level or above; or listed in a holon from the holon's level or above
  NO_HIGHER_HOLON: "no_higher_holon",           // probability asked with no holon above the position
  UNCOUNTABLE_MEMBER: "uncountable_member",     // a listed member cannot be counted, so n is unearned
});
export const GAPS = Object.freeze({
  NOTHING_BELOW: "nothing_below",               // the lowest declared level: no level is below it
  UNWITNESSED: "unwitnessed",
  EMPTY_HOLON: "empty_holon",                   // the holon lists no member at the position's level
});

const typed = (type, detail) => Object.freeze({ type, detail });
const refusal = (type, detail) => Object.freeze({ refused: typed(type, detail) });
const named = (x) => typeof x === "string" && Boolean(x.trim());

/** makeHypercube({ levels }) → positions, possibility and probability over a caller's declared levels (part to whole) */
export function makeHypercube({ levels } = {}) {
  const laws = makeRespects({ levels });        // throws when no levels are declared
  const declared = Object.freeze([...laws.levels]);
  if (!declared.every(named) || new Set(declared).size !== declared.length) throw new TypeError("makeHypercube: each declared level is a distinct name");
  const rank = new Map(declared.map((level, i) => [level, i]));
  const below = (a, b) => rank.get(a) < rank.get(b);
  const [head] = PHASEPOSTS;
  /** respects.js's verdict on a level: null when declared, its refusal when not */
  const undeclared = (level) => { const { refused } = laws.cell({ op: head.op, grain: head.grain, level, outcome: OUTCOMES.GAP }); return refused ? Object.freeze({ refused: Object.freeze(refused) }) : null; };

  /** position({ phasepost, level }) or position({ op, grain, level }) → one core phasepost at one level */
  function position(spec) {
    const { phasepost, op, grain, level } = spec ?? {};
    const post = phasepost == null ? null : BY_ID.get(phasepost);
    if (post === undefined) return refusal(REFUSALS.UNKNOWN_CELL, `${phasepost} is not one of the core phaseposts`);
    if (post && ((op != null && op !== post.op) || (grain != null && grain !== post.grain))) return refusal(REFUSALS.TWO_CELLS, `${phasepost} and ${op ?? post.op}·${grain ?? post.grain} are not one cell`);
    const cell = { op: post?.op ?? op, grain: post?.grain ?? grain, level };
    const { refused } = laws.cell({ ...cell, outcome: OUTCOMES.GAP });
    if (refused) return Object.freeze({ refused: Object.freeze(refused) });
    return Object.freeze({ ...BY_ID.get(idOf(cell)), level, key: cellKey(cell) });
  }

  /** positionsAt(level) → every core phasepost at that level */
  function positionsAt(level) {
    return undeclared(level) ?? Object.freeze(PHASEPOSTS.map(({ phasepost }) => position({ phasepost, level })));
  }

  // An instance is something witnessed: where it sits (level), where to look (address) and, if the caller typed it, its phasepost.
  function instance(raw) {
    const { address, level, phasepost, op, grain } = raw ?? {};
    const unknown = undeclared(level);
    if (unknown) return unknown;
    if (!named(address)) return refusal(REFUSALS.NO_ADDRESS, "an instance is witnessed at an address");
    if (phasepost == null && op == null && grain == null) return Object.freeze({ address, level, phasepost: null, key: null });
    const at = position({ phasepost, op, grain, level });
    return at.refused ? at : Object.freeze({ address, level, phasepost: at.phasepost, key: at.key });
  }
  const aside = (why, offered) => Object.freeze({ ...why, offered });

  /** possibility(asked, instances) → { witnesses } from the levels below, each with its address, or { gap }; never a verdict against the position */
  function possibility(asked, instances) {
    const at = position(asked);
    if (at.refused) return at;
    if (instances != null && !Array.isArray(instances)) return refusal(REFUSALS.NOT_A_LIST, "the offered instances come as a list");
    const witnesses = [], setAside = [];
    for (const offered of instances ?? []) {
      const w = instance(offered);
      if (w.refused) setAside.push(aside(w.refused, offered));
      else if (!below(w.level, at.level)) setAside.push(aside(typed(REFUSALS.NOT_BELOW, `${w.level} is not below ${at.level}: possibility is witnessed from below`), offered));
      else witnesses.push(w);
    }
    const result = { direction: "below", position: at, setAside: Object.freeze(setAside) };
    if (witnesses.length) return Object.freeze({ ...result, witnesses: Object.freeze(witnesses) });
    const [lowest] = declared;
    const gap = at.level === lowest
      ? typed(GAPS.NOTHING_BELOW, `${at.level} is the lowest declared level, so nothing below it can witness`)
      : typed(GAPS.UNWITNESSED, `no offered instance sits below ${at.level}: silence, which says nothing against the position`);
    return Object.freeze({ ...result, gap });
  }

  /** probability(asked, { level, address, members }) → k of n inside one holon above, over its members at the position's level */
  function probability(asked, holon) {
    const at = position(asked);
    if (at.refused) return at;
    if (holon == null) return refusal(REFUSALS.NO_HIGHER_HOLON, `a share is taken inside a holon above ${at.level}, and none was given`);
    const { level, address, members } = holon;
    const unknown = undeclared(level);
    if (unknown) return unknown;
    if (!below(at.level, level)) return refusal(REFUSALS.NO_HIGHER_HOLON, `${level} is not above ${at.level}`);
    if (!named(address)) return refusal(REFUSALS.NO_ADDRESS, "the holon a share is taken inside has an address");
    if (!Array.isArray(members)) return refusal(REFUSALS.NOT_A_LIST, "a holon lists its members");
    const here = [], elsewhere = [], uncountable = [];
    for (const offered of members) {
      const w = instance(offered);
      if (w.refused) uncountable.push(aside(w.refused, offered));
      else if (!below(w.level, level)) uncountable.push(aside(typed(REFUSALS.NOT_BELOW, `${w.level} is not below the holon's level ${level}`), offered));
      else if (w.level === at.level) here.push(w);
      else elsewhere.push(w);
    }
    if (uncountable.length) return Object.freeze({ ...refusal(REFUSALS.UNCOUNTABLE_MEMBER, `${uncountable.length} listed member(s) cannot be counted, so n is unearned`), uncountable: Object.freeze(uncountable) });
    const n = here.length, k = here.filter((w) => w.phasepost === at.phasepost).length;
    const result = { direction: "above", position: at, holon: Object.freeze({ level, address }), k, n, unplaced: Object.freeze(here.filter((w) => w.phasepost === null)), otherLevels: Object.freeze(elsewhere) };
    if (!n) return Object.freeze({ ...result, gap: typed(GAPS.EMPTY_HOLON, `${address} lists no member at ${at.level}`) });
    if (!k) return Object.freeze({ ...result, gap: typed(GAPS.UNWITNESSED, `none of the ${n} member(s) at ${at.level} stands at ${at.phasepost}: silence in this holon, which says nothing against the position`) });
    return Object.freeze({ ...result, share: k / n });
  }

  return Object.freeze({ levels: declared, position, positionsAt, possibility, probability });
}
