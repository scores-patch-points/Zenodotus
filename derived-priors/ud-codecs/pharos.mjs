// pharos.mjs — every act on a codec (fetching its sources, converting, training, measuring) is written to pharos through pharos's own gate:
// the repo must pass the gate before it acts (ONE-DOOR, PRIMED, RULES-CURRENT, WRITES-TO-PHAROS) and records each act after doing it and
// before returning it (gate.record: WRITES-TO-PHAROS, FULL-CAPACITY). There is no off switch here.
// Where pharos is, in the order native/the-fold/pharos-gate.mjs uses: PHAROS_HOME, ../pharos, ./pharos, ~/Documents/pharos.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export async function openCodecPharos({ writer = "zenodotus" } = {}) {
  const tried = (process.env.PHAROS_HOME ? [process.env.PHAROS_HOME] : [path.join(ROOT, "..", "pharos"), path.join(ROOT, "pharos"), path.join(os.homedir(), "Documents", "pharos")]).map((p) => path.resolve(p));
  const home = tried.find((p) => fs.existsSync(path.join(p, "lib", "gate.mjs")));
  if (!home) throw new Error(`refused: pharos was not found (looked for lib/gate.mjs in ${tried.join(" | ")}). Nothing is done off the record.`);
  const gate = await import(pathToFileURL(path.join(home, "lib", "gate.mjs")).href);
  const verdict = gate.gate(ROOT, { writer });
  if (!verdict.ok) throw new Error(`refused by pharos' gate:\n${verdict.failures.map((f) => `  - ${f.rule}: ${f.why}`).join("\n")}`);
  return {
    home, rules: verdict.rules,
    /** one act, written before its result is used; throws (and so refuses the act) if the entry cannot be written */
    act({ door, addr, body, capacities }) {
      const entry = gate.record(ROOT, { door, addr, body, capacities: { available: capacities, used: capacities }, writer });
      console.log(`pharos: recorded ${addr} (${String(entry?.id ?? "").slice(0, 12)})`);
      return entry;
    },
  };
}
