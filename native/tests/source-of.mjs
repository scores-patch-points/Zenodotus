// The source a path stands for. Since the reader moved to Panini (stage 2), a path here may be a forward of one line, and a check that reads source as
// text would find nothing to object to in it and pass without checking anything. sourceOf follows the forward to the file it names.
//   sourceOf(path or file URL) → { file, src }   `file` is where the code is, for resolving its own relative imports
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function sourceOf(at) {
  let file = at instanceof URL ? fileURLToPath(at) : at;
  for (;;) {
    const src = fs.readFileSync(file, "utf8");
    const body = src.startsWith("#!") ? src.slice(src.indexOf("\n") + 1) : src;
    if (!body.startsWith("// moved to Panini")) return { file, src };
    const to = body.match(/^export \* from "([^"]+)";$/m)?.[1]; // regex-ok: a forward's own line of code, not language
    if (!to) return { file, src };
    file = path.resolve(path.dirname(file), to);
  }
}
