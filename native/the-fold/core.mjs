// core — THE DECLARATION IS WHAT THE SYSTEM STANDS ON. (owner 2026-12-07: "making udhr unremovable and core to our ability to do anything and also wired in as our ethos")
// The Universal Declaration of Human Rights, in all 516 editions frozen by scripts/udhr-core (UDHRCoreEditionSet@1), is read byte for byte and its fingerprint
// compared with the one pinned HERE. Every door that reads, records or replies calls assertCore() first. One file missing or one byte changed: refusal.
// There is no switch that turns this off: KHORA_NO_PHAROS_GATE does not reach it. FOLD_CORE_DIR may say WHERE the editions are; the content must still be these.
// WHAT THIS IS AND IS NOT: it stops accident, drift, a stripped checkout and an agent that deletes or edits the text. It is code, so whoever may edit this
// repository can edit this file; a change here shows in review and moves the fingerprint every record carries. A browser page cannot read the files: gap.
const IS_NODE = typeof process !== "undefined" && !!process.versions?.node;
const N = IS_NODE ? { fs: (await import("node:fs")).default, path: (await import("node:path")).default, url: await import("node:url"), crypto: (await import("node:crypto")).default } : null;

export const CORE_ROOT = "347f9e678d82bc63b17a692bc3b5e8e0";   // sha256 over "file\0sha256" of every edition, first 32 hex digits
export const CORE_COUNT = 516;

const here = () => N.path.dirname(N.url.fileURLToPath(import.meta.url));
export const coreDir = () => process.env.FOLD_CORE_DIR || N.path.resolve(here(), "../../06-government-legal/un-udhr");

export class CoreError extends Error {
  constructor(why) { super(`refused: the Universal Declaration of Human Rights is not here as it was pinned (${why}). Nothing reads, records or replies without it. Looked in: ${coreDir()}`); this.name = "CoreError"; this.code = "CORE_ABSENT"; }
}

const verdicts = new Map();
/** assertCore() -> { root, editions, text(file) } or throws CoreError. Verified once per place per process. */
export function assertCore() {
  if (!IS_NODE) return { root: null, gap: "core_unverified_in_a_page" };
  const dir = coreDir();
  if (!verdicts.has(dir)) {
    let verdict;
    try {
      const files = N.fs.readdirSync(dir).filter((f) => f.startsWith("udhr-") && f.endsWith(".txt")).sort();
      if (files.length !== CORE_COUNT) throw new CoreError(`${files.length} editions, ${CORE_COUNT} pinned`);
      const root = N.crypto.createHash("sha256").update(files.map((f) => `${f}\0${N.crypto.createHash("sha256").update(N.fs.readFileSync(N.path.join(dir, f))).digest("hex")}`).join("\n")).digest("hex").slice(0, 32);
      if (root !== CORE_ROOT) throw new CoreError(`fingerprint ${root}, pinned ${CORE_ROOT}`);
      verdict = { ok: true, value: Object.freeze({ root, editions: files.length, text: (file) => N.fs.readFileSync(N.path.join(dir, file), "utf8") }) };
    } catch (e) { verdict = { ok: false, error: e instanceof CoreError ? e : new CoreError(String(e?.message ?? e).slice(0, 160)) }; }
    verdicts.set(dir, verdict);
  }
  const v = verdicts.get(dir);
  if (!v.ok) throw v.error;
  return v.value;
}
