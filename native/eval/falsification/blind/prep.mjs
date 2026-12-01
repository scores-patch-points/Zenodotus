// blind/prep.mjs — builds the blind-placement prompt from the sheet rows (concept + family only; never our cell) plus the ten X rows; keeps the key aside.
import fs from "node:fs";
import { rng, shuffle } from "../lib/stats.mjs";
const SHEET = JSON.parse(fs.readFileSync("data/sheet110.json", "utf8"));
const X = [["Associated motion (a verbal affix: the event happens after or during travel, 'go and V')", "Verb grammar"], ["Ideophones and expressives (a word class of sound-symbolic words depicting manner, sound or sensation)", "Word classes"], ["Speaker-sex or addressee-sex marking (forms depend on the gender of speaker or hearer)", "Meaning-organizing"], ["Possessive classifiers (the possessed noun takes a class marker by use: edible, drinkable, general)", "Noun grammar"], ["Avoidance registers (a separate vocabulary used with or before certain kin)", "Meaning-organizing"], ["Sentence-final common-ground particles (a particle managing what speaker and hearer share)", "Clause structure"], ["Motion-event framing (path in the verb versus path in a satellite)", "Complex sentences"], ["Numeral base systems (vigesimal, quinary, body-part counting)", "Noun grammar"], ["Complex predicates and light verbs (a noun or adjective plus a light verb forms one predicate)", "Verb grammar"], ["Logophoric pronouns (a pronoun referring to the speaker of the reported speech)", "Word classes"]];
const rows = SHEET.map((r, i) => ({ src: "sheet", concept: r[0], family: r[1], basis: r[3], cell: r[2] })).concat(X.map((x, i) => ({ src: `X${String(i + 1).padStart(2, "0")}`, concept: x[0], family: x[1], basis: "hole-candidate", cell: null })));
const order = rows.map((_, i) => i); shuffle(order, rng(20261124)); const key = {}; const lines = [];
order.forEach((ri, t) => { const id = `r${String(t + 1).padStart(3, "0")}`; key[id] = rows[ri]; lines.push(`${id} | ${rows[ri].concept} | ${rows[ri].family}`); });
const prompt = `You are placing linguistic concepts onto a grid of 27 cells. Use ONLY the definitions in this message. Do NOT call any tool, do NOT read any file, do NOT search: answer from this text and your own linguistic knowledge. Your final message must be one JSON array and nothing else.

THE GRID. A cell is an operator crossed with a grain, written like SEG·Figure.

Nine operators (each is a mode crossed with a domain):
- NUL (Differentiate, Existence): Recognize absence. The precondition of all other operations; before difference can be registered, absence must be acknowledged.
- SIG (Relate, Existence): Register difference. The minimal act of distinction; something becomes noticeable.
- INS (Generate, Existence): Create instance. Something new comes into existence as a discrete event.
- SEG (Differentiate, Structure): Draw boundary. Partition, divide, separate; something is set apart from its surroundings.
- CON (Relate, Structure): Connect across boundary. Hold two things in relation.
- SYN (Generate, Structure): Merge into emergent whole. Parts integrate into something that is more than their sum.
- DEF (Differentiate, Interpretation): Change value within a frame. Reframe without changing the frame itself.
- EVA (Relate, Interpretation): Hold contradictions simultaneously. Two incompatible things are both present.
- REC (Generate, Interpretation): Change the frame itself. The interpretive structure undergoes transformation.
Modes: Differentiate = cut something apart from something; Relate = put something beside something; Generate = bring something into being.
Domains: Existence = what exists (voids, entities, kinds); Structure = how things hang together (fields, links, networks); Interpretation = what the reader holds (atmospheres, lenses, paradigms).

Three grains (the size of the difference):
- Ground = the ambient a figure will be read against (the setting, the frame, the void).
- Figure = one difference from its ground (a particular, a single thing or act).
- Pattern = the difference a figure made to the next ground, a recurrence (the repeated, the general).
Terrain of a cell (domain by grain): Existence: Ground=Void, Figure=Entity, Pattern=Kind. Structure: Ground=Field, Figure=Link, Pattern=Network. Interpretation: Ground=Atmosphere, Figure=Lens, Pattern=Paradigm.
Stance of a cell (mode by grain): Differentiate: Ground=Clearing, Figure=Dissecting, Pattern=Unraveling. Relate: Ground=Tending, Figure=Binding, Pattern=Tracing. Generate: Ground=Cultivating, Figure=Making, Pattern=Composing.

YOUR TASK. Below are ${lines.length} grammatical concepts. For each, give the single cell where it best belongs, or NONE if no cell fits, and how well it fits: Strong, Medium, Loose, or None (use None with NONE). Give your honest first placement for each; do not try to spread answers evenly across cells. Some concepts have no good cell: say so.

Answer format: a JSON array of objects, one per concept, in the same order: [{"id":"r001","cell":"SEG·Figure","fit":"Medium"}, ...]. The cell is written OPERATOR·Grain with the grain spelled Ground, Figure or Pattern.

CONCEPTS (id | concept | family)
${lines.join("\n")}
`;
fs.writeFileSync("blind/prompt.txt", prompt); fs.writeFileSync("blind/key.json", JSON.stringify(key)); console.log(lines.length, "rows;", prompt.length, "chars");
