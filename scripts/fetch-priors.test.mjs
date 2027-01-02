// fetch-priors.test.mjs: the one command that installs the reader's priors. Every asset here is built by the test; nothing is
// downloaded and no real prior is needed. Run: node --test scripts/fetch-priors.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { installPriors, loadManifest, checkManifest, parseArgs, targetDir, safePath, PriorsRefusal, REPO_ROOT, COMMAND } from "./fetch-priors.mjs";

const SCRIPT = path.join(REPO_ROOT, "scripts", "fetch-priors.mjs");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const tmp = (name = "priors-") => fs.mkdtempSync(path.join(os.tmpdir(), name));

// a minimal ustar writer
function entry(name, body, type = "0") {
  const h = Buffer.alloc(512);
  h.write(name, 0, 100, "utf8"); h.write("0000644\0", 100); h.write("0000000\0", 108); h.write("0000000\0", 116);
  h.write(body.length.toString(8).padStart(11, "0") + "\0", 124); h.write("00000000000\0", 136);
  h.fill(32, 148, 156); h.write(type, 156); h.write("ustar\0", 257); h.write("00", 263);
  let sum = 0; for (const x of h) sum += x;
  h.write(sum.toString(8).padStart(6, "0") + "\0 ", 148);
  return Buffer.concat([h, body, Buffer.alloc((512 - (body.length % 512)) % 512)]);
}
const tarGz = (entries) => zlib.gzipSync(Buffer.concat([...entries.map(([n, b, t]) => entry(n, Buffer.from(b), t)), Buffer.alloc(1024)]));

const CORE = { "pos-eng.json": '{"schema":"POSPrior@1"}', "lang/en.json": "x".repeat(1500), "empty.json": "" };
const REST = { "pos-fra.json": "fra" };
/** a folder of assets and its manifest; `tamper` changes what the core archive holds without changing the file rows */
function release({ core = CORE, rest = REST, tamper = null } = {}) {
  const from = tmp("assets-"), files = [], assets = [];
  for (const [set, held] of [["core", core], ["rest", rest]]) {
    const name = `priors-v1-${set}.tar.gz`;
    const entries = Object.entries(held);
    const body = tarGz(tamper && set === "core" ? tamper(entries) : entries);
    fs.writeFileSync(path.join(from, name), body);
    assets.push({ name, set, sha256: sha(body), bytes: body.length });
    for (const [p, b] of entries) files.push({ path: p, sha256: sha(Buffer.from(b)), bytes: Buffer.byteLength(b), asset: name, licence: "test", giver: "test" });
  }
  return { from, manifest: { schema: "PriorsRelease@1", release: { repo: "scores-patch-points/Zenodotus", tag: "priors-v1" }, assets, files } };
}
const listing = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).sort() : []);
const refused = (code) => (e) => e instanceof PriorsRefusal && e.code === code;

test("installs the core set only; --all installs the rest; a second run changes nothing", async () => {
  const { from, manifest } = release(), dir = path.join(tmp(), "priors");
  const r = await installPriors({ from, manifest, dir });
  assert.equal(r.installed, 3);
  assert.deepEqual(listing(dir), ["empty.json", "lang", "lang/en.json", "pos-eng.json"]);
  assert.equal(fs.readFileSync(path.join(dir, "lang/en.json"), "utf8"), CORE["lang/en.json"]);
  const all = await installPriors({ from, manifest, dir, all: true });
  assert.deepEqual([all.installed, all.unchanged], [1, 3]);
  const again = await installPriors({ from, manifest, dir, all: true });
  assert.deepEqual([again.installed, again.unchanged, again.replaced], [0, 4, 0]);
});

test("a differing file is never replaced without --overwrite, and nothing else is written either", async () => {
  const { from, manifest } = release(), dir = tmp();
  fs.writeFileSync(path.join(dir, "pos-eng.json"), "mine");
  fs.writeFileSync(path.join(dir, "unrelated.json"), "keep");
  await assert.rejects(installPriors({ from, manifest, dir }), refused("priors_would_overwrite"));
  assert.deepEqual(listing(dir), ["pos-eng.json", "unrelated.json"]);
  assert.equal(fs.readFileSync(path.join(dir, "pos-eng.json"), "utf8"), "mine");
  const r = await installPriors({ from, manifest, dir, overwrite: true });
  assert.deepEqual([r.installed, r.replaced], [2, 1]);
  assert.equal(fs.readFileSync(path.join(dir, "pos-eng.json"), "utf8"), CORE["pos-eng.json"]);
  assert.equal(fs.readFileSync(path.join(dir, "unrelated.json"), "utf8"), "keep");
});

test("--overwrite replaces a symlink itself, never what it points at", async () => {
  const { from, manifest } = release(), dir = tmp(), outside = path.join(tmp(), "outside.json");
  fs.writeFileSync(outside, "outside");
  fs.symlinkSync(outside, path.join(dir, "pos-eng.json"));
  await assert.rejects(installPriors({ from, manifest, dir }), refused("priors_would_overwrite"));
  await installPriors({ from, manifest, dir, overwrite: true });
  assert.equal(fs.readFileSync(outside, "utf8"), "outside");
  assert.equal(fs.lstatSync(path.join(dir, "pos-eng.json")).isSymbolicLink(), false);
});

test("an asset whose sha256 is not the pinned one is refused and nothing is installed", async () => {
  const { from, manifest } = release(), dir = path.join(tmp(), "priors");
  manifest.assets[0].sha256 = "0".repeat(64);
  await assert.rejects(installPriors({ from, manifest, dir }), refused("priors_asset_mismatch"));
  assert.deepEqual(listing(dir), []);
});

test("a file inside a good asset that differs from its row is refused", async () => {
  const { from, manifest } = release(), dir = tmp();
  manifest.files.find((f) => f.path === "lang/en.json").sha256 = "1".repeat(64);
  await assert.rejects(installPriors({ from, manifest, dir }), refused("priors_file_mismatch"));
  assert.deepEqual(listing(dir), [], "the files that did pass are not installed, and the staging folder is gone");
});

test("a mismatch in the second asset leaves the first one uninstalled too", async () => {
  const { from, manifest } = release(), dir = tmp();
  manifest.files.find((f) => f.path === "pos-fra.json").sha256 = "2".repeat(64);
  await assert.rejects(installPriors({ from, manifest, dir, all: true }), refused("priors_file_mismatch"));
  assert.deepEqual(listing(dir), []);
});

for (const [what, tamper, code] of [
  ["an entry the manifest does not list", (e) => [...e, ["extra.json", "x"]], "priors_file_unlisted"],
  ["a path that climbs out of the folder", (e) => [["../escape.json", "x"], ...e], "priors_file_unlisted"],
  ["a listed file that is missing", (e) => e.slice(1), "priors_file_missing"],
  ["a file held twice", (e) => [...e, e[0]], "priors_archive_invalid"],
  ["a symbolic link", (e) => [["pos-eng.json", "", "2"], ...e], "priors_archive_invalid"],
]) test(`an archive with ${what} is refused`, async () => {
  const { from, manifest } = release({ tamper }), dir = path.join(tmp(), "a", "priors");
  await assert.rejects(installPriors({ from, manifest, dir }), refused(code));
  assert.deepEqual(listing(dir), []);
  assert.equal(fs.existsSync(path.join(dir, "..", "escape.json")), false);
});

test("a truncated archive and a missing asset are typed refusals", async () => {
  const { from, manifest } = release(), name = manifest.assets[0].name, file = path.join(from, name);
  const cut = zlib.gzipSync(zlib.gunzipSync(fs.readFileSync(file)).subarray(0, 700));
  fs.writeFileSync(file, cut); Object.assign(manifest.assets[0], { sha256: sha(cut), bytes: cut.length });
  await assert.rejects(installPriors({ from, manifest, dir: tmp() }), refused("priors_archive_invalid"));
  fs.rmSync(file);
  await assert.rejects(installPriors({ from, manifest, dir: tmp() }), refused("priors_asset_missing"));
});

test("a manifest naming an unsafe path is refused before anything is opened", () => {
  for (const p of ["/etc/x", "../x", "a/../x", "a//b", "a\\b", "", "./x"]) assert.equal(safePath(p), false, p);
  const { manifest } = release();
  manifest.files[0].path = "../x";
  assert.throws(() => checkManifest(manifest), refused("priors_manifest_invalid"));
});

test("without --from the assets are downloaded from the priors-v1 release and verified the same way", async () => {
  const { from, manifest } = release(), dir = tmp(), asked = [];
  const fetchImpl = async (url) => { asked.push(url); return new Response(fs.readFileSync(path.join(from, url.split("/").pop()))); };
  const r = await installPriors({ manifest, dir, fetchImpl, all: true });
  assert.equal(r.installed, 4);
  assert.deepEqual(asked, ["core", "rest"].map((s) => `https://github.com/scores-patch-points/Zenodotus/releases/download/priors-v1/priors-v1-${s}.tar.gz`));
  assert.deepEqual(listing(dir), ["empty.json", "lang", "lang/en.json", "pos-eng.json", "pos-fra.json"], "no downloaded asset or staging folder is left");
  await assert.rejects(installPriors({ manifest, dir: tmp(), fetchImpl: async () => new Response("no", { status: 404 }) }), refused("priors_download_failed"));
  await assert.rejects(installPriors({ manifest, dir: tmp(), fetchImpl: async () => new Response("other bytes") }), refused("priors_asset_mismatch"));
});

test("the home is KHORA_PRIORS_DIR, else janus/priors beside the repo (where the reader's prior door reads)", () => {
  assert.equal(targetDir({ KHORA_PRIORS_DIR: "/x/y" }), path.resolve("/x/y"));
  assert.equal(targetDir({}, "/w/Zenodotus"), path.resolve("/w/janus/priors"));
});

test("arguments: --from, --all, --overwrite; anything else is refused", () => {
  assert.deepEqual(parseArgs(["--all", "--from", "d", "--overwrite"]), { all: true, overwrite: true, from: "d", help: false });
  assert.equal(parseArgs(["--from=e"]).from, "e");
  assert.throws(() => parseArgs(["--from"]), refused("priors_usage"));
  assert.throws(() => parseArgs(["--force"]), refused("priors_usage"));
});

test("the command: a refusal is typed on stderr with exit 2", () => {
  const empty = tmp(), dir = tmp();
  const r = spawnSync(process.execPath, [SCRIPT, "--from", empty], { env: { ...process.env, KHORA_PRIORS_DIR: dir }, encoding: "utf8" });
  assert.equal(r.status, 2, r.stderr);
  assert.ok(r.stderr.startsWith("refused: priors_asset_missing: "), r.stderr);
  assert.deepEqual(listing(dir), []);
});

test("the committed manifest is sound: a core set holding what holon.json needs, every row licensed", () => {
  const m = loadManifest();
  assert.equal(m.release.repo, "scores-patch-points/Zenodotus");
  assert.equal(m.release.tag, "priors-v1");
  assert.deepEqual([...new Set(m.assets.map((a) => a.set))].sort(), ["core", "rest"], "every asset is core or rest, and both exist");
  for (const a of m.assets) assert.ok(a.bytes < 1.9e9, a.name);
  for (const f of m.files) { assert.ok(f.licence && f.giver, `${f.path} has no licence or giver`); assert.ok(!f.licence.includes("-NC") && !f.licence.includes("-ND"), `${f.path}: ${f.licence}`); }
  const coreAssets = new Set(m.assets.filter((a) => a.set === "core").map((a) => a.name));
  const core = new Set(m.files.filter((f) => coreAssets.has(f.asset)).map((f) => f.path));
  const holon = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "holon.json"), "utf8"));
  for (const need of holon.needs.filter((n) => n.env === "KHORA_PRIORS_DIR")) for (const file of need.contains) assert.ok(core.has(file), `the core set lacks ${file}`);
});

test("the library says how the tables are fetched, and the reader, unprimed, says which setting holds them", () => {
  const holon = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "holon.json"), "utf8"));
  assert.ok(holon.needs.find((n) => n.env === "KHORA_PRIORS_DIR").how.includes(COMMAND), "holon.json needs[].how");
  // the reader's own refusal, from a process whose priors home is empty
  const door = pathToFileURL(path.join(REPO_ROOT, "native", "the-fold", "read-process.mjs")).href;
  const code = `const { readToWeft } = await import(${JSON.stringify(door)});
    try { readToWeft("Mary Shelley wrote Frankenstein in 1818. She was born in London, and her mother was Mary Wollstonecraft. ".repeat(3), { address: "t:1", language: "eng" }); console.log("READ"); }
    catch (e) { console.log(e.message); }`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { env: { ...process.env, KHORA_PRIORS_DIR: tmp(), KHORA_NO_PHAROS_GATE: "1", KHORA_ALLOW_DEGRADED: "" }, encoding: "utf8", timeout: 120000 });
  assert.ok(r.stdout.includes("khora read refused: the reader is not primed"), r.stdout + r.stderr);
  assert.ok(r.stdout.includes("Set KHORA_PRIORS_DIR"), r.stdout); // the reader stands on its own: it says what to set, and this library, whose command it is, says how to fetch them
});
