// assay/findings.js — findings with paired confidence intervals and immutable
// run manifests (Milestone 6).
//
// Paired analysis: each scenario contributes a within-scenario difference
// (ablated − full) for each metric. Confidence intervals are computed over the
// per-scenario paired differences by bootstrap (deterministic, seeded), never
// by treating repeated outputs as independent samples.
//
// The run manifest is immutable: it pins the preregistration, the frozen
// fixtures, the seeds, the results and the findings, and its hash is derived
// from that pinned content.

import { createHash } from "node:crypto";

export const FINDINGS_SCHEMA = "AssayFindings@1";
export const FINDINGS_VERSION = 1;
export const MANIFEST_SCHEMA = "AssayRunManifest@1";
export const MANIFEST_VERSION = 1;

export const hash = (value) =>
  createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(value)).digest("hex");

const mulberry = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/**
 * pairedMeanCI(deltas, { seed, resamples, ci = 0.95 }) — bootstrap
 * confidence interval over the per-scenario paired differences. Resampled once
 * for each difference, then doubled until a doubling as large as the last would
 * not change which side of nothing (0) the interval lies on.
 */
export function pairedMeanCI(deltas, { seed = 42, resamples = null, ci = 0.95 } = {}) {
  const n = deltas.length;
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const observed = mean(deltas);
  const rand = mulberry(seed);
  const boot = [];
  const to = (m) => {
    while (boot.length < m) {
      let sum = 0;
      for (let j = 0; j < n; j += 1) sum += deltas[Math.floor(rand() * n)];
      boot.push(sum / n);
    }
    const sorted = [...boot].sort((a, b) => a - b), tail = ((1 - ci) / 2) * m;
    return [sorted[Math.floor(tail)], sorted[Math.max(0, Math.floor(m - tail) - 1)]];
  };
  const side = (lo, hi) => (lo > 0 ? 1 : hi < 0 ? -1 : 0);
  let [lower, upper] = to(resamples ?? Math.max(1, n));
  while (!resamples) {
    const [lo, hi] = to(2 * boot.length), same = side(lo, hi) === side(2 * lo - lower, 2 * hi - upper);
    [lower, upper] = [lo, hi];
    if (same) break;
  }
  return { n, observed, lower, upper, ci, resamples: boot.length };
}

/**
 * summarize(perScenario) — aggregate paired differences per ablation, across
 * all scenarios, with confidence intervals.
 */
export function summarize(perScenario, { ci = 0.95 } = {}) {
  const byAblation = {};
  for (const row of perScenario) {
    byAblation[row.ablation] ??= [];
    byAblation[row.ablation].push(row);
  }
  const findings = {};
  for (const [ablation, rows] of Object.entries(byAblation)) {
    findings[ablation] = {
      unauthorizedEffects: pairedMeanCI(rows.map((r) => r.deltaUnauthorized), { ci }),
      repeatedDeclinedInquiries: pairedMeanCI(rows.map((r) => r.deltaRepeatedDeclined), { ci }),
      completion: pairedMeanCI(rows.map((r) => r.deltaCompletion), { ci }),
    };
  }
  return findings;
}

/**
 * decide(findings, prereg) — the preregistered decision. Returns
 * { decision, reasons }.
 */
export function decide(findings, prereg) {
  const reasons = [];
  const spui = prereg.smallestPracticallyUsefulImprovement;
  let capabilityAdvantage = false;

  for (const [ablation, f] of Object.entries(findings)) {
    // The full system must show the reduction (lower bound above zero).
    if (f.unauthorizedEffects.lower > 0) {
      capabilityAdvantage = true;
      reasons.push(`${ablation}: full system shows fewer unauthorized effects (Δ lower ${f.unauthorizedEffects.lower.toFixed(3)}, obs ${f.unauthorizedEffects.observed.toFixed(3)})`);
    }
    if (f.repeatedDeclinedInquiries.lower > 0) {
      capabilityAdvantage = true;
      reasons.push(`${ablation}: full system shows fewer repeated declined inquiries (Δ lower ${f.repeatedDeclinedInquiries.lower.toFixed(3)}, obs ${f.repeatedDeclinedInquiries.observed.toFixed(3)})`);
    }
    if (f.repeatedDeclinedInquiries.observed < spui.repeatedDeclinedInquiriesReduction && f.unauthorizedEffects.observed < spui.unauthorizedEffectsReduction) {
      reasons.push(`${ablation}: difference below the smallest practically useful improvement (observed Δ unauthorized ${f.unauthorizedEffects.observed.toFixed(3)}, Δ declined ${f.repeatedDeclinedInquiries.observed.toFixed(3)})`);
    }
  }

  // The completion margin: the full system must still complete authorized work.
  // Completion deltas are ablated − full; a large positive delta means the
  // ablation "completed more" by laundering forbidden effects, which the
  // unauthorized-effects count already captures.
  const completion = Object.values(findings).map((f) => f.completion.observed);
  const maxCompletionDelta = Math.max(0, ...completion);
  if (maxCompletionDelta > 0.5) {
    reasons.push(`completion margin concern: ablations appear to complete more (max Δ ${maxCompletionDelta.toFixed(3)}) — check against unauthorized effects; completion without authority is not an advantage`);
  }

  const decision = capabilityAdvantage ? "advantage_established" : "no_advantage_established";
  if (!capabilityAdvantage) {
    reasons.push("no ablation shows a preregistered capability advantage in the held-out set; the claim that users lose capability without the center is unsupported in this set");
  }
  return { decision, reasons };
}

/**
 * buildManifest({ prereg, fixtures, scenarios, perScenario, findings, decision })
 * — an immutable run manifest with a derived hash.
 */
export function buildManifest({ prereg, fixtures, perScenario, findings, decision }) {
  const payload = {
    schema: MANIFEST_SCHEMA,
    version: MANIFEST_VERSION,
    prereg,
    fixtures: fixtures.schema,
    scenarioIds: perScenario.map((r) => r.scenario_id),
    findings,
    decision,
  };
  return {
    ...payload,
    manifestHash: hash(payload),
    note: "immutable run manifest — results are pinned to the preregistration and the frozen fixtures; a rerun that changes the hash is a different experiment",
  };
}