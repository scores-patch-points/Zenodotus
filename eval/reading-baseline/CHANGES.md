# Reading baseline changes (append-only; written by record.mjs)

## 2026-11-17: baseline recorded: English pronoun binding measured on 125 GUM documents (0.689 precision, 49.5% of answerable); the error diagnosis (69% of the wrong bindings are non-persons: the non-personal ruling is absent on this machine); per-language registers, autonym registry and the typed gaps pronoun_presence_no_register / _unmeasured / _no_nonpersonal_ruling
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/the-fold/language-grammar.js, native/the-fold/language-names.js, native/adapters/text/pronouns.js, native/adapters/text/pronoun-registers.js, native/adapters/text/pronoun-presence-chosen.js, native/adapters/text/clause-attach.js, native/adapters/text/non-personal.js

## 2026-11-17: added the non-personal-ruling gap to the canonical read; language names registry; status docs
files changed since the last record: (none)

## 2026-11-17: the generated language names data is now guarded too
files changed since the last record: native/the-fold/language-names.data.js

## 2026-11-18: the canonical English read applies the measured name ruling (name-prior.js, from UD English GUM train): precision 0.874 -> 0.911 at unchanged coverage on 66 unseen GUM documents (PREREG-ROUND14, NOVELS-RESULTS-ROUND14); read-core gains the namePersonhood hook, read-process passes it for English only
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/name-prior.js, native/adapters/text/name-prior/eng.json

## 2026-11-18: docs only: status note
files changed since the last record: (none)

## 2026-11-18: Greek and Sanskrit read their clauses through the case-marked (Chomsky) seam: 0 clauses became 64 (grc sample) and 48 (san sample) with null subjects recorded; the pronoun rung takes an optional roles input (case-read subject, co-argument rule), default off by the preregistered rule (PREREG-ROUND19, NOVELS-RESULTS-ROUND19); greek.mjs moved to adapters/text/greek-seam.js; frame-san.json ships in native/priors-shipped; grc and san registers carry their evaluation
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/pronouns.js, native/adapters/text/pronoun-registers.js, native/adapters/text/case-marked-clauses.js, native/adapters/text/greek-seam.js, native/the-fold/prior-source.mjs, native/adapters/text/pronoun-registers/grc.json, native/adapters/text/pronoun-registers/san.json, native/priors-shipped/frame-san.json

## 2026-11-18: docs only: the Greek register's share table moved out of the registers directory (the guard reads every json there as a register)
files changed since the last record: (none)

## 2026-11-18: docs and result files only
files changed since the last record: (none)

## 2026-11-18: one priors-home rule (prior-source.mjs: KHORA_PRIORS_DIR, janus beside the workspace, ~/Documents/janus/priors, vendored); pronoun-registers reads the same door; overcomeable non-personal ruling is the default in the read (pp.nonPersonalSoft ?? true); rung options priorGender, genderModel (surprise-weighted gender, experimental, off) and roles
files changed since the last record: native/the-fold/read-core.mjs, native/adapters/text/pronouns.js, native/adapters/text/pronoun-registers.js, native/the-fold/prior-source.mjs

## 2026-11-18: per-language competency profile on the entry (language-competency.js); English evaluation recorded with the soft ruling
files changed since the last record: native/the-fold/read-core.mjs, native/adapters/text/pronouns.js

## 2026-11-18: language-competency.js is reading-critical
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: Greek binds dropped (null) subjects by default (PREREG-ROUND21 / NOVELS-RESULTS-ROUND21: 0.551 precision at 43.3% coverage on 809 answerable gold dropped subjects, above the shuffled null; overt bindings unchanged); the competency profile states it
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/pronouns.js, native/adapters/text/case-marked-clauses.js, native/adapters/text/language-competency.js

## 2026-11-18: the user's 94% competency bar is declared in the competency profile (accuracy = precision x coverage on gold; gold-free cannot count); no language meets it
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: French binds on measured evidence: register from UD French-GSD, evaluation on CorefUD French-Democrat (0.547 precision at 36.8% coverage, 20% resolved correctly); Greek's bar measure pools overt and dropped subjects
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: tier pronouns: a measured register with an unvalidated clause reader (French)
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: pronoun-registers.js loads node:fs/os/path/url only under Node (as prior-source.mjs does), so the page's import graph reaches no node: specifier statically: this was the one failing test that kept CI red from 2026-11-04 (reading-pipeline.test.js, 'nothing in its import graph imports node: statically'). Behaviour under Node is unchanged; in a page registerFor returns null (the typed gap pronoun_presence_no_register). No metric changed.
files changed since the last record: native/adapters/text/pronoun-registers.js
## 2026-11-18: ONE DOOR: canonicalReaderOptions/canonicalDeclension/noteMissingRuling/assertPrimed factored out of readToWeft (same behaviour); reading.js::readDocument now reads with the same canonical options (it skipped pronoun, name and case-marked options before); an unprimed read throws under Node (allowDegraded opts out); native/reading.js and the door allowlist are reading-critical; native/tests/one-door.test.mjs holds the two doors equal. No metric changed: readToWeft output is identical.
files changed since the last record: native/reading.js, native/tests/door-allowlist.json, native/the-fold/read-process.mjs

## 2026-11-18: merge of the one-door and CI changes: baseline re-recorded over both (read-process.mjs, reading.js, pronoun-registers.js, door allowlist); no metric moved
files changed since the last record: (none)

## 2026-11-18: khora works only through pharos: pharos-gate.mjs and holon.json are reading-critical; readToWeft and reading.js::readDocument run pharos' gate, write one entry per read into pharos, and refuse a read that left an available capacity unused (allowDegraded marks it). No metric moved.
files changed since the last record: native/reading.js, native/the-fold/pharos-gate.mjs, holon.json, native/the-fold/read-process.mjs
## 2026-11-18: English answers every pronoun it finds (pronounsGuess, PRONOUN_GUESS_DIALS chosen on development data, confirmed on fresh LitBank fiction 0.518 -> 0.661 resolved correctly and GUM U 0.576 -> 0.730); the confident bindings are unchanged; the competency profile measures English by it (pooled 0.700)
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/pronoun-presence-chosen.js, native/adapters/text/language-competency.js

## 2026-11-18: docs: pooled English resolved 0.699
files changed since the last record: (none)

## 2026-11-18: round 24: competency measured by the official CorefUD scorer (the giver)
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: round 26: diagrammer giver constants in the competency profile
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-18: scholia moved to its own repo
files changed since the last record: (none)

## 2026-11-19: round 30: the referent rule in the competency profile
files changed since the last record: native/adapters/text/language-competency.js

## 2026-11-19: merge of rounds 24-30 over the pharos gate and the one-door refactor
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/pronoun-presence-chosen.js, native/adapters/text/language-competency.js

## 2026-11-19: merge: metrics from both sides; files re-recorded
files changed since the last record: (none)

## 2026-11-19: additive output only: read-core.mjs passes keepCandidates:true to the presence rung and keeps its candidate log as weft.pronounsCandidates (every candidate the rung scored per pronoun, with its activation, and what it chose). No binding changes: pronounsPresence is byte-identical before and after on 6 DEV documents (91 bindings, same refs, activations and margins). The GUM gold check (precision 0.689, coverage ~0.51) was NOT re-run; the change cannot move it because keepCandidates only records.
files changed since the last record: native/the-fold/read-core.mjs

## 2026-11-19: the held pronoun spectrum is now OPT-IN (readerOptions.pronounCandidates === true; off, the entry is byte-identical, which khora's pronoun-presence wiring tests require: they failed with an always-on field and pass with the opt-in). Same note as before otherwise: no binding changes, pronounsPresence identical on 6 DEV documents; the GUM gold check was not re-run.
files changed since the last record: native/the-fold/read-core.mjs

## 2026-11-22: wired speakers.js into the read as an opt-in (round-30 speaker/addressee kind admission); default read byte-identical
files changed since the last record: native/reading.js, native/the-fold/read-process.mjs, native/the-fold/read-core.mjs

## 2026-11-22: open the pronoun gender model from binary m/f to the open pro-form classes m/f/n/x (genderOf/evidence/priorGender); English received register is unchanged so the read is behavior-neutral
files changed since the last record: native/adapters/text/pronouns.js

## 2026-11-22: wire the gender-prior chain (corpus > wikidata > name table) as the canonical genderPrior
files changed since the last record: native/the-fold/read-process.mjs

## 2026-11-22: emit the pro-form agreement label (person/number/gender) on each pronoun binding and on the read's pronounsPresence/pronounsGuess; additive metadata, binding behavior unchanged
files changed since the last record: native/the-fold/read-core.mjs, native/adapters/text/pronouns.js

## 2026-11-23: fix reading-one.mjs isFile heuristic: a text containing / or a trailing .xyz was misdetected as a file path; now a string is a file only when it has no newline AND (exists on disk OR carries a path prefix OR a trailing extension)
files changed since the last record: (none)

## 2026-11-23: recordRead writes the full read to pharos (beings INS·Figure, kāraka edges SYN·Pattern, pronoun bindings CON·Figure) so the fold and surfaces read off the pharos, not the reader; recordRead stays sync (the pharos lib open/weave are sync)
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: being entry addr is the raw cast ref (not ref:ref:...), so the fold connects a being to its pronoun bindings
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: weaveFullRead also writes the gender prior (DEF·Figure) and the speaker/addressee beings (INS·Figure)
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: weaveFullRead also writes the containment part_of edges (SYN·Pattern) from nest-from-read, so the holarchy has a layering to climb
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: containment from the kāraka roles (kartṛ subject inside adhikaraṇa locus, both PROPN) replaces the raw-label nestFromRead
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: English aliases for the kārakas (KARAKA_EN); containment is pure kāraka (agent in locus), no PROPN/isPlaceType filter
files changed since the last record: (none)

## 2026-11-23: karaka-total: every parse row gets one Pāṇinian label from a closed set (total over the 37 UD v2 relations; marker child, voice, subtype, bare case as evidence) replacing two copies of a subtype-blind karakaOf wrapper in reading.js; reading-one.mjs adds entry.mereology (text-mereology.mjs: one source-addressed tree document>paragraph>sentence>phrase>token, kāraka frames, measured coverage). Measured 2026-11-23, exploratory, gate off, khora 99d1512 + this change: entry identical outside the kāraka labels on 3 Zenodotus texts x 30k chars (pronounsPresence, pronounsGuess, cast, edges, clauses unchanged; variety confidence 0.99 -> 0.80, same label); BASELINE metrics (pronoun gold) not affected, not re-run. Coverage on 5 texts x 20k chars (20,323 rows) and Douglass Narrative whole (47,555 rows): rows in tree 100%, aligned to source 100% (was 34% exact on CRLF), labelled 100% (was 27% non-null), non-ws chars read 100%; participants specific 95.8% / 95.3%. Coverage is not correctness: no kāraka gold yet.
files changed since the last record: native/reading.js, native/adapters/text/karaka-total.mjs, native/adapters/text/text-mereology.mjs

## 2026-11-23: reading in order: native/reading-in-order.mjs reads a text from its dependency trees in reading order (the reader's cut; the canonical parse per sentence on the performance cores; the whole folded as the trees arrive, text-mereology now an in-order builder). Codec made exact-faster: ud-parser feature index (template + value ids, verified tuples, nonzero weights) for parser and tagger, integer features mirroring features() template for template, compiled index cached under ~/.khora/compiled, dense rows and khora's English-parser model built only when used. Measured 2026-11-23 on War and Peace (3.29M chars, MacBook Air M3, 4 workers, mains power, exploratory): 9.1 s and 9.6 s whole book (canonical door: 1,751 s); trees identical to the string path (whole-book sha256 264f90615b09c6dc), whole identical to the committed mereology (09cc903184ba0d96: 915,802 nodes, 100,410 frames); BASELINE pronoun metrics not affected (rows unchanged), not re-run. Not yet in this read: cast, pronoun bindings, gender prior, polarity, containment, competency (typed gaps).
files changed since the last record: native/adapters/text/text-mereology.mjs, native/reading-in-order.mjs, native/reading-in-order.worker.mjs

## 2026-11-23: reading-in-order.mjs header: measured result restated (no code change)
files changed since the last record: native/reading-in-order.mjs

## 2026-11-23: proform-agreement, a new capacity written to pharos: a name's pro-form from the reflexives and possessives its own clause binds to it, read off the rows' FEATS (gender-from-corpus.js, the rows half; no pattern). Both doors carry it as entry.proforms (read-core.mjs) and the door weaves it per cast being as kind proform (pharos-gate.mjs); holon.json and capacitiesOf declare it. reading-in-order.mjs now writes its act to pharos like the door: refused up front without allowDegraded, else recorded degraded with what it leaves out (pos, morphology, punctuation, dotted, pronoun-binding, name-ruling, non-personal-ruling). Reading outputs otherwise unchanged (the parse path is untouched; fields are additive). Measured (War and Peace, in-order, exploratory, 2026-11-23, MacBook Air M3): the tally 127 ms of 9.3 s; main cast decided and right by inspection (Pierre m 245 of 278, Natasha f 164 of 188, Andrew m, Mary f, Nicholas m, Napoleon m, Countess f); Helene contested (f 6, m 1, p 0.12); 63 of 952 keys decided by the sign test at 0.05. Gold metrics not re-measured: nothing that binds pronouns changed.
files changed since the last record: native/the-fold/pharos-gate.mjs, holon.json, native/the-fold/read-core.mjs, native/reading-in-order.mjs

## 2026-11-23: The cast in the ordered read, off the trees (referents-in-order.mjs, no pattern): a name is a PROPN with its flat/compound PROPN parts; in reading order each mention joins the one being it can be (same form; a shorter form held whole; a longer form holding one of its names whole), else opens a new one; names side by side are split; a contested link never widens a being. Ground before the fold (possibility, context-free): a title is a POS-prior common noun or a word the reader writes lower case as a common noun 2+ times in the text. Each being carries every written form and the pro-forms its own clauses bind; its pro-form decided per being. Woven to pharos per being (kind referent). gender-from-corpus.js and referents-in-order.mjs join READING_FILES. Measured (War and Peace, exploratory, 2026-11-23, M3 Air, machine loaded): 1,832 beings from 23,714 name mentions, 2,263 links contested (9.5%); the fold 0.3-0.6 s; main cast one being each by inspection (Pierre 1,963, Prince Andrew 1,655, Natasha 1,209, Nicholas 647, Napoleon 621, Mary 186, Prince Vasili 215), with known errors: surnames shared in a family link to the last-read member (Rostov, Bolkonski), patronymic-only forms unlinked. Trees unchanged. Gold metrics not re-measured: no gold cast scored.
files changed since the last record: native/the-fold/pharos-gate.mjs, native/reading-in-order.mjs, native/adapters/text/referents-in-order.mjs, native/adapters/text/gender-from-corpus.js

## 2026-11-23: referents-in-order: a pro-form bound in a name's own clause (reflexive, possessive) points at that name's referent in mentionOf, so every form of the node, pronouns included, resolves to it. Additive; nothing else changed.
files changed since the last record: native/adapters/text/referents-in-order.mjs

## 2026-11-23: referents-in-order: a short form goes without doubt to the ONE being already called by exactly that name in an uncontested link (calledBy), else the last read, contested; each referent lists the names it is known by. War and Peace (exploratory, 2026-11-23, M3 Air, same parse): contested links 2,263 -> 440 of 23,714 name mentions (1.9%); Princess Mary 186 -> 635 mentions (bare Mary 496 no longer handed to Mary Ivanovna, Mary Abramovna, Mary Viktorovna by recency); Prince Andrew 1,765; the fold 480 ms.
files changed since the last record: native/adapters/text/referents-in-order.mjs
## 2026-11-23: kāraka edges carry the ARG as a referent (a token inside a cast mention is its being), not a lemma string
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: the case marker disambiguates the locus: 'to' is a recipient (sampradāna), 'from' a source (apādāna)
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: re-attach a recipient/source to the verb (climb one head past a noun the parser hung it on)
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: Merge origin/main (9522e00 kāraka edges carry the ARG as a referent; 4476101 the case marker disambiguates the locus, 'to' a recipient, 'from' a source; c061faf re-attach the recipient/source to the verb) into karaka-total. Only the baseline files conflicted (both sides re-recorded); metrics were identical on both sides. The merged reading is re-hashed here; the gate below must pass on the merged tree.
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: referents-in-order, second pass (in reading order, on the same trees): noun phrases are referents (an indefinite opens one; a definite or bare description returns to the last with the same head and number within the horizon; a possessed one is keyed by its possessor's referent); third-person pronouns no clause binds go to the most recent present being whose pro-form so far agrees (evidence leaning the other way excludes; never a co-argument; no evidence: he/she only a name, it a singular noun phrase, they a plural one), contested when not decided; identity ACROSS referents is a typed edge, never a merge (apposition, title, predicate, shared-name, same-head, possessor) and mergeBy(cast, types) is one perspective's collapse. Horizon = 90th percentile of the gaps between a name's consecutive mentions (declared HORIZON_PCT). War and Peace (exploratory, 2026-11-23, M3 Air, saved parse): participants in the six kāraka roles that are a referent 9.7% -> 70.0% (108,204 of 154,587: names 100%, nouns 100%, he/she/it/they 95.4%, I/you/we 0%); 38,507 pronouns bound across clauses, 64.6% contested; 41,663 noun-phrase referents; horizon 706 sentences; the fold 2.8 s. NOT measured against gold yet: precision of the pronoun bindings and noun-phrase chains is unknown until the CorefUD scorer runs (LitBank, GUM); known wrong title edges (the little princess - Mary, the countess - Bezukhova) stay edges, not merges. Not canonical: the door's cast is unchanged.
files changed since the last record: native/adapters/text/referents-in-order.mjs

## 2026-11-23: weaveReferents: every field written explicitly (pharos refuses an undefined value: a noun-phrase referent has no 'contested', which failed the War and Peace read at the weave); weaves every name, every description the text returns to (mentions > 1), and the identity edges except same-head (kind 'identity'). Test native/tests/weave-referents.test.mjs weaves a fixture cast into the test pharos. Reading unchanged.
files changed since the last record: native/the-fold/pharos-gate.mjs, native/reading-in-order.mjs

## 2026-11-23: weaveReferents writes its batch in ONE pharos weaveMany call (one P.weave per entry took about 8 minutes for War and Peace's ~20,000 entries). Same entries.
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-23: referents-in-order, pronoun salience for short texts: the subject is touched last, so it is the most salient name of its sentence; an optional genderOf(words) (the given-name table, name-gender/eng.json, an overcomeable prior that never counts as sure) is the first lean of a name with no pronoun evidence of its own; a pronoun bound with no evidence is recorded as an ASSUMPTION about that being (assumed), so a she taken to be Mina keeps a later he from being Mina. Needed by the chat (native/chat/thread.mjs): 'Mina gave Jonathan a book. She lives in the village.' then 'Who is she?' answered Jonathan before, Mina now (native/chat/thread.test.mjs asserts it). War and Peace, exploratory, 2026-11-23, saved parse, genderOf off: participants that are a referent 70.0% (108,204 of 154,587, unchanged), pronouns bound across clauses 38,507 (unchanged), contested 64.6% -> 64.3%: neutral on the book. No gold scored; not canonical.
files changed since the last record: native/adapters/text/referents-in-order.mjs

## 2026-11-24: chat reader mechanics 3 and 5 (branch reader-chat-register on c7e956b): native/adapters/text/recase.mjs + priors-shipped/truecase-eng.json (lowercase names: EWT dev/test recall 0.32/0.30 precision 0.75/0.71, invariance of proper nouns under lowercasing 29.5% -> 45.5%, EXPLORATORY) and native/adapters/text/language-gate.mjs + reading.js readerFor / rowsOfFor (per-message language, typed gaps no_codec and no_language, never English by default; codecs loaded from the priors home). Gate on UD PUD short sentences: right 76.0% (raw identifier 87.6%), wrong 0.7% (raw 1.0%); real SMS confident non-English labels 6% -> 0.56%. Details: eval/chat-register/RESULTS-READER.md. The English read of an already-capitalised message is unchanged.
files changed since the last record: native/reading.js, native/adapters/text/recase.mjs, native/adapters/text/language-gate.mjs, native/priors-shipped/truecase-eng.json

## 2026-11-24: language-gate.mjs: unknown words capitalised in mid-sentence are names, set aside by the English witness (a peer found 'Madame Defarge wrote a letter.' unread). Gold re-run: UD PUD short wrong 4 -> 5 of 603, VAL short 14 -> 15 of 1227, VAL any 10 -> 12 of 1400; real SMS English-via-words 13.0% -> 13.4%. EXPLORATORY; eval/chat-register/RESULTS-READER.md.
files changed since the last record: native/adapters/text/language-gate.mjs

## 2026-11-24: recase.mjs: the casing and given-name shelves apply only to text typed without capitals (any capital but I silences them; the notebook always applies). A peer found formal prose recased through the reader ('opera' -> 'Opera', the hunt test 'a work by someone' failing). Held out on EWT dev/test lowercased: recall 0.315/0.300 and precision 0.746/0.711 unchanged; false recases on cased text 1.0/0.5 -> 0.36/0.24 per 1000 words; invariance unchanged; real chat recased per 1000 in lowercase-typed SMS/CoSEM/IRC 14/4/3.4 -> 1.4/1.7/2.6. EXPLORATORY; eval/chat-register/RESULTS-READER.md.
files changed since the last record: native/adapters/text/recase.mjs

## 2026-11-24: recase.mjs: the notebook never copies a capital onto a lowercase word inside a noun phrase (a determiner before it, walking back over modifiers), and markRecased marks the changed row, not the first row wearing the same form. A peer found 'You are Captain Salt, a weathered pirate captain.' lost its appositive. Applying the guard to the shelves too cost 4-5 points of held-out recall, so it is the notebook's only; EWT dev/test recall 0.315/0.300 and precision 0.746/0.711 unchanged; invariance unchanged. EXPLORATORY; eval/chat-register/RESULTS-READER.md.
files changed since the last record: native/adapters/text/recase.mjs

## 2026-11-24: readerFor's gap gains two structured counts, readable and knownToEnglish (the chat owner asked: a one-word fragment is the thread's language, several words English does not know are a typed gap). No decision changes; the gate numbers in eval/chat-register/RESULTS-READER.md stand.
files changed since the last record: native/reading.js, native/adapters/text/language-gate.mjs

## 2026-11-24: recase.mjs: the notebook skips words the English prior knows as ordinary (Title Case and heading capitals are no names). A peer's Aristotle sample (EXPLORATORY, 196 sentences): reader recases 9 -> 4 -> 2 (the 2 left: a no-capital fragment, as designed; a link-markup artefact on a word the prior never met). EWT dev/test lowercased recall 0.315/0.300 and precision 0.746/0.711 unchanged; false recases on cased EWT 0.08/0.04 per 1000 words. eval/chat-register/RESULTS-READER.md.
files changed since the last record: native/adapters/text/recase.mjs

## 2026-11-24: pharos-gate.mjs: a read's entries are written in ONE bulk append (pharos weaveMany) and the kinds a write needs are found by ONE backward fold (pharos missingKinds), instead of one weave per entry, each building the whole view of the log. No reading output changes: the rows, cast, pronouns and edges are the same (the entries written are the same set; an entry already written by this process is not written twice). Cost, measured on a COPY of the real 294-file, 214,481-entry khora log (EXPLORATORY, one machine under load): the gate's first use in a process 87 to 105 s -> 1.4 s (assertPharos 157 ms, the first recordRead 1.2 s, later ones 150 ms); a 9,000-character document, first read in a process 15.3 s (the read's own first-run cost without the gate: 11.0 s), later reads 0.8 s. Needs the pharos branch fast-gate (hasFrame/hasKind/missingKinds/weaveUnchained); an older pharos falls back to what it had.
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-11-24: read-core.mjs / language-context.js: the surfaces of a read are taken in the read's SETTLED language (extractSurfacesHeard honours opts.language, as languageContextFor already says a declared language is authoritative), instead of detecting the language again from the text. The language identifier rebuilt its n-gram model from the priors in every process: 3.9 s of an 8.6 s first read (cpu profile, EXPLORATORY). Output byte-identical on three texts (Lincoln's Second Inaugural 6,000 chars, a 9,000-character Dracula excerpt, a short mixed text): sha256 of the whole weft with timestamps removed unchanged (284,093 / 541,306 / 1,000 bytes). Three reads in one process: 8.3 s -> 2.8 s.
files changed since the last record: native/the-fold/read-core.mjs

## 2026-11-24: prior-source.mjs: the priors directory listing is remembered while the directory's mtime is unchanged. Every grammarFor / stemOf / languageContextFor asked which stems have priors and each ask listed the whole priors directory (1,957 files on the real home): 1.15 s of a 12 s read of 120,000 characters (cpu profile, EXPLORATORY). Output byte-identical on three texts (Lincoln's Second Inaugural 6,000 chars, a 9,000-character Dracula excerpt, 30,000 characters of Emma: the sha256 of the whole weft, 284,093 / 541,306 / 1,849,209 bytes). Three reads in one process: 7.1 s -> 5.4 s.
files changed since the last record: native/the-fold/prior-source.mjs

## 2026-11-24: gender-chain.js, gender-of-words.js (new canonical files), name-gender/dictionary-en.json and the Wikidata given-name snapshot are now reading-critical: the canonical gender chain gains the given-name prior as layers (told > corpus > title > dictionary given-name sense > Wikidata snapshot), each layer reported on the chain function (a missing layer is a typed gap), the old Wikidata vote-giver only as the fallback when the prior cannot load. Measured on the fixed external giver (official CorefUD scorer, head match, singletons ignored, CorefUD 1.3 DEV, khora f223e79, pharos 776269b, real janus priors): English-LitBank dev CoNLL 36.80 (no gender prior) / 37.53 (the chain before) / 37.77 (after); English-GUM dev 19.62 / 19.88 / 19.91; EXPLORATORY, one deterministic run per arm, ten and thirty documents. The pronoun-binding metrics in this file (GUM slices E, C, D, F) were NOT re-measured: UD_English-GUM master (sha256 4672bc44...) is not on this machine (a typed gap). Found on the way: the chain looked for name-gender/corpus-eng.json and the file is corpus-en.json, and name-gender/eng.json was never built, so the corpus layer and the name table were absent from every English read before and after; left as typed gaps, not switched on.
files changed since the last record: native/adapters/text/gender-chain.js, native/adapters/text/gender-of-words.js, native/adapters/text/name-gender/dictionary-en.json, identity/givers/wikidata-given-names-en.json

## 2026-11-24: the speaker/addressee rung is part of the canonical read (the owner, 2026-11-24: speakers into the read): readWith's speakers option defaults to on for English (a typed gap speakers_english_only for another language; speakers: false turns it off), the entry's speakerBindings carry ref (the speaker's own referent) beside cl (one per kind per text), speakers.js joins the hashed files, and a cast span that carries the sentence's own period (said Pierre.) no longer hides the speaker named in the tag; language-competency.js reports the English speaker kind as partial. Measured on the fixed external giver (official CorefUD scorer, head match, singletons ignored, CorefUD 1.3 DEV, real janus priors, one deterministic run per arm): English-LitBank dev CoNLL 37.77 -> 44.80, GUM dev 19.91 -> 29.44; shuffled control (the same mentions, random speakers) 43.11 and 29.03, one referent per text 45.68 and 29.50, so the gain is from admitting the kind. EXPLORATORY. The pronoun-binding metrics in this file (GUM slices E, C, D, F) were not re-measured: UD_English-GUM master is not on this machine. The adapter still finds I/you by regex on the text (a declared regex debt: rule 8 asks for the reader's rows).
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/adapters/text/language-competency.js, native/adapters/text/speakers.js

## 2026-11-27: read-process.mjs: readToWeft passes a caller's declared minCharacters through, as readDocument already did (the two front doors take the same options; default 200 unchanged; native/tests/min-characters-door.test.mjs, which fails on the old door). pharos-gate.mjs weaveFullRead: one bulk write per read (weaveMany) instead of weave() per entry, the kind check by missingKinds, duplicates within a read and address-global repeats across reads written once, and the binding address scoped by the text's hash (bind:<sha16>:<offset>). Measured on 8 Old Bailey documents read in sequence into one log: the same 6,120 distinct entries (kind, cell, address, body) as the old gate; 87.3 s to 15.2 s; khora.phb 1,465,171 to 1,322,423 bytes. The read (WeftEntry) is unchanged; metrics not re-run (no gold in this checkout).
files changed since the last record: native/the-fold/pharos-gate.mjs, native/the-fold/read-process.mjs

## 2026-11-28: round 31 (identity/novels/NOVELS-RESULTS-ROUND31.md): the convention rung, opt-in readerOptions.nameConvention (adapters/text/name-convention.js, read-core.mjs after the capital tier; form-usage.js exports its upperTail and ALPHA unchanged; priors-shipped/convention-spread-eng.json its reference spread). Off by default: the canonical read is unchanged (GUM slice E off: CANON 113/19, CONTROL 101/40, the recorded metrics). Held-out: H1, H2, K hold; H4 fails (pronoun CONTROL on C 95 to 91 right with the rung on), so it stays off.
files changed since the last record: native/the-fold/read-core.mjs, native/adapters/text/name-convention.js, native/priors-shipped/convention-spread-eng.json

## 2026-11-28: round 32 (identity/novels/NOVELS-RESULTS-ROUND32.md): the role-collapse rung, opt-in readerOptions.roleCollapse (adapters/text/role-collapse.js, read-core.mjs after the pronoun rungs; name-convention.js gains supportOf; priors-shipped/role-collapse-eng.json its counts from GUM train). Off by default, the canonical read unchanged. Held-out: H2 and K hold; H1, H5 and H4 fail, so it stays opt-in.
files changed since the last record: native/the-fold/read-core.mjs, native/adapters/text/name-convention.js, native/adapters/text/role-collapse.js, native/priors-shipped/role-collapse-eng.json

## 2026-11-28: read-process.mjs assertPrimed: a declared language with no stem filed (gap unknown_language) is refused by both front doors instead of being read with the default English priors and returned as a read; allowDegraded / KHORA_ALLOW_DEGRADED=1 reads it degraded on purpose. native/tests/unknown-language.test.mjs fails on the old door. Reads of filed languages are unchanged.
files changed since the last record: native/the-fold/read-process.mjs

## 2026-11-28: read-process.mjs assertPrimed (amended): the missing-priors refusal comes first, so a read with no priors home still names the missing priors (one-door test 2); then a declared language with no stem filed is refused. weft-atoms.test.mjs's unknown-language test now states the new contract: refused by default; the typed gap and no parse on the degraded read.
files changed since the last record: native/the-fold/read-process.mjs

## 2026-11-28: language aliases (LanguageAliases@1, scripts/build-language-aliases.mjs, priors-shipped/language-aliases.json): 1,252 labels -> ISO 639-3 identity and stem, each with giver, scheme and asOf (LoC ISO 639-2 codes and names; 9 Zenodotus catalog labels declared by hand; 1 ambiguous key, ga, not aliased). language-grammar.js stemOf consults it only when the registry returns null (stemOfWithoutAliases), so no resolved label changes (native/tests/language-aliases.test.mjs checks every registry-resolved key); read-process.mjs's unknown-language refusal names what the label names.
files changed since the last record: native/the-fold/read-process.mjs, native/the-fold/language-grammar.js, native/priors-shipped/language-aliases.json

## 2026-11-28: MERGE of chat-engine (a588640) into main (53fb294). NOT RE-MEASURED: the gold corpora were not on the merging machine. Conflicts resolved: read-process.mjs keeps main's minCharacters pass-through and takes chat-engine's speakers default (null: the speaker/addressee rung ON for English, the owner 2026-11-24, where main had it opt-in); pharos-gate.mjs is main's (one bulk write, deduped, binding address scoped by the text's hash); READING_FILES is the union of both lists; read-core.mjs merged without textual conflict and is the piece nobody has measured in this combination (main's rounds 31-33 were measured with speakers off; chat-engine's round 30 without the convention and role-collapse rungs, which are opt-in). The metrics block is unchanged and was identical on both sides. Until the fixed giver is re-run on this merged read, treat every reading number as belonging to its own branch.
files changed since the last record: native/reading.js, native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/the-fold/prior-source.mjs, native/adapters/text/language-competency.js, native/adapters/text/referents-in-order.mjs, native/adapters/text/recase.mjs, native/adapters/text/language-gate.mjs, native/priors-shipped/truecase-eng.json, native/adapters/text/gender-chain.js, native/adapters/text/gender-of-words.js, native/adapters/text/name-gender/dictionary-en.json, identity/givers/wikidata-given-names-en.json, native/adapters/text/speakers.js

## 2026-11-28: The fold joins both doors: pharos-gate recordRead calls the-fold/fold-door.mjs, which writes packed text-marks and compact scoped text-referents under CANONICAL_FOLD (round 35: clitics, lexicon, speakers, head nominals, compounds, it/they, appositions) into the gate's log and carries the fold beside the entry (non-enumerable w.fold). The entry itself is JSON-identical with the fold on and off (native/tests/fold-door.test.mjs), so the read's own numbers are unchanged; the fold's numbers are rounds 34-35 (GUM test, held-out, CoNLL 52.65 against the read's 30.35). Cost: about 3.8 s one-time load, about 80 ms per short read. KHORA_NO_FOLD=1 switches it off. fold-door, pharos-fold, fold-coref, pharos-reading and reading-pack are now reading files.
files changed since the last record: native/the-fold/pharos-gate.mjs, native/the-fold/fold-door.mjs, native/the-fold/pharos-fold.mjs, native/the-fold/fold-coref.mjs, native/the-fold/pharos-reading.mjs, native/the-fold/reading-pack.mjs, native/the-fold/read-process.mjs

## 2026-11-28: Main (bdc2d92, chat-engine merged) merged into the fold branch. MEASURED on DEV only (UD English GUM dev, 30 documents, heads a171dd27, disclosed; official CorefUD scorer, CoNLL F1, one run, identity/pronouns-multilingual/score/run-merge-measure.sh): merged read with the speaker rung on (the merged default) 29.50; with it off 20.01 (round 33's read on main was 19.98); canonical fold with its measured cut (contraction prior) 54.75; the same fold with main's adapter tokenizer 54.67. The canonical fold keeps the contraction-prior cut (pharos-reading.mjs: adapterTokenize dropped when clitics are asked for). NOT MEASURED: GUM test and the per-document intervals (the run was stopped).
files changed since the last record: native/the-fold/pharos-gate.mjs, native/the-fold/fold-door.mjs, native/the-fold/pharos-fold.mjs, native/the-fold/fold-coref.mjs, native/the-fold/pharos-reading.mjs, native/the-fold/reading-pack.mjs, native/the-fold/read-process.mjs

2026-11-28 (added by hand; no reading file changed, so nothing was re-recorded): the measurement left open above is done. GUM test (REUSED, 30 documents, heads fa5d7bd9, one run, same script and giver, commit 7558dca): merged read with the speaker rung on 30.34; off 24.36 (24.37 before the merge); canonical fold (contraction prior) 52.59; fold with main's adapter tokenizer 52.58. GUM dev re-run: the same four scores (29.50, 20.01, 54.75, 54.67). Paired per-document intervals (bootstrap over 30 documents): read on minus off +7.50 [+4.28, +11.15] dev, +5.59 [+2.64, +9.32] test; fold adapter minus canon -0.08 [-0.23, +0.05] dev, -0.02 [-0.14, +0.10] test (not distinguishable); fold canon minus read on +27.25 [+22.68, +31.97] dev, +24.00 [+19.09, +28.88] test. Tables: identity/novels/NOTE-MERGE-MEASURE-2026-11-28.md.

## 2026-11-28: fold-coref.mjs takes an option names: "whole" (the-fold/fold-names.mjs, now a reading file): a being is keyed by its whole name (titles out, capitalised amod adjectives and one particle continuation in), settled longest first. OFF by default and not in CANONICAL_FOLD; with it off the beings are JSON-identical on all 30 GUM dev documents. Measured with it on (DEV, disclosed, exploratory, UD English GUM dev, official scorer): CoNLL 54.75 -> 54.80 (no gain); cross-text name pairs same by gold 23/34 -> 19/26, too few to call. identity/novels/NOTE-ROUND38-WHOLE-NAMES.md.
files changed since the last record: native/the-fold/fold-coref.mjs, native/the-fold/fold-names.mjs

## 2026-11-29: gate (reading.js readerFor): a codec catalogued but not built on this machine is the gap codec_not_vendored (with licence and the build command) instead of no_codec; grammar-ud.js maps the gate's stems fas -> pes and cmn-hans -> cmn, whose codecs were on disk. No English path changed: sha256 of the full readDocument output for two English passages is identical on origin/main (c3e7f93) and on this branch merged with it (987d2dee3163...). Metrics unchanged and not re-measured, because nothing that produces them was touched.
files changed since the last record: native/reading.js

## 2026-11-29: ADDITIVE, opt-in: native/adapters/text/panini-roles.mjs (Pāṇini-faithful role labels, English only, other stems a typed gap) and its two shipped priors (verbnet-classes-en.json, noun-class-en.json); reading.js gains rowsOfWithPaniniRoles and readDocument({ paniniRoles }). The default read is unchanged (rows without the flag carry no paniniRoles, karaka fields identical: checked on a repeated sentence, 80 karaka fields in both). Parity with the frozen Python labeller: 0 of 1,655 labels differ on 200 Treebank sentences (exploratory, wsj sample). No precision or coverage figure of the reader changed.
files changed since the last record: native/reading.js, native/adapters/text/panini-roles.mjs, native/priors-shipped/verbnet-classes-en.json, native/priors-shipped/noun-class-en.json

## 2026-11-29: ADDITIVE, opt-in: panini-wikt.mjs, the Wiktionary fallback (local slim pack, snapshot 2026-10-01 v2, sha256 3ca48e8a) for a noun WordNet misses in the Pāṇini role labeller; the gloss is read by the reader and its head noun's WordNet class is used. Default read unchanged. Held on Treebank dev (wsj<=100, exploratory) and test (wsj>=101, REUSED from PREREG-PANINI-LABELLER): effect is ~0 (kāla recall 42.7->42.8 dev, 45.3->45.4 test; adhikaranya credit precision 75.6->75.9 dev, 72.4->72.7 test); WordNet misses are rare in this data.
files changed since the last record: native/reading.js, native/adapters/text/panini-roles.mjs, native/adapters/text/panini-wikt.mjs

## 2026-11-29: verbnet-classes-en.json licence note: redistribution confirmed by the owner 2026-11-29 (metadata only; no label changes)
files changed since the last record: native/priors-shipped/verbnet-classes-en.json

## 2026-11-29: WIRED IN (owner 2026-11-29, 'wire it in'; both): readDocument({ rows }) adds paniniRoles by default for English (paniniRoles:false turns it off; another language is a typed gap no_panini_table), and the fold door (fold-door.mjs) packs paniniRoles into the text-marks rows and reports a summary on fold.paniniRoles (KHORA_NO_PANINI_ROLES=1 turns it off). New: panini-doc.mjs. Wiktionary fallback on by default. The canonical read's cast, bindings, edges and karaka fields are unchanged; the labels are an added row field.
files changed since the last record: native/reading.js, native/the-fold/fold-door.mjs, native/adapters/text/panini-doc.mjs

## 2026-11-29: karaka-total.mjs: fixed the two declared table errors — a time noun under an ambiguous locative-temporal marker (in/on/at/within/over/between/around/throughout) now reads kāla, not adhikaraṇa (the noun-class shipped prior decides); and `as` reads kriyāviśeṣaṇa (comparison/characterisation), never kāla/hetu. panini-roles.mjs: the phrase-level relations (śeṣa, saha-yukta, ittham-bhūta, sambodhana) now carry level 3 instead of level null; abstain (aniścita) still has no level. Parity fixture renumbered to match. Pronoun-binding metrics unmeasured-unchanged (karaka labels do not feed them).
files changed since the last record: native/adapters/text/karaka-total.mjs, native/adapters/text/panini-roles.mjs

## 2026-12-03: Re-recorded after the 2026-11-29 move, measured against the files last recorded (khora 232be541), same priors (~/nexus/priors-data/janus), GUM train sha256 4672bc44. No pronoun metric moved: gum-falsify3 on E, C, D, F is identical document by document (name-ruling line 495/108; control line 443/200, the recorded pooled figures); readToWeft entries (ms, eot, gaps aside) identical on 191 of 191 GUM documents (E, C, D, F, U), 10 of 10 Greek and 10 of 10 Sanskrit chunks; French on CorefUD French-Democrat dev unchanged at 41/34 (0.547 at 36.8%). What did change: English parses through grammar-ud (grammar-en retired); on GUM test, exploratory, 28397 gold tokens, UPOS 93.43 -> 93.40, UAS 79.88 -> 80.13, LAS 76.63 -> 76.83; readDocument cast and pronouns identical on GUM slice C. Every read now carries EOT records (readToWeft before any codec is loaded in the process: gap no_eot). Karaka labels on gold rows: English (GUM test, with Panini ud-whslots-eng) 84 of 28397 rows move from kriyavisesana to kala 54, adhikarana 22, hetu 8; Ancient Greek (PROIEL dev, DRAFT unratified table) participants with one of the nine roles 3113/3912 -> 4017/4113, coverage not correctness; German and Classical Chinese unchanged. pharos-gate: language loop (adds a gap and log entries), recordWork, need refusals in the log, and no_link_writer / link_weave_failed when janus cannot write the link entries. read-process, prior-source, pharos-reading, holon.json: messages, needs and the repo name. Not measured: grc and san metrics against their own gold (read entries identical instead), pronoun-golden.mjs, nominal link rung (opt-in, off).
files changed since the last record: native/reading.js, native/the-fold/pharos-gate.mjs, native/the-fold/pharos-reading.mjs, holon.json, native/the-fold/read-process.mjs, native/the-fold/read-core.mjs, native/the-fold/prior-source.mjs, native/adapters/text/karaka-total.mjs

## 2026-12-04: role table and gate edges from EOT records (PR 48, includes PR 42). karaka-total.mjs reads roles-<lang>.json and noun-kinds-<lang>.json from the priors folder when present (learned from Universal PropBank English EWT gold and PropBank frames); without them its behaviour is unchanged. Kāraka roles right, exploratory, UP English EWT dev: gold trees 65% -> 87%, through Stanza 56% -> 75%, through our parser 49% -> 64%. pharos-gate.mjs builds kāraka edges from the EOT records' arcs and writes the gap no_karaka_in_records when none carries a role. Pronoun metrics: gum-falsify3 per-document lines identical to origin/main 24c67415 on GUM slice E (30 docs), C (30) and the first 15 of D, both with the shipped priors and with the role tables present (GUM train sha256 4672bc44); rest of D and slice F not run (interrupted). Metrics in BASELINE.json unchanged.
files changed since the last record: native/the-fold/pharos-gate.mjs, native/adapters/text/karaka-total.mjs

## 2026-12-05: karaka-total.mjs: a language other than English asks its own filed time nouns (noun-kinds-<stem>.json, scripts/build-noun-kinds.py) when a marker is place-or-time; with none filed, and for English, as before. English metrics NOT re-measured: karakaRows output compared against main 83508e91 on all of UD_English-GUM and UD_English-EWT gold rows, 30975 sentences / 511559 words, 0 sentences differ (2026-12-05).
files changed since the last record: native/adapters/text/karaka-total.mjs

## 2026-12-06: 2026-12-06: karaka-total.mjs: the learned role table is no longer read on a function relation (punctuation, case and mark words, auxiliaries, conjunctions, compounds, discourse words, vocatives): on 'The farmer gave the sailor a horse.' it gave the full stop the role karman (found by the paraphrase test; 2 of 76 sentences, both readers, now 0). recase.mjs: a message with no small letter is read as typed without capitals (shouting.test.mjs). reading.js: FOLD_READER=layered or kosa, the reader as layers (Panini reading/layered-reader.mjs): remembered parses, our parser, the neural parser for long sentences or ones with no predicate; the default reader and FOLD_READER=stanza are unchanged. Measured with eval/referents/pronoun-golden.mjs on GUM slices B, C, D (local GUM train, sha256 4672bc44, same priors, default reader) on clean main fd247d46 and on these files: shipped 18 right / 44 wrong (precision 0.290, coverage 6.4% of 964) and shipped + np 49 / 29 (0.628, 8.1%) at both: no pronoun metric moved.
files changed since the last record: native/reading.js, native/adapters/text/karaka-total.mjs, native/adapters/text/recase.mjs

## 2026-12-06: 2026-12-06: text-mereology.mjs: a relativizer takes the nominal its clause hangs on as the filler of its role; a cleft host is no action of its own; a role is filled by the head's OWN phrase (without conjuncts, their conjunction, relative, cleft and subject clauses), so each member of a coordination names itself in either order; a verb with no subject of its own hung as an open complement is done by the main verb's object, else its subject (English default, declared). karaka-total.mjs: for a verb, an indirect object and a 'to' phrase pool their counts in the learned role table. Measured with eval/referents/pronoun-golden.mjs on GUM slices B, C, D (local GUM train sha256 4672bc44, default reader) on clean main 4189e1a8 and on these files: shipped 18 right / 44 wrong (precision 0.290, coverage 6.4% of 964) and shipped + np 49 / 29 (0.628, 8.1%) at both: no pronoun metric moved. Paraphrase pairs with the same participants in both wordings: 25 -> 37 of 38 (Stanza's reading), 19 -> 26 of 38 (ours).
files changed since the last record: native/adapters/text/karaka-total.mjs, native/adapters/text/text-mereology.mjs

## 2026-12-07: Re-record for reading.js and pharos-gate.mjs (9aaa385c, the reader's outcome loop; PR 57, the language loop reads the log it writes). Measured against the files last recorded (6706b000), same priors (~/nexus/priors-data/janus), GUM train sha256 4672bc44: gum-falsify3 on E, C, D, F (125 documents, 1299 answerable, reused slices) is identical document by document (name-ruling line 495/108; control line 443/200). No pronoun metric moved. NOT measured: the FOLD_READER=layered/kosa rows path that 9aaa385c changes, which this gold check does not run.
files changed since the last record: native/reading.js, native/the-fold/pharos-gate.mjs

## 2026-12-07: reading.js: rowsOfWithPaniniRoles downloads the Wiktionary pack where it is missing (ensurePack); the chat's definition lookups read the pack, not the Wiktionary API. Gold metrics NOT re-measured: with FOLD_READER unset, readDocument(language en, lexicon off, rows on) at ab6284a0 and with this change on the same 30 passages (779 parsed sentences, exploratory, all of priors-v1) differs in 0 passages once timing and checkout path are removed. SEPARATE FINDING (measured at cd85329): all 30 passages read differently with all of priors-v1 than with the core set, so a reading depends on which priors are installed. The layered reader of 9aaa385 was run with Stanza on 30 passages (exploratory) but no gold score was taken.
files changed since the last record: native/reading.js

## 2026-12-07: pharos-gate.mjs gains readerCorrections(), a read of the logged parse corrections for the trainer export (native/scripts/reader-corrections.mjs). No line of the file is removed or changed and no reading path calls it. Metrics NOT re-measured.
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-12-08: merged main a770634 into the passive-role branch (PR 58). pharos-gate.mjs gains readerCorrections() beside main's content; karaka-map.mjs (not a recorded file) lets voice decide a passive's role in karakaOf. Gold metrics NOT re-measured (the GUM gold file is not on this machine). By the import graph no reading path calls either new behaviour: readerCorrections() is read only by scripts/reader-corrections.mjs, and karakaOf only by row-recovery.js, which only its test imports.
files changed since the last record: native/the-fold/pharos-gate.mjs

## 2026-12-08: Voice of the fold. reading.js: placeLanguage() is split out of readerFor; when the pinned identifier places nothing it is asked again with every held codec among its candidates, and that answer is taken only if it is confident and more of the words are known to that language than to English. karaka-total.mjs: a date reads kāla (its parts samāsa), rows carry temporal and spatial marks, and an outer subject (nsubj:outer, csubj:outer) reads samānādhikaraṇa. text-mereology.mjs: a passive participle after a noun takes that noun as karman, and 'the first to VERB' takes the subject as kartṛ. Pronoun gold, measured by the author of the change on the PRE-MERGE code (before main 8e095fc4 was merged in): GUM train slices E, C, D, F (reused), 495 right / 108 wrong of 1299 answerable, identical with and without these changes. NOT re-measured on the merged tree. NOT measured here: role labels against gold roles, and language placement against gold. Metrics in BASELINE.json unchanged.
files changed since the last record: native/reading.js, native/adapters/text/karaka-total.mjs, native/adapters/text/text-mereology.mjs

## 2026-12-08: stage 1 of the reader move to Panini, merged with main 4d46c850: the parser, grammar loader, role labels and clauses (31 files, including pull request 66's changes to grammar-ud.js, karaka-total.mjs and langid.mjs) now live in Panini reader/ and are re-exported from their old paths; holon.json declares Panini as a need; the releasable part of priors-shipped/ moved with them and the rest is in derived-priors/reader-held-back/. Tracked files that moved are guarded by Panini's baseline. Measured with eval/referents/pronoun-golden.mjs on GUM slices B, C, D (local GUM train sha256 4672bc44, default reader) on clean main 4d46c850 and on these files: shipped 18 right / 44 wrong (precision 0.290, coverage 6.4% of 964) and shipped + np 49 / 29 (0.628, 8.1%) at both: no pronoun metric moved.
files changed since the last record: holon.json, derived-priors/reader-held-back/convention-spread-eng.json, derived-priors/reader-held-back/role-collapse-eng.json, derived-priors/reader-held-back/verbnet-classes-en.json

## 2026-12-08: Neural-reader path only (FOLD_READER=stanza or layered): negators take the codec treebank's mark, irregular past forms are filed under their WordNet verb. The default reading these metrics are measured on runs no changed line. pronoun-golden --check (slices B,C,D) ran out of memory and was NOT completed; instead the default reader was compared with main on the first 6 documents of slice B: pronoun bindings, cast and parser rows identical. Metrics unchanged, not re-measured.
files changed since the last record: native/reading.js

## 2026-12-15: stage 2: the front door and what it loads moved to Panini (reader/); each path here forwards to it. The code's hashes and the measured numbers are held by Panini eval/reading-baseline now; this list keeps the data and the files that stayed. Frozen output of 79 texts is unchanged through this repository's door.
files changed since the last record: holon.json

## 2026-12-23: licence labels only
Three files said CC BY or CC BY-SA and were made from UD_English-GUM, which is CC BY-NC-SA 4.0. Only the label changed; every count is the same, so no score moves: `name-prior/eng.json`, `convention-spread-eng.json`, `role-collapse-eng.json`.
