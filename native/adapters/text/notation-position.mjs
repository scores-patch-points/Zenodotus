// notation-position.mjs — A SECOND GRAIN READING, BY POSITION (shadow).
//
// The notation already marks grain with decals (Maria+, program−). This module
// reads grain a second way — from the KIND OF THE TARGET SLOT in the Polish
// form — and reports both, so they can be counted against real lines before
// either is allowed to change what a line means.
//
// THE POSITIONAL RULE (the operator's target is arg[0]):
//   no target at all          -> Ground   (an act on its own ground)
//   a name (path) in target   -> Figure   (one bounded particular)
//   an expression in target   -> Pattern  (a fold already made, acted on)
// This is the cube's own 0 / n / 1, read off the shape of the call.
//
// WHAT IT DOES NOT DO: it never changes `records`, `grain`, or `grain_gap`.
// It adds `positional` — one entry per expression, {marked, positional, agrees,
// ambiguous} — so a count can decide. A single path argument is flagged
// `ambiguous` (in `∅(field)` the one slot could be the ground being cleared or
// the target being acted on); it is reported, not resolved.
import { parseNotationLine } from "./notation.js";

const MARKER_TO_GRAIN = Object.freeze({ "+": "Figure", "−": "Ground", "-": "Ground", "*": "Pattern" });

/** The marked grain of a node — mirrors notation.js::resolveActGrain (first end
 *  with a single explicit marker wins; a nested expression contributes its own). */
export function markedGrain(node) {
  for (const arg of node.args ?? []) {
    if (arg.kind === "path") {
      if (arg.type && arg.type.names.length === 1) return arg.type.names[0];
    } else {
      const child = markedGrain(arg);
      if (child) return child;
    }
  }
  return null;
}

/** The positional grain of a node, read off its place list (the old decal line).
 *  Honest about what position cannot decide: a ONE-place line cannot say whether
 *  the place is the target or the ground, and a NESTED expression is composition,
 *  not a grain — both are ambiguous and claim NO grain. Only a two-place line with
 *  a name in the target slot resolves, to Figure. */
export function positionalGrain(node) {
  const args = node.args ?? [];
  if (args.length === 0) return { grain: "Ground", because: "no target", ambiguous: false };
  if (args.length === 1) return { grain: null, because: "one place — cannot say whether it is the target or the ground", ambiguous: true };
  const first = args[0];
  if (first.kind === "expr") return { grain: null, because: "the target is an expression — composition, not a grain", ambiguous: true };
  return { grain: "Figure", because: "a name in the target slot of a two-place line", ambiguous: false };
}

function walkExprs(node, fn) {
  if (!node || node.kind !== "expr") return;
  fn(node);
  for (const arg of node.args ?? []) if (arg.kind === "expr") walkExprs(arg, fn);
}

/** parseNotationLineShadow(line) -> parseNotationLine(line) + { positional: [...] }.
 *  `positional` is one row per expression, outer first, matching `records` order of
 *  expressions. Each row names the marked grain, the positional grain, whether they
 *  agree (null when there is no marked grain to compare), and ambiguity. */
export function parseNotationLineShadow(line) {
  const parsed = parseNotationLine(line);
  const positional = [];
  walkExprs(parsed.tree, (node) => {
    const marked = markedGrain(node);
    const pos = positionalGrain(node);
    positional.push({
      surface: node.surface,
      operator: node.operator,
      marked,
      positional: pos.grain,
      why: pos.because,
      agrees: (marked && pos.grain) ? marked === pos.grain : null,
      ambiguous: pos.ambiguous,
    });
  });
  return { ...parsed, positional };
}

export default { parseNotationLineShadow, markedGrain, positionalGrain };
