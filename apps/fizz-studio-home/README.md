# @fizzranked/studio-home

Vite + React **FizzRanked shell** hosting the **Fizz Studio** silo (`PRD-V02-004b` digest parity, `PRD-V02-005b` Ranked ⊃ Studio IA, `PRD-V02-005c` catalog cutover, rebase stage `PRD-V02-005d`, document plane [`PRD-V02-005e`](../../docs/v0.2/PRD-V02-005/PRD-V02-005e.md), `GB4-PRIM-020`–`023`, `GB5-PRIM-020`–`037`, `GB5C-PRIM-030`–`033`, `GB5D-PRIM-030`, `GB5E-PRIM-030`–`032`). Talks to the loopback adapter only; compares digest strings to the Rust pin — **no** client-side hash of `semantic_body`.

**Rebase (`005a.2` / `005d`):** pins under Studio graph **`2026-12-10.1`** ([`tmp/v02-005a2/rebase-lock.json`](../../tmp/v02-005a2/rebase-lock.json)). Prior UI lineage: [`005b`](../../docs/v0.2/PRD-V02-005/PRD-V02-005b.md) / [`005c`](../../docs/v0.2/PRD-V02-005/PRD-V02-005c.md); rebase impl [`005d`](../../docs/v0.2/PRD-V02-005/PRD-V02-005d.md) (lifecycle only in those headers — do not treat old `tmp/v02-005b/` / `tmp/v02-005c/` gate logs as `005d` proof).

| Item | Value |
|---|---|
| Dev URL | **http://127.0.0.1:5173** |
| Adapter (default) | `http://127.0.0.1:3010` via `VITE_STUDIO_ADAPTER_URL` |
| Journey pin | `811ea7027bf4363a83759cf217a007a1cbd77256753c6db93978fc7dfc0b37a1` |
| Seeded catalog `project_guid` | `6982c608-4fd6-520f-92ad-d6a57e7748fa` |
| Package | `@fizzranked/studio-home` |

Handoffs: `tmp/v02-004b/handoffs/B-HOME.md` (004b modes); `tmp/v02-005b/handoffs/B-SHELL.md`, `B-DESK.md` (Ranked routes + desk); `tmp/v02-005c/handoffs/B-HOME-C.md` (catalog library + GUID routes); `tmp/v02-005d/handoffs/B-DOC-D.md` (rebase index + DX under `2026-12-10.1`); `tmp/v02-005e/handoffs/B-HOME-E.md` (sidebar IA + `none`/`add`).

## Product topology (005b + 005c)

```text
FizzRanked shell          →  /levels
Fizz Studio silo          →  /studio, /studio/project/:projectGuid
Workbench desk            →  /studio/workbench
```

Route identity is **catalog `project_guid` (UUID) only**. The witness fixture label `asu-instrument-journey` is bootstrap metadata — **not** a `/studio/project/…` segment after `005c` cutover.

`/work/:mode` remains a **compat redirect** to the workbench (`GB5-PRIM-024`); primary authoring IA is the studio → project → workbench path.

## Cursor DX (author walkthrough)

Prereq: **adapter running** on `:3010` with sqlite catalog (see [`apps/fizz-studio-adapter/README.md`](../fizz-studio-adapter/README.md)).

**Terminal A**

```powershell
cd C:\Users\coleg\Documents\FIZZ\fizz-ranked
$env:FIZZ_PROJECT_CATALOG_DRIVER = "sqlite"
$env:FIZZ_PROJECT_CATALOG_URL = "file:./tmp/v02-005-catalog/studio-catalog.sqlite"
$env:FIZZ_PROJECT_DOCUMENT_DRIVER = "sqlite"
$env:FIZZ_PROJECT_DOCUMENT_URL = "file:./tmp/v02-005-document/studio-document.sqlite"
pnpm ranked:studio:adapter
```

**Terminal B**

```powershell
cd C:\Users\coleg\Documents\FIZZ\fizz-ranked
pnpm ranked:studio:home
```

Equivalent: `cargo run -p fizz-studio-adapter` and `pnpm --filter @fizzranked/studio-home dev`. Root `pnpm studio:*` aliases match `ranked:studio:*`.

**Browser:** open **http://127.0.0.1:5173** (lands on `/levels`).

Expected UX (catalog-backed slice):

1. **Levels** (`/levels`) — publish readiness readout stub; lists catalog rows from `GET /v1/projects` where implemented.
2. **Studio library** (`/studio`) — projects from adapter catalog (`GET /v1/projects`); each link targets `/studio/project/<project_guid>` (see `data-testid="project-guid-…"` on the seeded row).
3. **Project home** (`/studio/project/:projectGuid`) — e.g. **http://127.0.0.1:5173/studio/project/6982c608-4fd6-520f-92ad-d6a57e7748fa** — `POST /v1/projects/:project_guid/open`; digest banner (`data-testid="digest-text"` → pin prefix `811ea702…`); header shows guid (`data-testid="header-guid"`), never the fixture slug.
4. **Slug refuse** — `/studio/project/asu-instrument-journey` redirects to `/studio` with `data-testid="route-slug-refusal"` (fixture id is not route identity).
5. **Open workbench** → `/studio/workbench` — desk regions (source / compose / align / arrange / preview / tape); shell transport footer when on workbench.
6. Ingest / publish chrome call adapter propose + command routes; mutating outcomes show adapter tags (no optimistic Accepted).
7. Shell tab / route / scrub / tape view changes are **session-only** — semantic digest unchanged on navigation focus.

There is **no** hardcoded `LOCAL_FIXTURE_PROJECTS` authority in the home app after `005c`; the catalog API is the library source of truth (`Q-012` honesty: local host address, not cloud ownership). After `005e`, sidebar panels bind to document emptiness probes — empty collections show `none`/`add` (or typed refusal), not blank chrome; document persistence is **host storage only** ([`FAIRNESS-WITNESS-005e`](../../docs/v0.2/PRD-V02-005/FAIRNESS-WITNESS-005e.md)).

## Build and unit tests

```powershell
pnpm --filter @fizzranked/studio-home test
pnpm --filter @fizzranked/studio-home build
```

Brand assets: `public/brand/**` (from `assets/brand`; verified by `pnpm ranked:brand:check`).

## Env

| Variable | Purpose |
|---|---|
| `VITE_STUDIO_ADAPTER_URL` | Adapter base URL (default `http://127.0.0.1:3010`) |

## Coordinator gates

With adapter on `:3010`:

```powershell
pnpm ranked:rebase:check
pnpm ranked:check
pnpm ranked:catalog:check
pnpm ranked:document:check
pnpm ranked:studio:check
node scripts/v02/check-rebase-lock.mjs
node scripts/v02/check-ranked-shell.mjs
node scripts/v02/check-project-catalog.mjs
```

**Primary `005d` gate:** `pnpm ranked:rebase:check` (B-LOCK script + `ranked:check` + `ranked:catalog:check`). Adapter on **:3010** with sqlite catalog env required before running.

Documented in [`docs/v0.2/README.md`](../../docs/v0.2/README.md) (Ranked shell, **rebase cutover**, and **document plane** slices).

## Honest gaps

- Levels / cloud user surfaces are stubs; full Ranked product shell is out of scope for `005b` / `005c`.
- Catalog `project_guid` does not close `Q-012` (tenant/cloud ownership); Neon is an optional driver only.
- No WebGPU paint bridge; presentation labels come from adapter `presentation` / desk projections.
- See B-SHELL / B-DESK handoffs for deferred panel polish and decorative WAVE chrome.

## Related

- Adapter: [`../fizz-studio-adapter/README.md`](../fizz-studio-adapter/README.md)
- v0.2 index: [`docs/v0.2/README.md`](../../docs/v0.2/README.md)
- Fairness (004): [`docs/v0.2/PRD-V02-004/FAIRNESS-WITNESS.md`](../../docs/v0.2/PRD-V02-004/FAIRNESS-WITNESS.md)
- Fairness (005): [`docs/v0.2/PRD-V02-005/FAIRNESS-WITNESS.md`](../../docs/v0.2/PRD-V02-005/FAIRNESS-WITNESS.md) · document plane: [`FAIRNESS-WITNESS-005e.md`](../../docs/v0.2/PRD-V02-005/FAIRNESS-WITNESS-005e.md)