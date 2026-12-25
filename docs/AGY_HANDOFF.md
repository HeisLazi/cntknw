# AGY handoff — CNTKNW cover release

The owner approved all three cover designs. Implement the new defaults, review them visually, then deploy to cntknw.com. Mobile is the next separate task. Voice quality is deferred. This handoff contains no implementation of the new defaults.

## Starting point

- Live code baseline 0e6347c on HeisLazi/cntknw, branch release/public-splash. Work in work/public-release/splash relative to the Codex workspace. Fetch and verify branch and status before editing. Leave main and the separate D:/Projects/cntknw development tree alone.
- [Previous release handoff](PUBLIC_HANDOFF.md) and [build instructions](../splash/README.md). The current local preview is http://127.0.0.1:8804/CoverProof.html#shelves served from work/rain-test/dist. That is a separate working copy. Sync changes deliberately. Avoid overwriting the local desk or browser data.
- Live totals are 1,371 records, nine selected books and 44 selected artworks. The current release already includes PDF reflow, device speech, higher contrast filters and four custom jackets. Do not reset those choices.

## Implement next

1. Inspect splash/identity/CoverProof.html at full size and on shelves. Preserve the three approved compositions exactly where possible. Inferno (1001) uses terracotta descending rings, Tao Te Ching (216) uses green crossing waves and The Souls of Black Folk (408) uses cream overlapping ellipses. The proof currently injects a temporary shelf. Build the actual defaults into the shared jacket renderer instead.
2. In splash/covers.js replace Gutenberg fallback images for catalogue books with consistent local designs derived from these compositions. Use stable IDs, not random render order. Fit long titles and author names. Keep rendering lazy for the full grid and usable offline. Do not alter imported books or personal overrides. Check paint, choice, original, the reset controls and shelf clones. Use covers.css for shared styles.
3. Keep the four owner-selected jackets and crop data in splash/selection.json under covers for 5200, 2680, 1497 and 1998. Personal overrides take priority. The owner will choose additional art in http://127.0.0.1:8804/Copy.html#books using Selected and Change cover. Do not invent those picks. Copy Desk edits are browser-local. Carry approved cover metadata as well as IDs into selection.json, never publish a raw export. selections.mjs injects published defaults at build time.
4. Keep the proof, Copy Desk and editor local. Check offline-build.mjs and sw.js for new assets and bump the shell cache. Update verify.mjs and release docs.

## Acceptance and publishing

From splash run node build.mjs and node verify.mjs. Use node desk.mjs for local review only, then rebuild production. Visually check All books, Collections, Lazi’s List, search, the Copy Desk and reset behaviour. Test long titles, duplicates, offline use and all four existing custom jackets. Check counts and compare screenshots against the proof. Never claim unrun tests.

Commit only intended files and push release/public-splash without force. This triggers a Vercel preview. Match its commit SHA and wait for READY. Create a production deployment for project cntknw from that deployment ID, as direct preview promotion previously returned 422. Verify the production SHA and inspect https://cntknw.com/Reader.html#collections in a fresh browser. Confirm local and remote Git match. Do not publish desk tools or private files.

## After the release

Plan mobile separately with the owner. Start with real narrow-screen inspection of the splash, Passage, shelves, filters, reader and Study. Check touch navigation, horizontal overflow, readable text, safe areas, keyboard behaviour and access to controls without hover. Keep the approved desktop experience intact.
