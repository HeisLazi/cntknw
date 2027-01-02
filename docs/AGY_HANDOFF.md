# CNTKNW next-session handoff

Updated 30 December 2026 · [Public runbook](PUBLIC_HANDOFF.md) · [Build and tests](../splash/README.md) · [Review evidence](REVIEW_TRACKER.md) · [Open site critique](SITE_CRITIQUE_2027-01-02.md)

**Start on `release/public-splash` for the website. Every push there targets production.** Use a topic branch from that branch to preview work, and check the PR base before merging. GitHub defaults to `main`, which contains a separate React workspace. The old manual preview-to-production workflow is retired.

## Current position

- The public baseline is `cf3a0f1`. Main’s dependency fix is `07cb492`. Fetch and inspect the current refs, status and worktree before editing. The Vercel branch change lives in project settings.
- The cover system, mobile experiences, desktop parity work, accounts, automatic sync, imports and all six review phases have shipped. The previous cover implementation brief is complete. Preserve nine curated book jackets and 44 art picks, personal overrides and the three edition designs.
- Visitors can enter as guests. Keep personal data, provider secrets and local Copy Desk pages out of the public output. Browser drafts depend on origin and port. Never copy a raw editorial export into the release.
- All 32 original GitHub dependency findings cleared. Use the public checks for the website and the root suite for shared dependency or React changes. The two builds have different entry points.

## First checks on the next approved change

1. Read the runbook and inspect the current site before changing it. The owner prefers visual comparisons and controls public-facing wording. Preserve the desktop design while checking touch behavior separately.
2. Review the [remaining checks](PUBLIC_HANDOFF.md#remaining-checks). Prioritize real phone and PC sync, password recovery through a browser, and file downloads when working on those areas.
3. After the next authorized production push, verify Vercel selected the release SHA automatically, then test both domains. A manual production promotion should no longer be part of routine publishing.
