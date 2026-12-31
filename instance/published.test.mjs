import test from "node:test"; import assert from "node:assert/strict"; import { serves, next } from "./published.mjs";
const m = { url: "u", codes: { url: "c" }, base: { reader: 4, date: "2026-12-01", through: "2026-12-30" } }, first = "20261120";
test("a new machine, and one whose pack an older reader made, begin from the published pack", () => { assert.ok(serves(m, { base: null, reader: 4, first })); assert.ok(serves(m, { base: { reader: 2, through: "2026-12-31" }, reader: 4, first })); });
test("a machine as far on as the published pack keeps its own", () => assert.equal(serves(m, { base: { reader: 4, through: "2026-12-31" }, reader: 4, first }), false));
test("not where the days after it are gone, a newer reader is here, or it is no dated pack", () => { assert.equal(serves(m, { base: null, reader: 4, first: "20270101" }), false); assert.ok(serves(m, { base: null, reader: 4, first: "20261231" })); assert.equal(serves(m, { base: null, reader: 5, first }), false); assert.equal(serves({ url: "u", snapshot: "2026-10-01" }, { base: null, reader: 4, first }), false); });
test("the day after the last of a year", () => assert.equal(next("2026-12-31"), "2027-01-01"));
