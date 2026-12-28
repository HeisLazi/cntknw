# CNTKNW release build

Run from this directory with Node 22 or 24. No package installation is required for production.

    node build.mjs
    node verify.mjs
    node serve.cjs

Open http://127.0.0.1:8804/ with that port free. The production command from the repository root is node splash/build.mjs. Vercel serves only splash/dist. Do not edit generated output or commit it.

## Local editorial tools

Install parse5 7 and acorn 8 in a separate tools directory and point NODE_PATH at its node_modules, or use a checkout with those dependencies available. Run node desk.mjs then node serve.cjs. The local build adds /Copy.html#books, /Copy.html#art, /Edit.html, /Identity.html and /CoverProof.html. Running the production build again removes those generated pages. Keep the same host and port to retain browser drafts. Avoid running two servers on the same port.

## File map

- entrance.html, Navigate.html and bridge.js handle entry, navigation and cross-space links.
- Reader.html, device-reader.js, book-import.js, covers.js and covers.css implement the reader, local edition jackets (replacing Gutenberg fallback images with deterministic offline covers) and jacket editor. Gallery.html and catalogue.js handle boards. Study.html hosts Forma and Nodus.
- selection.json supplies public IDs and edition metadata. selections.mjs applies these during the build. Its replacement anchors must match the generated pages. Update verify.mjs intentionally when changing expected selections.
- editions contains complete Gutenberg files including licence notices. Preserve their notices and confirm redistribution rights for any additions. Keep text sizes in LF bytes.
- offline-build.mjs creates reading.json. sw.js and lexicon.js must agree on cache names. Bump the shell version after changing cached assets.
- release.mjs handles metadata and sharing. desk.mjs and inventory.cjs generate the local review tools separately.

See the [handoff](../docs/PUBLIC_HANDOFF.md) for current totals, limitations, deployment and next work.

## Mobile preview

The release build also generates /mobile/index.html from splash/mobile. Open /mobile/index.html?trigger=menu&space=gallery#study for artwork Study. The normal entry points remain unchanged. This opt-in preview shares origin storage with the reader. Its catalogue snapshot and prototype navigation are separate. Device testing is still in progress.

Run node board-touch.test.cjs from splash/mobile to test gesture handling. Rebuild after editing the mobile sources. Keep generated pages, QR codes and device-specific servers out of Git.

### Mobile Study
Open a Nodus in Board to arrange work or use Connect to link two cards. Toggle Map for the spatial view, or choose Read for a list. The views share the same work in this browser. Gallery can save artwork directly to a Nodus. Desktop users enter Study through Navigate.html#study to keep space navigation available.

### Desktop Study
Board and Read share the same archive as the phone layout. Drag from the sidebar into an open Nodus or onto its Forma card. Use Connect to link two cards. Use Map for the grid, Ctrl + wheel to zoom, and drag empty space to pan. Desktop positions are separate. The Forma menu includes Classic view.
In Read, A− and A+ adjust text from 80% to 200%. Select the percentage to reset. The setting is saved in this browser.
Use Aa in Study Read to search and preview the Library typefaces. The browser remembers this font separately from book preferences and saved note formatting.

On desktop, open the Passage and scroll the wheel to cycle through spaces. Middle-click, Space or Enter opens the selection. Escape cancels. With the menu closed, holding Q or the middle button still opens the radial menu.
Hover over the left handle or the left edge of the screen for the floating Passage. Click the artwork in the top-right header to keep the menu open on the right. Help below the three spaces shows tips for the current workspace.
In the desktop Gallery viewer, use the wheel or left and right arrows to move within the current collection or board. The blurred background setting is shared with mobile in the same browser.

### Desktop workspace

The build embeds workspace.css and workspace.js in the desktop pages. Passage and artwork Study share Ink and Ivory through the local cntknw.workspace.theme preference. The Board brush picker groups stroke samples separately from stroke settings. Desktop sliders reuse the mobile reader styles.

### Local book imports

Desktop Add book and mobile Library filters → Add books use formats.js and book-import.js. TXT cleanup runs when opening the book, including earlier imports. EPUB uses the spine and extracts text only. PDF keeps the original plus selectable text when available. CBZ and image ZIP archives use natural page order. Scans open as images without OCR. Encrypted files, CBR and Kindle formats are unsupported. Page-view position stays on the device. Run node check-imports.mjs alongside node verify.mjs.

### Scanned PDFs

Read as text uses local English recognition when the page lacks usable text. The reader prepares up to three following PDF pages in sequence, shares in-flight scans with page turns, and holds six recent results in memory. Only visited pages enter reading history. Closing the reader or jumping elsewhere stops scheduling the previous batch. The browser can suspend background work.

### Accounts and sync preview

Routine updates run automatically. An open reader defers applying incoming changes until it closes. Independent edits can still upload. Account keeps previous copies and recovery controls for conflicting edits.

The first online splash click opens Account.html?welcome. Guests keep local work and can opt into an account later. Returning visits skip this prompt. The sign-in background uses the fresco with reduced-motion support.

Supabase schema lives in accounts/workspaces.sql and accounts/sync.sql. Apply only once, in that order. Use the publishable key in accounts/sync.js. Do not put provider secrets in this repo. Configure the production Site URL and allow the exact /Account.html callback for each origin in Supabase. Configure email delivery before public signup. Google and Apple are displayed only when enabled in the provider settings.

Automatic sync checks local changes after a short idle period and checks the remote revision every 30 seconds while visible and on return. Guest data stays separate on each device. The first device can seed an empty account. Other devices keep guest work for sign-out. Concurrent changes to the same field or list require choosing a copy. Versions and files in private storage currently have no automatic expiry. Large libraries can consume storage and device memory. Test with two real signed-in browsers, including offline edits, account switching and expired sessions, before release. Run node accounts/check.mjs for the simulated transfer tests.
