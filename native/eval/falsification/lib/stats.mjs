// lib/stats.mjs — small, dependency-free statistics. Seeded; nothing here knows about cells.
import crypto from "node:crypto";
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
export const foldOf = (key, k = 5) => parseInt(crypto.createHash("sha256").update(key).digest("hex").slice(0, 8), 16) % k;
export const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
export function quantile(a, q) { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); }
export function wilson(k, n, z = 1.96) { if (!n) return [NaN, NaN]; const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - h) / d, (c + h) / d]; }
export function logsumexp(a) { let m = -Infinity; for (const x of a) if (x > m) m = x; if (m === -Infinity) return m; let s = 0; for (const x of a) s += Math.exp(x - m); return m + Math.log(s); }
/** AUC (Mann-Whitney, ties averaged). `idx` = indices into scores/pos. Returns NaN if a class is empty. */
export function auc(scores, pos, idx) {
  const n = idx.length; const ord = idx.slice().sort((a, b) => scores[a] - scores[b]);
  let np = 0, rankSum = 0, i = 0;
  while (i < n) { let j = i; while (j + 1 < n && scores[ord[j + 1]] === scores[ord[i]]) j++; const r = (i + j) / 2 + 1; for (let t = i; t <= j; t++) if (pos[ord[t]]) { np++; rankSum += r; } i = j + 1; }
  const nn = n - np; if (!np || !nn) return NaN; return (rankSum - np * (np + 1) / 2) / (np * nn);
}
/** Cohen's kappa for two binary vectors (counts form). Returns NaN when undefined. */
export function kappa2x2(a, b, c, d) { const n = a + b + c + d; if (!n) return NaN; const po = (a + d) / n; const pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n); if (pe === 1) return NaN; return (po - pe) / (1 - pe); }
export function kappaBin(x, y, idx) { let a = 0, b = 0, c = 0, d = 0; for (const i of idx) { if (x[i] && y[i]) a++; else if (x[i]) b++; else if (y[i]) c++; else d++; } return kappa2x2(a, b, c, d); }
export function entropy(counts) { const n = counts.reduce((s, x) => s + x, 0); let h = 0; for (const c of counts) if (c) h -= (c / n) * Math.log(c / n); return h; }
export function nmi(x, y) { const joint = new Map(), cx = new Map(), cy = new Map(); const n = x.length; for (let i = 0; i < n; i++) { const k = x[i] + "|" + y[i]; joint.set(k, (joint.get(k) || 0) + 1); cx.set(x[i], (cx.get(x[i]) || 0) + 1); cy.set(y[i], (cy.get(y[i]) || 0) + 1); } const hx = entropy([...cx.values()]), hy = entropy([...cy.values()]), hxy = entropy([...joint.values()]); const mi = hx + hy - hxy; const den = Math.sqrt(hx * hy); return den ? mi / den : NaN; }
export function ari(x, y) { const n = x.length; const joint = new Map(), cx = new Map(), cy = new Map(); for (let i = 0; i < n; i++) { const k = x[i] + "|" + y[i]; joint.set(k, (joint.get(k) || 0) + 1); cx.set(x[i], (cx.get(x[i]) || 0) + 1); cy.set(y[i], (cy.get(y[i]) || 0) + 1); } const c2 = (m) => m * (m - 1) / 2; let sj = 0, sx = 0, sy = 0; for (const v of joint.values()) sj += c2(v); for (const v of cx.values()) sx += c2(v); for (const v of cy.values()) sy += c2(v); const exp = sx * sy / c2(n), mx = (sx + sy) / 2; return mx === exp ? NaN : (sj - exp) / (mx - exp); }
export function bhAdjust(p) { const n = p.length; const o = p.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const q = new Array(n); let prev = 1; for (let r = n - 1; r >= 0; r--) { const v = Math.min(prev, o[r][0] * n / (r + 1)); q[o[r][1]] = v; prev = v; } return q; }
/** group indices by key */
export function groupBy(n, keyOf) { const m = new Map(); for (let i = 0; i < n; i++) { const k = keyOf(i); if (!m.has(k)) m.set(k, []); m.get(k).push(i); } return m; }
/** bootstrap resampling of documents: returns a function producing an index list (clauses of resampled docs). */
export function docBootstrapper(docOf, subset, seed) { const g = groupBy(subset.length, (i) => docOf(subset[i])); const docs = [...g.values()].map((v) => v.map((i) => subset[i])); const r = rng(seed); return () => { const out = []; for (let t = 0; t < docs.length; t++) { const d = docs[Math.floor(r() * docs.length)]; for (const i of d) out.push(i); } return out; }; }
export const fmt = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? "NA" : (+x).toFixed(d);
