# Ingest-output contract

The ingest is **three tiers, each with its own output and its own gate**. Tier 0 alone satisfies “corpus unchanged,” but not “the engine can answer.” No tier may run another tier’s work in advance: Tier 1 is gated on a bounded shard; Tier 2 waits for Tier 1 to be stable.

## Tier 0 — SOURCE (provenance)

**What it is:** one entry per document asserting existence/identity; **no content**. Writes a `source` entry (`NUL·Figure`, addr `doc:<sha256>`):

```json
{ "path": "...", "sha256": "...", "bytes": 0, "title": null, "author": null,
  "source": null, "url": null, "retrieved": null, "language": null,
  "script": null, "license": null, "license_tier": null,
  "dedupe_group": null, "read_state": "unread", "gap": [] }
```

**Invariants**
- corpus untouched — no text copied;
- **idempotent by sha256** — a re-run writes 0 new entries;
- deterministic.

**Gate**
- entries == manifest (16,953);
- re-run writes 0 new;
- every entry carries `sha256` + `language` (or a typed `gap`).

Status: runnable now for all 16,953 documents.

## Tier 1 — READ (effect on beliefs) — *this is what the engine needs*

**What it is:** the codec reads each **readable** document into rows; the fold builds referents; frames and facts are written to pharos **addressed to the corpus bytes**; unreadable documents are typed gaps.

Per document:
- **rows** `{ form, lemma, upos, feats, head, deprel, kāraka, span{chars,bytes} }` + sentence/section bounds;
- **referents** doc-scoped `{ ref_id, kind, forms, mentions[{order,span,address}] }`;
- **frames** `{ kriya, voice, polarity, roles[{karaka, span, names}], time }` where **`time` is a resolved date referent** (the Tolstoy fix — not a stray clause);
- **facts** `{ s, rel, o, role, span, address, giver }`.

**Invariants**
- text **not copied** — spans address it; `quote(address)` reconstructs;
- **typed gaps** for no-codec / no-prior and contested roles;
- idempotent — re-fold writes 0 new;
- versioned by `(corpus_commit, codec, prior, fold_round)`.

**Gate (must pass before scaling)** — on **one bounded shard** measure:
1. bytes/word;
2. read rate;
3. `time`-referents resolved correctly;
4. gaps counted with codes;
5. the **held-out ratchet** answers *from addressed evidence via the door*.

“Readable” = its language has a codec/prior and the gate places it; **do not read gaps as English.** The honest split is **12,358 readable / 314.8M words** vs **4,595 gap / 58.1M words** — the gaps stay gaps.

## Tier 2 — ACTIVATION (learned efficiency)

**What it is:** byte trails from model/priors back into the corpus; lexicon tiers (dictionary → corpus lexicon → pharos → recall); sameness candidates (janus nominate); `falsify-corpus-memory`.

**Writes:** activation entries, lexicon entries, sameness-candidate entries, falsifier results — each with address + giver.

**Gate**
- priors **beat their null on held-out** (logloss / Brier);
- falsifiers pass;
- second run writes **0 new bytes** (efficiency measured).

## Cross-cutting (all tiers)

- Determinism / versioning keys.
- **Held-out + stratification fixed before any read.**
- Corpus unchanged at every tier.
- **Typed gaps are first-class** — never English by default, never silently dropped.
- Every tier is idempotent.

## Go / no-go

1. **Run Tier 0 now** (all documents).
2. **One bounded read shard**; verify the Tier-1 gate (rows, frames, referents, `time`, gaps, bytes/word, ratchet).
3. Only then **scale Tier 1**.
4. **Tier 2 after the read is stable.**

**Do not run the full read before the shard gate passes.**
