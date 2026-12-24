# Open papers: where they come from, and under what licence

**Source: PubMed Central Open Access Subset, U.S. National Library of Medicine** (https://pmc.ncbi.nlm.nih.gov/tools/openftlist/),
fetched on 2026-12-23. NLM is the source of these texts and does not endorse this library or its use of them. This copy is not
kept current and may not reflect the most recent corrections or retractions: check the paper's page at PMC, linked in each file.

1,338 papers, 10,473,605 words. Every paper is CC BY or public domain by the licence printed in the paper itself, quoted in the file's
`license_said`. Each file names its authors, journal, DOI and licence address: keep them with the text wherever it goes.

**Changes made:** the text was taken out of the publisher's XML. Pictures and the reference list are left out (their number is given).
Any table or figure that says it is used by permission is left out, and the place is marked.

| Folder | What |
|---|---|
| `major/<field>/` | about 40 of the most cited open papers in each of 26 fields, of any kind |
| the other folders | about 300 more chosen by kind: meta-analyses, systematic reviews, trials, registered reports, replications, cohort, field, interview and simulation studies, proofs, null results, methods papers, retraction notices |

Most cited is not the same as right. The replications, null results and retraction notices are here so a reader also sees how
findings fail. Every paper is in English, which is a gap. Fetched by `scripts/fetch-open-papers.py`; what was refused, and why, is in
`manifests/open-papers-manifest.json`. The other openly licensed reviews and meta-analyses are listed by number in `pointers/open-reviews.tsv`.
