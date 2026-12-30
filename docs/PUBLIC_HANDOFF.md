# CNTKNW public release handoff

Updated 30 December 2026 · [Live site](https://cntknw.com) · [Build and tests](../splash/README.md) · [42-issue tracker](REVIEW_TRACKER.md) · [Next session](AGY_HANDOFF.md)

## Which checkout to use

| Work | Branch | Build | Result of a normal Git push |
| --- | --- | --- | --- |
| Public website | `release/public-splash` | `node splash/build.mjs` | Vercel production |
| Original React workspace | `main` | `npm run build` | Preview |
| Public change under review | Topic branch based on `release/public-splash` | Same as public website | Preview |

GitHub still defaults to `main`. Vercel project `cntknw` in `heislazis-projects` tracks **release/public-splash** for production. Verified by saving and reloading [Branch Tracking](https://vercel.com/heislazis-projects/cntknw/settings/environments/production). The switch leaves the current deployment in place. The first subsequent automatic production push still needs observation.

## Deploy and recover

1. Run `git fetch origin`, `git status -sb`, `git branch --show-current` and `git rev-parse HEAD origin/release/public-splash`. If the clone only tracks main, fetch `git fetch origin refs/heads/release/public-splash:refs/remotes/origin/release/public-splash`. Preserve other worktrees and private files.
2. For review, create a topic branch from the public branch with `git switch -c review/my-change origin/release/public-splash`. Run the [public checks](../splash/README.md) and inspect desktop and phone layouts. Push the topic branch for a preview. Set the PR base to `release/public-splash` explicitly.
3. **Merging into or pushing directly to the release branch publishes automatically.** Use an approved merge or, from an up-to-date release checkout, `git push origin release/public-splash`. No manual promotion is normally needed. Never promote a main preview to the public domains.
4. Compare `git ls-remote origin refs/heads/release/public-splash` with the production deployment commit in [Vercel](https://vercel.com/heislazis-projects/cntknw/deployments). Require READY and the correct domain assignments. Check both hosts and the feature you changed. A successful homepage alone missed the previous broken release.
5. If a wrong build goes live, roll back in Vercel to a verified **public** deployment, then check both domains. Inspect branch tracking, build command, output directory and logs. Revert the offending change through Git, rerun checks and verify automatic domain assignment has resumed. Avoid force pushes. A rollback can restore older content or cache behavior.

## Last verified release

- [6860384](https://github.com/HeisLazi/cntknw/commit/6860384) shipped all six review phases and the email callback fix. The [tracker](REVIEW_TRACKER.md) records the individual checks and their limits.
- [cf3a0f1](https://github.com/HeisLazi/cntknw/commit/cf3a0f1) is the verified public dependency release. Vercel deployment `dpl_HHYq33w37JvGdb2Uwv1J3UmgHNXe` restored the correct site after the old main tracking rule briefly served the React build. All 293 generated public files matched the previous build. Ten checks per live host passed. Recheck current SHA before rollback.
- [07cb492](https://github.com/HeisLazi/cntknw/commit/07cb492) is the corresponding main update. GitHub reported zero open alerts after all 32 fixes. Full and runtime npm audits passed. [CI](https://github.com/HeisLazi/cntknw/actions/runs/52655466601) passed. Local verification included 691 unit tests passed, one existing jsdom redirect skip covered by Chromium, and 102 Chromium tests passed. These results describe that commit.

## What visitors get

- The fresco offers Enter and direct Gallery, Library and Study links. First online entry through Enter offers guest access or sign-in. The Passage also names all three destinations. Desktop supports left-edge hover, artwork click, wheel and keyboard navigation, plus the Q or middle-button shortcut.
- [Library](https://cntknw.com/Navigate.html#library) has 1,371 catalogue records. The offline bundle has 12 original texts and 16 additions. Other records can link out to Gutenberg. Reading desk, Archive, Collections and Dictionary support returning to sources. Quick search and time/place search share filters. The globe loads on demand. Read in pages or continuous scroll, listen where available, and keep Study alongside the book.
- [Gallery](https://cntknw.com/Navigate.html#gallery) has 59 distinct works. Eighteen have museum metadata. The other 41 have individual descriptions and unknown artists. Three museum works overlap the 44 curated picks. The masonry viewer supports boards, detail annotations and saving to Study with source credit. The 3D prototype stays out of production.
- [Study](https://cntknw.com/Navigate.html#study) collects source-linked passages, artwork regions and notes. Forma holds Nodus boards. Board, Map and Read present the same work. Draft recovery, visible connections and return links were part of the review.
- Lazi’s List includes Metamorphosis, Meditations, The Republic, Thus Spake Zarathustra, Inferno, White Nights, The Souls of Black Folk, Tao Te Ching and Apology. All nine have curated jackets in selection.json. Copy both IDs and jacket metadata from approved exports. White Nights is read separately from Gutenberg 36034, with the complete collection available through TXT download. Sacred texts has six entries, Philosophy ten and Africa & the diaspora three. These collections overlap. Inferno has 34 cantos. The Bible and Qur’an have section navigation.

## Interaction checks for the next handoff

- **Library.** Check recent reads, favourites, shelf ordering and moving books. Verify the timeline uses original publication dates and preserves search. Test a bookmark and a saved quote after changing text size or switching between Focus, Split and Compare. Distinguish the original PDF page from the reflowed reading position.
- **Gallery.** Check both masonry widths and keyboard order. On mobile try pinch, swipe, blurred background and full-screen controls. Save an oval or rectangular region to the journal or board, toggle annotations, then reopen the source from Study. Confirm the title, artist and institution survive saving. Desktop supports wheel and arrow navigation.
- **Study.** Start with a clean guest profile. Confirm a draft survives closing and reopening the same Nodus. Connect a quotation to an artwork detail and check both Map and Read. Try font and size controls, layers, image cropping, custom brushes and the colour wheel. In the touch drawing surface check one-finger drawing, two-finger pan and zoom, two-finger undo and three-finger redo.
- **Accounts.** Check Google and email separately. Confirm signup, password reset and sign-out. On a test phone import a small book, add a journal note and confirm both arrive on a second signed-in device. Close an open reader before checking incoming edits. Use the previous copies controls only with disposable work.

## Personal work and accounts

Import TXT, PDF, EPUB, CBZ or image ZIP files. PDF page view preserves the original. Read as text uses extracted text or local English OCR with up to three pages of lookahead. EPUB reflows text. Image comics remain page-based. Device narration depends on installed voices. See [format limits and recovery](../splash/README.md).

Guests store work in the current browser and origin. Signed-in users can sync supported work and media through the dedicated CNTKNW Supabase project. Use Account → Previous copies for recovery. Confirm which copy is current before resolving a conflict. Never clear a visitor’s browser storage as a troubleshooting shortcut.

## Changes and risks

Gutenberg 1452 has been removed from selection.json, the theme, bundled files and offline manifest. The reader migrates favourites and recents for both previous catalogue layouts. Stable book IDs retain other saved data. Never recycle IDs. The service worker moves existing offline downloads into the cache used by the reader and drops that retired URL. A device must reconnect to receive the new worker. No private uploads are removed.

The collector uses browser-local changes first. A fresh browser shows the published defaults. Review Copy Desk exports before transferring numeric book and art IDs to selection.json. Do not publish the entire export, personal uploads, or storage snapshots. Artwork labels are one-based but internal original IDs are zero-based. Museum IDs are 100000 plus the Met object ID. Books use Gutenberg IDs. Keep library additions separate from Lazi’s List.

## Cover system

The three approved prototypes are built into the shared jacket renderer (`splash/covers.js` and `splash/covers.css`) with uniform `2/3` cover proportions. Inferno (`1001`) uses terracotta descending rings (`POETRY / I`), Tao Te Ching (`216`) uses green crossing waves (`PHILOSOPHY / II`) and The Souls of Black Folk (`408`) uses cream overlapping ellipses (`ESSAYS / III`) as edition covers (available via `Edition cover` reset). All nine books on Lazi’s List (`5200`, `2680`, `1497`, `1998`, `216`, `408`, `1001`, `1656`, `36034`) now have owner-selected curated artwork jackets in `selection.json` (including Artwork 85 for `408`, kept outside the 44 selected Gallery artworks unless added separately). Other catalogue books without bundled local `covers/*.jpg` files replace remote Gutenberg fallback URLs with deterministic, ID-based local variants drawn from these compositions and palettes, with lazy `IntersectionObserver` rendering beyond the initial visible batch so the full grid stays fast and offline-ready. Imported books (`id <= 0`), the 24 bundled local `covers/*.jpg` edition covers, personal overrides and edition/list resets are preserved. The service worker shell cache is bumped to `cnt-shell-type-31` (`cnt-reading-3` unchanged). Keep commercial books out of the public bundle without redistribution rights. The editor wants to supply public copy personally.

## Remaining checks

Test real devices for gestures, the on-screen keyboard, offline edits, large media, account switching and conflicting edits. The prior browser checks used simulated widths. Recovery and confirmation used a test alias and real hosted requests. The complete email-to-browser flow still deserves a separate device pass. Citation text matched the clipboard but file download completion was unconfirmed. Preserve the owner’s wording and curated picks. Voice quality and 3D work are deferred.

Historical specifications, audit reports and sealed v0.2 files retain their original dates and scope.
