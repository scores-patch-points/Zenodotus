# Mixed shelf: who made these works, and under what licence

Each file also names its own source and licence in its header.

## Spoken accounts

Fetched by `scripts/fetch-open-spoken.py`; every file is listed in `manifests/spoken-accounts-manifest.json`.
Changes made: the transcripts were lifted out of their annotation formats into plain text. The words are not changed.
A `.en.txt` file is the source's own English translation, not ours.

| `package` in the manifest | Source | Licence |
|---|---|---|
| `nigeria-naija` | NaijaSynCor project, SUD_Naija-NSC, https://github.com/surfacesyntacticud/SUD_Naija-NSC | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): anything adapted from it carries the same licence |
| `multicast` | Haig, Geoffrey & Schnell, Stefan (eds.), *Multi-CAST*, version 2507, University of Bamberg, https://doi.org/10.48564/unibafd-nzvjx-4x932 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `neo-aramaic` | Geoffrey Khan and the NENA corpus v0.2, Cambridge Semitics Lab, https://github.com/CambridgeSemiticsLab/nena_corpus | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Multi-CAST corpora and their annotators, as its README lists them:

- Arta [arta1239]: Kimoto 2019
- Bora [bora1263]: Seifart & Hong 2022
- Chirag [chir1284]: Ganenkov & Schiborr 2025
- Cypriot Greek [cypr1249]: Hadjidas & Vollmer 2015
- English [sout3282]: Schiborr 2015
- Jinghpaw [kach1280]: Kurabe 2021
- Kalamang [kara1499]: Visser 2021
- Mandarin [mand1415]: Vollmer 2020
- Matukar Panau [matu1261]: Barth, Davey & Matheas 2023
- Nafsan [sout2856]: Thieberger & Brickell 2019
- Northern Kurdish [nort2641]: Haig & Vollmer & Thiele 2019
- Persian [tehr1242]: Adibifar 2016
- Sanzhi Dargwa [sanz1248]: Forker & Schiborr 2019
- Sumbawa [sumb1241]: Shiohara 2022
- Tabasaran [taba1259]: Bogomolova, Ganenkov & Schiborr 2021
- Teop [teop1238]: Mosel & Schnell 2015
- Tondano [tond1251]: Brickell 2016
- Tulil [taul1251]: Meng 2019
- Uruangnirin [urua1244]: Visser 2025
- Vera'a [vera1241]: Schnell 2015

Left out: 34 Multi-CAST texts in which the speaker retells a film or picture book shown to them.
Not held here: the sound. The Naija recordings' own licence was not found, and the Cambridge recordings are marked copyright.

## First-Person Narratives of the American South

Texts and metadata: Documenting the American South, University Library, The University of North Carolina at Chapel Hill, from its DocSouth Data package (<https://docsouth.unc.edu/full-text/first-person-narratives-american-south.zip>), under the Creative Commons
Attribution 4.0 licence (<http://creativecommons.org/licenses/by/4.0/>). Each file here has a header added by this library; the text below it is unchanged.

## Science papers

**Source: PubMed Central Open Access Subset, U.S. National Library of Medicine** (https://pmc.ncbi.nlm.nih.gov/tools/openftlist/),
fetched on 2026-12-23. NLM is the source of these texts and does not endorse this library or its use of them. This copy is not
kept current and may not reflect the most recent corrections or retractions: check the paper's page at PMC, linked in each file.

1,338 papers, 10,473,605 words. Every paper is CC BY or public domain by the licence printed in the paper itself, quoted in the file's
`license_said`. Each file names its authors, journal, DOI and licence address: keep them with the text wherever it goes.

**Changes made:** the text was taken out of the publisher's XML. Pictures and the reference list are left out (their number is given).
Any table or figure that says it is used by permission is left out, and the place is marked.

In each file's header, `kind: major` marks one of about 40 of the most cited open papers in each of 26 fields, of any kind of paper.
The other kinds were chosen as such: meta-analysis, systematic review, trial, registered report, replication, cohort, field,
interview and simulation study, proof, null result, methods paper, retraction notice.

Most cited is not the same as right. The replications, null results and retraction notices are here so a reader also sees how
findings fail. Every paper is in English, which is a gap. Fetched by `scripts/fetch-open-papers.py`; what was refused, and why, is in
`manifests/open-papers-manifest.json`. The other openly licensed reviews and meta-analyses are listed by number in `pointers/open-reviews.tsv`.

## Thin languages

Fetched by `scripts/fetch-thin-languages.py`; every file, every refusal and every gap is listed in `manifests/thin-languages-manifest.json`.
Works for languages the library held almost nothing in but the Universal Declaration of Human Rights.
Changes made: markup, page furniture and the holders' credit pages were removed; the words are not changed.
A `.fr.txt` or `.es.txt` file is the source's own translation, not ours.

| `package` in the manifest | Source | Licence |
|---|---|---|
| `jv-wikisource` | Kajawèn (Balai Pustaka, 1927), Candrakanta (Radyapustaka, 1901), Serat Selarasa (British Library MSS Jav 28, 1804); transcribed by jv.wikisource contributors | works public domain; transcription [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `gdl` | Javanese and Pashto children's books from the Global Digital Library (Let's Read / The Asia Foundation, Darakht-e Danesh, Room to Read, Pratham Books and others; each file names its writers, illustrators and translators) | per book, as labelled: CC BY 4.0, CC BY-SA 4.0, CC BY-NC 4.0 or CC BY-NC-SA 4.0 |
| `quc` | *Rabinal-Achi*, Brasseur de Bourbourg 1862, Project Gutenberg #15309; Popol Wuj, K'iche' column of Ximénez's copy (Newberry Ayer MS 1515), encoded by the Multepal project, https://github.com/Multepal/popolwuj-original | public domain; Multepal encoding MIT |
| `yue` | 俗話傾談 (邵彬儒) and 粵謳 (招子庸), zh.wikisource contributors; Hambaanglaang graded readers, https://hambaanglaang.hk; K. K. Luke and May L. Y. Wong, Hong Kong Cantonese Corpus, https://github.com/fcbond/hkcancor | works public domain, transcription CC BY-SA 4.0; Hambaanglaang [CC BY 3.0 / 4.0](https://creativecommons.org/licenses/by/4.0/); HKCanCor [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `si-wikisource` | Dharmasena Thera, *Saddharmaratnāvaliya*; wikisource.org contributors | work public domain; transcription CC BY-SA 4.0 |
| `gsw` | Rudolf von Tavel (1901), Simon Gfeller (1927), Paul Haller (1912, 1916); alemannic Wikisource contributors | works public domain; transcription CC BY-SA 4.0 |
| `jeli` | RobotsMali, Jeli-ASR, https://github.com/robotsmali-ai/jeli-asr (sound: https://zenodo.org/records/7296317) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `langas` | LANGAS (2012-), Corpus diacrónico del guaraní en línea (XVI-XIX), http://www.langas.cnrs.fr | [CC BY-NC-SA 2.0 FR](https://creativecommons.org/licenses/by-nc-sa/2.0/fr/): non-commercial |
| `gu-wikisource` | Jhaverchand Meghani, Mohandas K. Gandhi, Ramanbhai Nilkanth; gu.wikisource contributors | works public domain; transcription CC BY-SA 4.0 |
| `mk-wikisource` | Krste Petkov Misirkov (1903), Vojdan Chernodrinski (1900); mk.wikisource contributors | works public domain; transcription CC BY-SA 4.0 |
| `gutenberg-sv` | Ester Blenda Nordström (1914), August Strindberg (1886); Project Gutenberg #48961, #31047 | public domain |
