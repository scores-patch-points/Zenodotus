// hypercube.test.mjs — the grammatical hypercube (kernel/hypercube.js). Each test pins a law of native/docs/THE-GRAMMATICAL-HYPERCUBE.md and can fail.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { makeHypercube, PHASEPOSTS, REFUSALS, GAPS } from "./hypercube.js";
import { algebraAddresses, cellOf, GRAINS } from "./cube.js";
import { makeRespects, parseKey, OPERATORS, REFUSALS as RESPECTS } from "./respects.js";

const H = makeHypercube({ levels: ["part", "whole", "wider"] });
const at = (address, level, phasepost) => ({ address, level, phasepost });
const holonAt = (level, members) => ({ level, address: "h", members });
const leaves = function* (x) { if (x && typeof x === "object") for (const v of Object.values(x)) yield* leaves(v); else yield x; };
const SOURCE = fs.readFileSync(new URL("./hypercube.js", import.meta.url), "utf8");
const uncommented = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/.*$/gm, " ");   // regex-ok: JavaScript comment syntax in a source file
const unquoted = (s) => s.replace(/`(?:\\.|[^`\\])*`/g, (t) => (t.match(/\$\{[^}]*\}/g) ?? []).join(" ")).replace(/"(?:\\.|[^"\\])*"/g, " ").replace(/'(?:\\.|[^'\\])*'/g, " ");   // regex-ok: JavaScript string syntax in a source file; the ${…} of a template stays, it is code

test("the core phaseposts are cube.js's 27, derived and never retyped", () => {
  assert.equal(PHASEPOSTS.length, 27);
  assert.deepEqual(PHASEPOSTS.map((p) => p.phasepost).sort(), OPERATORS.flatMap((op) => GRAINS.map((grain) => `${op}·${grain}`)).sort());
  assert.deepEqual(PHASEPOSTS.map(({ phasepost, ...cell }) => cell), [...algebraAddresses()]);
  const typedName = new RegExp(`\\b(${[...OPERATORS, ...GRAINS].join("|")})\\b`);   // regex-ok: identifiers in a source file
  assert.ok(typedName.test('const x = "CON";'), "the scan sees a typed operator");
  assert.ok(!typedName.test(uncommented(SOURCE)), "an operator or a grain is typed into the module");
});

test("every declared level carries all 27 positions", () => {
  const all = H.levels.flatMap((level) => {
    const here = H.positionsAt(level);
    assert.equal(here.length, 27);
    assert.ok(here.every((p) => p.level === level));
    assert.equal(new Set(here.map((p) => p.phasepost)).size, 27);
    return here;
  });
  assert.equal(new Set(all.map((p) => p.key)).size, 27 * H.levels.length);
  assert.equal(H.positionsAt("galaxy").refused.type, REFUSALS.UNKNOWN_LEVEL);
});

test("levels are the caller's, declared part to whole, each a distinct name", () => {
  assert.throws(() => makeHypercube(), /levels/);
  assert.throws(() => makeHypercube({ levels: [] }), /levels/);
  assert.throws(() => makeHypercube({ levels: ["a", "a"] }), /distinct/);
  assert.throws(() => makeHypercube({ levels: ["a", ""] }), /distinct/);
  assert.throws(() => makeHypercube({ levels: ["a", 2] }), /distinct/);
  const mine = ["a", "b"], K = makeHypercube({ levels: mine });
  mine.push("c");
  assert.deepEqual(K.levels, ["a", "b"], "a later edit of the caller's list changes nothing");
  assert.equal(K.positionsAt("c").refused.type, REFUSALS.UNKNOWN_LEVEL);
});

test("the same phasepost at two levels is two positions, and respects.js reads both keys", () => {
  const a = H.position({ phasepost: "CON·Figure", level: "part" }), b = H.position({ op: "CON", grain: "Figure", level: "whole" });
  assert.equal(a.phasepost, b.phasepost);
  assert.notEqual(a.key, b.key);
  assert.deepEqual(parseKey(a.key), { op: "CON", grain: "Figure", level: "part" });
  const R = makeRespects({ levels: H.levels });
  for (const p of [a, b]) assert.equal(R.cell({ ...parseKey(p.key), outcome: "gap" }).refused, undefined);
  assert.deepEqual(H.position({ op: "CON", grain: "Figure", level: "part" }), a, "both spellings name one position");
  assert.deepEqual(H.position({ phasepost: "CON·Figure", op: "CON", grain: "Figure", level: "part" }), a);
  assert.deepEqual([a.mode, a.domain, a.terrain, a.stance], (({ mode, domain, terrain, stance }) => [mode, domain, terrain, stance])(cellOf("CON", "Figure")));
});

test("an unknown cell, an undeclared level and two disagreeing names are typed refusals", () => {
  assert.equal(REFUSALS.UNKNOWN_CELL, RESPECTS.UNKNOWN_CELL);
  assert.equal(REFUSALS.UNKNOWN_LEVEL, RESPECTS.UNKNOWN_LEVEL);
  for (const spec of [undefined, null, { level: "part" }, { phasepost: "XYZ·Figure", level: "part" }, { phasepost: "CON·Figure@part", level: "part" }, { op: "CON", level: "part" }, { op: "CON", grain: "Middle", level: "part" }])
    assert.equal(H.position(spec).refused.type, REFUSALS.UNKNOWN_CELL, JSON.stringify(spec));
  assert.equal(H.position({ op: "CON", grain: "Figure" }).refused.type, REFUSALS.UNKNOWN_LEVEL);
  assert.equal(H.position({ op: "CON", grain: "Figure", level: "galaxy" }).refused.type, REFUSALS.UNKNOWN_LEVEL);
  assert.equal(H.position({ phasepost: "CON·Figure", grain: "Ground", level: "part" }).refused.type, REFUSALS.TWO_CELLS);
  assert.equal(H.position({ phasepost: "CON·Figure", op: "SIG", level: "part" }).refused.type, REFUSALS.TWO_CELLS);
});

test("positions are never pooled across levels: a share counts only the position's own level", () => {
  const holon = holonAt("wider", [
    at("m1", "part", "CON·Figure"), at("m2", "part", "CON·Figure"), at("m3", "part", "SIG·Ground"),
    at("m4", "whole", "CON·Figure"), at("m5", "whole", "SIG·Ground"), at("m6", "whole", "DEF·Pattern"), at("m7", "whole", "REC·Figure"),
  ]);
  const low = H.probability({ phasepost: "CON·Figure", level: "part" }, holon), high = H.probability({ phasepost: "CON·Figure", level: "whole" }, holon);
  assert.deepEqual([low.k, low.n, low.share], [2, 3, 2 / 3]);
  assert.deepEqual([high.k, high.n, high.share], [1, 4, 1 / 4]);   // one flat pool would have said 3 of 7 for both
  assert.deepEqual(low.otherLevels.map((w) => w.address), ["m4", "m5", "m6", "m7"]);
  assert.deepEqual(high.otherLevels.map((w) => w.address), ["m1", "m2", "m3"]);
});

test("possibility lists what the levels below witness, each with its address; the rest is set aside by name", () => {
  const r = H.possibility({ phasepost: "SYN·Pattern", level: "whole" }, [
    at("x1", "part", "CON·Figure"), { address: "x2", level: "part" }, at("x3", "whole", "SYN·Pattern"), at("x4", "wider", "SYN·Pattern"),
    { level: "part", phasepost: "CON·Figure" }, at("x6", "galaxy", "CON·Figure"), at("x7", "part", "NO·Such"),
  ]);
  assert.deepEqual(r.witnesses.map((w) => [w.address, w.level, w.key]), [["x1", "part", "CON·Figure@part"], ["x2", "part", null]], "a witness keeps its own position; it is not retyped to the one asked about");
  assert.deepEqual(r.setAside.map((s) => s.type), [REFUSALS.NOT_BELOW, REFUSALS.NOT_BELOW, REFUSALS.NO_ADDRESS, REFUSALS.UNKNOWN_LEVEL, REFUSALS.UNKNOWN_CELL]);
  assert.equal(r.direction, "below");
  assert.equal(r.gap, undefined);
  assert.equal(r.refused, undefined);
  for (const field of ["k", "n", "share", "count", "score", "rank"]) assert.ok(!(field in r), `presence only, yet "${field}" is reported`);
  assert.equal(H.possibility({ phasepost: "SYN·Pattern", level: "whole" }, "x1").refused.type, REFUSALS.NOT_A_LIST);
  assert.equal(H.possibility({ phasepost: "SYN·Pattern", level: "galaxy" }, []).refused.type, REFUSALS.UNKNOWN_LEVEL);
});

test("possibility never says impossible: no witness below is a typed gap", () => {
  const asked = { phasepost: "REC·Ground", level: "whole" };
  const cases = [
    H.possibility(asked),
    H.possibility(asked, []),
    H.possibility(asked, [at("y1", "whole", "REC·Ground"), at("y2", "wider", "REC·Ground")]),
    H.possibility(asked, [{ level: "part" }]),
    H.possibility({ ...asked, level: "part" }, [at("y3", "part", "REC·Ground")]),
  ];
  for (const r of cases) {
    assert.ok(r.gap?.type, "a typed gap");
    assert.equal(r.witnesses, undefined);
    assert.equal(r.refused, undefined);
    assert.ok(![...leaves(r)].includes(false), "a false was returned");
    assert.ok(!JSON.stringify(r).toLowerCase().includes("impossib"));
  }
  assert.deepEqual(cases.map((r) => r.gap.type), [GAPS.UNWITNESSED, GAPS.UNWITNESSED, GAPS.UNWITNESSED, GAPS.UNWITNESSED, GAPS.NOTHING_BELOW]);
  assert.ok(!/\bfalse\b|impossib/i.test(uncommented(SOURCE)), "the module has no way to answer no");   // regex-ok: a literal and a message in a source file
});

test("probability is refused without a higher holon", () => {
  const asked = { phasepost: "CON·Figure", level: "whole" }, members = [at("m", "part", "CON·Figure")];
  const refusedAs = (r, type) => { assert.equal(r.refused?.type, type); for (const field of ["k", "n", "share"]) assert.equal(r[field], undefined); };
  refusedAs(H.probability(asked), REFUSALS.NO_HIGHER_HOLON);
  refusedAs(H.probability(asked, null), REFUSALS.NO_HIGHER_HOLON);
  for (const level of ["part", "whole"]) refusedAs(H.probability(asked, holonAt(level, members)), REFUSALS.NO_HIGHER_HOLON);
  for (const level of H.levels) refusedAs(H.probability({ ...asked, level: "wider" }, holonAt(level, members)), REFUSALS.NO_HIGHER_HOLON);   // nothing is above the top level
  refusedAs(H.probability(asked, holonAt("galaxy", members)), REFUSALS.UNKNOWN_LEVEL);
  refusedAs(H.probability(asked, { level: "wider", members }), REFUSALS.NO_ADDRESS);
  refusedAs(H.probability(asked, { level: "wider", address: "h" }), REFUSALS.NOT_A_LIST);
});

test("probability reports k of n as they are, with no count line", () => {
  const asked = { phasepost: "EVA·Figure", level: "part" };
  for (const n of [1, 2, 7, 30, 31, 1000]) for (const k of new Set([1, n - 1, n].filter((x) => x > 0))) {
    const members = Array.from({ length: n }, (_, i) => at(`m${i}`, "part", i < k ? "EVA·Figure" : "SIG·Ground"));
    const r = H.probability(asked, holonAt("whole", members));
    assert.deepEqual([r.k, r.n, r.share, r.gap, r.refused], [k, n, k / n, undefined, undefined], `${k} of ${n}`);
    assert.equal(r.direction, "above");
    assert.deepEqual(r.holon, { level: "whole", address: "h" });
  }
  assert.equal(H.possibility({ ...asked, level: "whole" }, [at("m", "part", "EVA·Figure")]).witnesses.length, 1, "one witness is enough");
});

test("a share of nothing is silence, with k and n, and no verdict on the position", () => {
  const asked = { phasepost: "EVA·Figure", level: "part" };
  const silent = H.probability(asked, holonAt("whole", [at("o", "part", "SIG·Ground")]));
  assert.deepEqual([silent.k, silent.n, silent.share, silent.gap.type, silent.refused], [0, 1, undefined, GAPS.UNWITNESSED, undefined]);
  for (const holon of [holonAt("whole", []), holonAt("wider", [at("w", "whole", "EVA·Figure")])]) {
    const empty = H.probability(asked, holon);
    assert.deepEqual([empty.k, empty.n, empty.share, empty.gap.type], [0, 0, undefined, GAPS.EMPTY_HOLON]);
  }
  for (const r of [silent, H.probability(asked, holonAt("whole", []))]) {
    assert.ok(![...leaves(r)].includes(false));
    assert.ok(!JSON.stringify(r).toLowerCase().includes("impossib"));
  }
});

test("an untyped member counts in n and is named; a member that cannot be counted refuses the share", () => {
  const asked = { phasepost: "EVA·Figure", level: "part" };
  const r = H.probability(asked, holonAt("whole", [at("m", "part", "EVA·Figure"), { address: "u", level: "part" }]));
  assert.deepEqual([r.k, r.n], [1, 2]);
  assert.deepEqual(r.unplaced.map((u) => u.address), ["u"]);
  for (const bad of [{ level: "part", phasepost: "EVA·Figure" }, at("z", "galaxy", "EVA·Figure"), at("z", "whole", "EVA·Figure"), at("z", "wider", "EVA·Figure"), at("z", "part", "NO·Such")]) {
    const x = H.probability(asked, holonAt("whole", [at("m", "part", "EVA·Figure"), bad]));
    assert.equal(x.refused?.type, REFUSALS.UNCOUNTABLE_MEMBER, JSON.stringify(bad));
    assert.equal(x.share, undefined);
    assert.equal(x.uncountable.length, 1);
  }
});

test("no threshold anywhere: the module's code holds no number at all", () => {
  const digit = /\d/;   // regex-ok: digits in a source file
  assert.ok(digit.test(unquoted(uncommented("if (k < 3) return null;"))), "the scan sees a typed line");
  assert.ok(digit.test(unquoted(uncommented("const s = `${k > 5}`;"))), "and one inside a template");
  assert.ok(!digit.test(unquoted(uncommented("const s = \"@1\"; /* 27 */ // 3"))), "and not one in a comment or a string");
  assert.ok(!digit.test(unquoted(uncommented(SOURCE))), "a number is typed into the module");
});

test("the module is medium-blind and rests only on cube.js and respects.js", () => {
  const code = uncommented(SOURCE);
  for (const w of ["sentence", "word", "token", "pixel", "frame", "image", "text", "verb", "clause"]) assert.ok(!new RegExp(`\\b${w}s?\\b`, "i").test(code), `names "${w}"`);   // regex-ok: the test's own list of medium names, searched in a source file
  const imports = [...code.matchAll(/from "([^"]+)"/g)].map((m) => m[1]).sort();   // regex-ok: import paths in a source file
  assert.deepEqual(imports, ["./cube.js", "./respects.js"]);
});
