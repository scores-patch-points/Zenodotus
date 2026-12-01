// blind/extract.mjs <transcript.jsonl> <out.json> — pulls the final JSON array from a placer's transcript and counts its tool calls (independence check).
import fs from "node:fs";
const [inp, outp] = process.argv.slice(2); let lastText = "", tools = 0, assistantMsgs = 0;
for (const line of fs.readFileSync(inp, "utf8").split("\n")) { if (!line.trim()) continue; let o; try { o = JSON.parse(line); } catch { continue; } const m = o.message || o; if (m?.role !== "assistant") continue; assistantMsgs++; const c = Array.isArray(m.content) ? m.content : [{ type: "text", text: String(m.content ?? "") }]; for (const b of c) { if (b.type === "tool_use" && b.name !== "SubagentHandback") tools++; if (b.type === "tool_use" && b.name === "SubagentHandback") lastText = Object.values(b.input).map(String).join("\n"); if (b.type === "text" && b.text?.trim()) lastText = b.text; } }
const a = lastText.indexOf("["), b = lastText.lastIndexOf("]"); const arr = JSON.parse(lastText.slice(a, b + 1));
fs.writeFileSync(outp, JSON.stringify({ toolCalls: tools, assistantMessages: assistantMsgs, rows: arr.length, answers: arr })); console.log(outp, "rows", arr.length, "toolCalls", tools);
