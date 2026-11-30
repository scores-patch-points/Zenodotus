# Suffusing the system with the cube — and what to build

*2026-11-30. The principle from THE-CUBE-AND-THE-CODECS.md, applied to every organ.*

## The principle, in one line
**Every organ speaks *station*.** The cube is the unit; the codec is the instrument; the station is the record; the function is the for-whom; the DMD computes the ground; the byte is the evidence; the falsifier is the challenge.

## One shape everywhere
```
read(bytes, codec)        -> stations[]
station = { phasepost, level, function, dmd, ground,
            sign, sign_type, object, interpretant,
            evidence, falsifier, stage }
reason(stations)          -> judgments (EVA on stations)
record(stations, judgments) -> log entries (REC)
translate(srcStations, targetCodec) -> target bytes + alignments + gaps
audit(log)                -> replay, hash-verify, falsifier check
```

## Suffuse each organ
| Organ | Today | Suffused |
|---|---|---|
| **khora** (perceive) | text -> marks/rows | text -> **stations** (cube coords, byte spans, function) |
| **janus** (reason) | links/geometry | composes **stations** across codecs/levels; geometry over stations |
| **penelope** (record/judge) | EVA/derivation | judges **stations**; records station series; the mouth speaks the station |
| **the fold** (surface) | reading/research | displays stations, DMD grounds, translations, falsifiers |
| **pharos** (log) | entries | **station entries** with cube coords; replay = audit |
| **zenodotus** (corpus/priors) | sources | codec registry + evidence + falsifier sources |

## What we need to build (ordered)
- **P0 — Station@1 + address service + cube validation.** One record type; every span `path/text@h#bSTART-END` + sha256; refuse any phasepost not in the 27 (`cube.js`). This is the spine.
- **P1 — Codec interface + registry.** `decode(bytes, codec)` / `encode(stations, codec)`; each codec carries stage · region · domain · time; loaded on demand; typed gap when no codec fits. Sanskrit splits into `san-vedic/epic/classical/later`; English into domain/time variants.
- **P2 — DMD engine.** Perturb the candidate ground; measure Δfunction against a shuffled null; return the computed ground per station. One implementation, called by every judge.
- **P3 — Translation pipeline.** decode -> align (phasepost, level, role) -> encode; unmatched = typed gaps; emit the translation record (source bytes, target bytes, alignments, gaps, evidence, falsifiers).
- **P4 — Pharos station log + audit.** Every station, judgment, and translation is woven with cube coords; replay re-reads the bytes, re-checks the hashes, and re-tests the falsifiers.
- **P5 — Dashboard as a view over the log.** Not hand-built JSON: query the log for coverage, grounds, translations, contests.

## The laws (the discipline that keeps it from drifting)
1. **The cube is fixed; codecs are data.** The 27 positions are code; every grammar is a registered instrument.
2. **Every span is bytes + hash.** No quote without a re-readable range.
3. **Every station has a function and a DMD.** Ground is computed, never declared.
4. **Unmatched is a typed gap.** Never a silent drop.
5. **Every placement carries its falsifier.** The cube is falsifiable, not dogmatic.
6. **Nothing off-log.** The log is the memory; the audit is a replay.

## The first slice (prove the shape on the smallest honest case)
One station — **CON·Figure @ clause** — in **san vs eng**:
decode a Sanskrit clause to a station (byte-addressed) -> run the DMD for the function "role" -> encode English from the aligned station -> write the station + translation to the pharos log -> render it on the dashboard.
If that loop holds, every other station, codec, and translation is the same loop at another address.
