# CNTKNW — Personal Knowledge Museum & Study Studio

## [CNTKNW v1](https://cntknw.com)

Explore **1,371 book records and 59 artworks** across Library, Gallery and Study. Organize books on shelves and art on boards, read or listen, annotate passages and image details, and connect ideas on a Nodus. Lazi’s List includes nine books with curated jackets and 44 artworks.

Guests keep work in the current browser. Signing in enables automatic sync across devices. Personal imports support TXT, PDF, EPUB, CBZ and image ZIP. Scanned PDF pages can use local English text recognition. Some books and audio need a network connection.

**Website deployment.** Vercel automatically publishes `release/public-splash` to [CNTKNW](https://cntknw.com). GitHub defaults to `main` for the separate React app. Use a topic branch based on `release/public-splash` for a website preview and explicitly target that branch in the PR. Merging publishes the site.

[Release runbook](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/PUBLIC_HANDOFF.md) · [AGY handoff](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/AGY_HANDOFF.md) · [Public build](https://github.com/HeisLazi/cntknw/blob/release/public-splash/splash/README.md) · [42-issue tracker](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/REVIEW_TRACKER.md)

## Original React application

The sections below describe the root `src/` project. Its local-only storage, tests and roadmap apply to that application. For live site behavior and deployment, use the links above.

CNTKNW is a local-first, offline reading and annotation environment. It treats PDFs and artworks as objects in a personal knowledge museum: you read, you write in a continuous journal bound to exact page locations, you annotate, you draw, and you study on a Zen workspace that projects your work without duplicating it.

> **Status: active development.** CNTKNW has a tested working vertical slice, but the broader product and roadmap are unfinished. This repository documents ongoing engineering work; it is not presented as a finished release.

## React workspace features

The React vertical slice is complete through **Phase 3 (annotations & drawing)** and **WORKSPACE UX-1 (Zen study desk)**:

- **Import a PDF** into a local library.
- **Read** with exact resume: reopening a source returns you to the same page and scroll position.
- **Write** in a continuous, source-bound journal. There is exactly one canonical journal per source; other views are projections, not duplicate stores.
- **Annotate** with text highlights and rectangular region tools. Annotations are keyboard-accessible, delete only after confirmation, and anchored with rotation-aware canonical geometry (ADR-0007).
- **Draw** freehand vector drawings in canvas-local drawing blocks backed by a typed SVG editor.
- **Study** in the Zen workspace: split/focus modes, an infinite whiteboard projection of the canonical journal, and a fully local Pomodoro timer.

All of the above is verified by the test suites described below.

## Feature highlights

- **PDF reading + exact resume.** PDF.js runs from a locally bundled worker; no CDN. Reading position, scale, and rotation are persisted.
- **Continuous page-provenance journal.** The journal is one canonical stream per source. Blocks inherit exact source locations (the Folio Margin, ADR-0006). Projected views — such as the whiteboard — reference the same underlying blocks.
- **Annotations.** Text highlight and region tools produce asset-bound, rotation-aware geometry. Deletion requires confirmation. Geometry is canonical per ADR-0007.
- **Drawing.** Drawing blocks store a typed canvas-local vector model and render with a lightweight SVG freehand editor.
- **Whiteboard.** An infinite, pan/zoom surface that projects the canonical journal. Conflicting edits are resolved by preserving both truths rather than overwriting (latest implementation: UX-1 S7).
- **Pomodoro.** Fully local, zero network, no per-second writes; timer state is durable but not chatty.
- **Offline by design.** Fonts, PDF workers, and all runtime assets are bundled locally.

## React app storage

Everything lives in IndexedDB on your machine. There is no cloud sync, no telemetry, no analytics, and no remote dependency. The app is designed to work offline after the initial page load.

## Architecture & concurrency guarantees

- **Domain contracts** are authoritative Zod schemas in `src/domain/`.
- **Mandatory optimistic-concurrency guards:** every repository mutation carries a `ConcurrencyGuard`; last-write-wins is a compile error (ADR-0003).
- **Two contract-identical adapters:** an in-memory adapter for fast unit tests and a Dexie/IndexedDB adapter for the browser.
- **Schema versioning + transactional migration:** legacy v1 data is read-only and migrated forward.
- **Design tokens** are the styling source of truth; components consume tokens rather than ad-hoc values.

See `docs/CNTKNW_Documentation_Index.md` for the ADR reading order.

## React app verification

Dependency maintenance baseline, 30 December 2026. All 32 original Dependabot findings cleared. [GitHub CI](https://github.com/HeisLazi/cntknw/actions/runs/52655466601) passed. The local suite also exercised Chromium.

- **Type check:** pass
- **Lint:** pass
- **Unit tests:** 46 files / 691 passed / 1 skipped
- **E2E tests:** 102 passed / 0 skipped (Chromium)
- **Build:** pass
- **Full and runtime npm audits** 0 vulnerabilities

Coverage includes persistence across reload, rollback behavior, revision conflicts, annotation geometry correctness, drawing block persistence, and zero-network user journeys.

Use Node 22.22.2+ on 22.x, 24.15.0+ on 24.x, or 26+ for jsdom 31. From the repository root run the following.

    npm ci
    npx playwright install chromium
    npm run verify
    npm audit --omit=dev
    npm audit

`verify` runs type checking, lint, unit tests, Chromium tests and the build. The existing skipped jsdom root redirect is covered by Chromium. CI runs a subset. Keep the full local run for release evidence.

## React development setup

```bash
npm ci
npm run dev
```

Then open the local Vite URL in Chromium or a Chromium-based browser.

## React workspace limitations and roadmap

- Only Chromium is exercised in automated E2E tests; other browsers are untested.
- No sync or multi-device support.
- Atlas entities are primitives only.
- Read Aloud / TTS / OCR are not built.
- Phase 4 (connections, backlinks, graph/map, argument maps) has not started.
- Soft-delete is partial (NFR-008).
- Dictionary, cross-source search, and map features are not built.

Roadmap (per the Product Design Document v0.2): **Phase 4A connections → 4B graph/map → 4C argument maps**, followed by later phases as approved.

## AI-assisted development disclosure

This project was built with heavy AI assistance: agent-managed development, AI-generated implementation briefs archived in `prompts/`, AI-conducted reviews, and a model-routing operating contract recorded in `AGENTS.md`. The human owner remained the decision-maker and approver. The publication-readiness process is documented in `docs/CNTKNW_PUBLICATION_AUDIT.md` and is summarized in `docs/CNTKNW_PUBLIC_READINESS_REPORT.md`.

## Documentation

Start with `docs/CNTKNW_READ_ME_FIRST_v0.2.md`. The canonical v0.2 package is checksummed and sealed; do not edit those files in place. `docs/CNTKNW_Documentation_Index.md` is the reading guide for ADRs, checkpoint reports, and approved amendments.

## License

CNTKNW is available under the [MIT License](LICENSE).
