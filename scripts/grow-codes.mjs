// the codes of every UD parser held on this machine (the priors folder and the codec cache)
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export function priorFiles(cache) {
  const dirs = [process.env.KHORA_PRIORS_DIR, cache, path.join(os.homedir(), ".fold", "ud-codecs")].filter(Boolean);
  const codes = new Set();
  for (const d of dirs) { try { for (const f of fs.readdirSync(d)) { const m = f.match(/^ud-parser-([a-z]{3})-.*\.json\.gz$/); if (m) codes.add(m[1]); } } catch { /* an absent folder holds none */ } }  // regex-ok: a file name
  return [...codes].sort();
}
