// the-fold/where.mjs — WHERE THE READER'S THINGS ARE, in one command: `node native/the-fold/where.mjs [name ...]`. Prints each home (priors, feature tables), how it was chosen, whether it holds anything, and, for any
// name given, whether it is held or REFUSED by name (the refusal also lands in the pharos chatter, as any refusal does). Exit 1 when a need is missing, so a script or CI can stop on it.
import { homesReport, needPrior } from "./prior-source.mjs";
await import("./pharos-gate.mjs").catch(() => null);   // registers the log sink, so a refusal here is in the log too
const r = homesReport(); console.log(JSON.stringify(r, null, 2)); let bad = 0;
for (const n of process.argv.slice(2)) { try { needPrior(n); console.log(`held: ${n}`); } catch (e) { bad++; console.log(`REFUSED: ${e.message}`); } }
process.exit(bad || !r.priors?.held ? 1 : 0);
