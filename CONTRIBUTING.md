# Contributing

**Website deployment.** Vercel automatically publishes `release/public-splash` to [CNTKNW](https://cntknw.com). GitHub defaults to `main` for the separate React app. Use a topic branch based on `release/public-splash` for a website preview and explicitly target that branch in the PR. Merging publishes the site.

[Release runbook](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/PUBLIC_HANDOFF.md) · [AGY handoff](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/AGY_HANDOFF.md) · [Public build](https://github.com/HeisLazi/cntknw/blob/release/public-splash/splash/README.md) · [42-issue tracker](https://github.com/HeisLazi/cntknw/blob/release/public-splash/docs/REVIEW_TRACKER.md)

For website changes run the public build, import, sync and touch checks. Review the rendered result on desktop and at phone widths. For shared dependency changes also run the root suite and both npm audits. Keep private uploads, credentials, local editorial pages and generated output out of Git.

This project uses small, issue-driven changes with independent verification.

## Workflow

1. Start from an approved GitHub issue with an explicit outcome, scope, non-goals, and acceptance criteria.
2. Create a focused branch. Do not combine unrelated work.
3. Keep architecture and product decisions consistent with the repository's authoritative documentation.
4. Add or update tests that fail before the fix and pass afterward.
5. Run the repository's documented verification commands.
6. Open a pull request using the template and attach evidence.
7. Do not merge until review findings are resolved and required checks pass.

## AI-assisted changes

AI agents may plan, implement, or review work, but generated output is not accepted as evidence by itself. The pull request must record which tools were used and what a human or independent reviewer verified.

One implementation agent should own a milestone or bounded issue at a time. Review should be performed independently of implementation where practical.

## Human approval gates

Stop and request approval before:

- changing repository visibility or licensing;
- enabling payments, analytics, or public deployment;
- introducing a paid service or material recurring cost;
- changing authentication, authorization, privacy, or data-retention boundaries;
- performing a destructive migration or deleting user data;
- publishing private source, credentials, personal data, licensed media, or company material.

## Definition of done

A change is done only when its acceptance criteria pass, verification evidence is recorded, documentation is current, and the resulting repository state can be reproduced.
