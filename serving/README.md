# Zenodotus door — serve the ingested corpus by address

**This serves library bytes by address. It is not Elinor's chat or her dictionary door.** Not the way to Elinor. Hub: scores-patch-points/elinor (private). Reader: readDocument, reader/reading.js, scores-patch-points/Panini. Map: scores-patch-points/scores-patch-points.

`door.mjs` puts the ingested Zenodotus content online so a system can **query it
and pull only the cited bytes**, without downloading the 4.4 GB corpus.

It serves what the ingest contract calls the **source tier** and the read's
**activation/deposit/surprise** (Tier 0 + the first half of Tier 1):

| tier | store | what a client gets |
|---|---|---|
| source | `ingest-checkpoint.jsonl` + `manifests/corpus-language-inference.json` | `sha256`, path, words, language (given or inferred) — **never the text** |
| read | `model-*/zenodotus-activation.phb` | per document: admitted referents + byte spans (activation), notes the kernel heard (deposit), the reader's surprise |
| bytes | the corpus files under the repo | the exact span a client asks for (`/slice`) |

Read-only. The door opens `.phb` files with `frame:false` and writes nothing.

## Start

```sh
cd <Zenodotus repo>
node serving/door.mjs
# ZenodotusDoor@1 on http://127.0.0.1:8477  corpus=…/Zenodotus  store=…/zenodotus-pharos  shards=4
```

| env | default | meaning |
|---|---|---|
| `ZENODOTUS_SRC` | repo root | the corpus bytes |
| `ZENODOTUS_STORE` | `<repo>/../zenodotus-pharos` | the `.phb` stores |
| `ZENODOTUS_SHARDS` | `model-*of4` | comma list of shard dirs to serve |
| `PHAROS_HOME` | `~/nexus/pharos` | pharos checkout |
| `ZENODOTUS_HOST` / `ZENODOTUS_PORT` | `127.0.0.1` / `8477` | bind (localhost only by default) |

## Endpoints

| call | returns |
|---|---|
| `GET /` | self-describing map |
| `GET /health` | `{ok, source_docs, read_docs, refs, shards}` |
| `GET /docs?q=&limit=50&offset=0` | the shelf: `{sha, address, path, words, language, …}` |
| `GET /doc?sha=` or `?path=` | one document: provenance + `read:{activation,deposit,surprise}` (null if not read yet) |
| `GET /slice?sha=`\|`path=`&`start=`&`end=` | `text/plain` — the exact cited bytes |
| `GET /refs?q=&limit=50` | the read's referents (`ref:auto:<name>`) matching `q`, each with `{sha, spans}` |
| `GET /address?sha=` | `doc:<sha256>` |
| `GET /reindex` | force a read-tier cache rebuild (slow) |

Every answer is addressed: `doc:<sha256>` for the document, and `[start, len)`
byte spans for the evidence. Example:

```sh
curl -s "http://127.0.0.1:8477/docs?q=treasure&limit=1"
curl -s "http://127.0.0.1:8477/doc?sha=6c37a18a…"
curl -s "http://127.0.0.1:8477/refs?q=alice&limit=3"
curl -s "http://127.0.0.1:8477/slice?sha=6c37a18a…&start=0&end=120"
```

## Performance (read this before wiring a system)

- **Source endpoints are fast** (`/docs`, `/slice`, `/health`): the checkpoint is
  read once.
- **Read-tier endpoints** (`/doc`, `/refs`) decode the shard `.phb` files. The
  first call after a start **cold-builds in ~40–110 s**; then it is cached for
  **5 min**. While the read pass is still running the cache can be up to 5 min
  stale (or force `GET /reindex`).
- After the read pass finishes, **restart the door** for one complete snapshot.
  (Next optimization: prebuild `zenodotus-door-read.json` so cold start is
  instant — not implemented yet.)

## Today’s coverage (be honest with a customer)

The current read pass ran **gate-off, lexicon-off** and capped at 200 KB/doc. So
the door serves the parse/claims/activation, but **not yet**:

- the gate's read-act entries (Tier 1 claim records),
- hyperlexicon aliases,
- frames / resolved `time` referents,
- Tier 2 (activation/lexicon/sameness/falsifiers).

Those are re-derivable from the stores without re-reading; the door will grow the
same endpoints when they land. `/doc.read` is `null` for any document not in the
pass (over-cap docs are deferred to the big-doc pass).

## Updating every system that uses the fold

The door is a **giver**; a system's use of it is the licence. Each system keeps
its own address discipline (`doc:<sha>` + spans) and stops reading the corpus
locally. Add to each system's env:

```sh
ZENODOTUS_DOOR=http://127.0.0.1:8477
```

Then map local reads to door calls:

| instead of (local) | call (door) |
|---|---|
| scan the corpus dir for documents | `GET /docs?q=…` |
| open a corpus file and parse it | `GET /doc?sha=…` (already read) |
| find a name/referent | `GET /refs?q=…` |
| quote a span verbatim | `GET /slice?sha=…&start=…&end=…` |
| store a local path as identity | store `doc:<sha256>` |

**Per system:**

- **the fold / holodeck surface** (reading/research surface): its shelf reads
  `GET /docs`; its document doorway reads `GET /doc`; a facing-page SOURCES row
  carries `doc:<sha>` + byte offset and fetches `GET /slice`. `[S#]` tags point
  at these addresses; `[M]` stays the mouth's own prose (never grounded).
- **khora** (perceiver): already-read material is served from `/doc`/`/refs`
  instead of re-reading; new reads append to the stores and the door sees them
  (up to the 5 min cache).
- **janus** (reasoner): consumes `/refs` + `/slice` for facts and byte evidence;
  it never needs the corpus locally.
- **penelope** (keeper/judgment): cites `doc:<sha>` + spans; no judgment change.
- **the proxy `mjs` / TUI / browser surfaces**: `[S#]` grounding resolves through
  `GET /slice`; the proxy can expose the door as a document provider.
- **foldcode** (the fork): register the door as a tool/endpoint in its doorway
  plugin; same env var.

**Rollout order (safe):**

1. Start the door beside the read pass (`node serving/door.mjs`).
2. Point **one** consumer (the fold surface) at `ZENODOTUS_DOOR`; verify a
   `/docs` → `/doc` → `/slice` round-trip resolves a `[S#]` to real bytes.
3. Move janus/penelope reads next; they only consume addresses.
4. Leave khora reading new documents (its output feeds the same stores).
5. When the read pass completes, restart the door and re-run the round-trip.
6. Keep the corpus server-side; only `/slice` spans cross the wire.

**Exposure:** the door binds `127.0.0.1` (no auth). To put it on a network, put
a reverse proxy with a token in front; do not bind `0.0.0.0` directly.

## Source of truth

- The door is in this repo (`serving/`); the stores live in the sibling
  `zenodotus-pharos/` (`.phb`, binary, append-only). Commit the door, not the
  stores.
- The address grammar matches the ingest contract: `doc:<sha256>` and
  `path#bSTART-END` byte spans (`INGEST-OUTPUT-CONTRACT.md`).
