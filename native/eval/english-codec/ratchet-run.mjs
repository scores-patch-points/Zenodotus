// eval/english-codec/ratchet-run.mjs — penelope's ignorance ratchet against the chat of ONE checkout: starts that checkout's chat server on
// a spare port with a log of its own (nothing is written to the owner's pharos), runs the ratchet, stops the server. No embedding service is
// asked (OLLAMA_URL points nowhere), in either checkout.
//   node native/eval/english-codec/ratchet-run.mjs --repo=<checkout> --port=<n> --ratchet=<penelope/eval/ignorance-run.mjs> [--janus=…] [--pharos=…]
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const REPO = path.resolve(arg("repo")), PORT = arg("port"), RATCHET = path.resolve(arg("ratchet"));
const logs = fs.mkdtempSync(path.join(os.tmpdir(), "ratchet-pharos-"));
const env = { ...process.env, PORT, CHAT: `http://127.0.0.1:${PORT}`, CHAT_PHAROS_DIR: path.join(logs, "chat"), PHAROS: path.join(logs, "read"), PHAROS_CHATTER: path.join(logs, "chatter"), OLLAMA_URL: "http://127.0.0.1:1",
  JANUS_HOME: path.resolve(arg("janus", path.join(REPO, "..", "janus"))), PHAROS_HOME: path.resolve(arg("pharos", path.join(REPO, "..", "pharos"))) };
const server = spawn(process.execPath, [path.join(REPO, "..", "the-fold", "chat", "server.mjs")], { env, stdio: ["ignore", "pipe", "pipe"] });
let out = ""; server.stdout.on("data", (d) => { out += d; }); server.stderr.on("data", (d) => { out += d; });
try {
  for (let i = 0; !/chat on http/.test(out); i++) { if (server.exitCode !== null || i > 600) throw new Error(`the chat did not start:\n${out.slice(-1500)}`); await new Promise((ok) => setTimeout(ok, 1000)); }
  console.log(out.trim().split("\n").filter((l) => /chat on|not mounted|unavailable/.test(l)).join("\n"));
  await new Promise((ok, no) => { const r = spawn(process.execPath, [RATCHET], { env, stdio: "inherit" }); r.on("exit", (c) => (c ? no(new Error(`ratchet exited ${c}`)) : ok())); });
} finally { server.kill(); fs.rmSync(logs, { recursive: true, force: true }); }
