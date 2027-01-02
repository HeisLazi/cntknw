# CNTKNW site critique, 2 January 2027

[Release handoff](PUBLIC_HANDOFF.md) · [Next session](AGY_HANDOFF.md) · [Earlier 42-issue tracker](REVIEW_TRACKER.md)

**Status:** 55 original findings plus C56. See [Phase 1 verification](PR31_TRIAGE.md) for local results.
**Source:** A visual and interaction review of the live site at cntknw.com. It was the production deploy of `release/public-splash` at `e98c430` ("Load paint alongside globe code and hide uninitialized controls").
**Method:** Cloud browser, guest mode, no account created and nothing saved. Viewports were 1440 × 900, 1024 × 800 and 500 × 844. 500 px was the browser's minimum width, so **true 390 and 360 px phones were not rendered**. Causes are inferred from behaviour, not from reading the code.

## How to use this list

- Work in the [handoff](AGY_HANDOFF.md) order: topic branch from `release/public-splash`, PR targeting that branch. Merging publishes the site.
- The owner controls public-facing wording. Copy changes below (C09, C10, C11 and any label or heading) are proposals: confirm with the owner before shipping new words.
- Some findings overlap earlier tracker rows. Read the linked row first so you don't undo an approved decision.
- Priorities: **P1** serious (fix first), **P2** moderate, **P3** nitpick.
- When a finding is fixed, change its **Status** line to `Fixed in <sha>` and add what you verified, at which viewport. Follow the tracker rule: mark a fix verified only after testing the built UI and checking screenshots.
- "Phone" below means 500 × 844. Recheck phone fixes at 390 × 844 and 360 × 640.

---

## P1 · Serious

### C01 · Uncredited and low-resolution hero art
- **Where:** Passage slides, Study tile in Spaces, Gallery viewer. All sizes.
- **Problem:** The three-figures-in-puffer-jackets image (Study hero) shows "Artist unknown" in the viewer. The Library and Study passage images look soft and blocky at full screen. Many Lazi's List works are contemporary pieces shown with a description instead of title and artist.
- **Fix:** Credit every artist (title, artist, year, source), or replace with licensed or public-domain art. Export passage images at least 2560 px wide and serve a ~1280 px version to phones via `srcset`.
- **Related:** Tracker 06 (descriptions for uncredited works). This finding is about the hero images and licensing, not the labels.
- **Status:** cd0c68a · Partial. Added a linked credit for Jacob Lawrence, Pool Parlor (1942), https://www.metmuseum.org/art/collection/search/488043. Checked it clears mobile navigation and disappears on Library. No verified higher-resolution masters or reuse permissions yet. Library and Study remain unattributed. Local references in board-art/sources.json end in 5493cbd83911ac8363098918996ad2fa.jpg and 3f3f1548596d8fa480acbbae820407cd.jpg. Screenshots credit and next.

### C02 · No real 404 page and no favicon
- **Where:** All routes.
- **Problem:** Any unknown path, including `/favicon.ico`, returns the homepage with a 200. Crawlers see endless duplicate homepages, and browser tabs have no icon.
- **Fix:** Add a 404 page and narrow the catch-all rewrite in `vercel.json` (`"source": "/(.*)"` → `/index.html`) to the routes the app really uses, and add `favicon.ico`, a 32 px PNG and `apple-touch-icon` with matching `<link rel="icon">` tags.
- **Status:** cd0c68a · Local checks passed. Missing page 404. SVG, ICO, 32px PNG, Apple icon, mobile entry, Navigate, Study and Account with a simulated callback query returned 200. Checked the account screen with access denied. Production verified below. Real OAuth round trip and offline entry were outside the routing test. Screenshots 404 and account.

### C03 · Library shows raw catalogue metadata and duplicates
- **Where:** Library › Archive › All books. All sizes.
- **Problem:** Examples: "John F. (John Fitzgerald) Kennedy", "L. M. (Lucy Maud) Montgomery", "Baroness Emmuska Orczy Orczy" (surname twice), "The strange case of Dr. Jekyll and Mr. Hyde" (lowercase, and a second Jekyll and Hyde beside the first), "The 1990 United States Census [incomplete]" plus "The 1990 United States Census" plus "United States Census Figures Back to 1630". Census datasets sit oddly in a literature shelf.
- **Fix:** At import, strip parenthetical full names, dedupe repeated surnames, title-case titles, merge duplicate editions, and filter out datasets by subject or type.
- **Status:** c5f5f00 · Corrected reported names and distinguished Gutenberg 42 from 43. Desktop and 390px search checked. Kept distinct editions and census records to preserve saved references. Shelf grouping remains a design decision.

### C04 · "Inagural" typo on three covers
- **Where:** Library covers for John F. Kennedy's Inaugural Address and both Abraham Lincoln inaugural addresses.
- **Problem:** The cover images read "Inagural Address".
- **Fix:** Correct the cover text, or if the images come from the source unchanged, use a generated CNTKNW cover for these three.
- **Status:** c5f5f00 · Three typeset jackets checked at desktop and 390px. Personal cover overrides remain first.

### C05 · Passage titles missing on slides 2 and 3 at desktop
- **Where:** Home passage (`/#passage`), 1440 × 900.
- **Problem:** "Gallery" shows large on slide 1. After Next, the Library and Study slides showed no large title for over 30 seconds; only the small hover label appeared. At 500 px the titles do show. Screenshot evidence was taken on the Library slide.
- **Fix:** Check the desktop title animation for slides after the first (likely a class that only runs on first load or depends on pointer position).
- **Status:** Fixed locally in 666fbd6. 1440x900 Passage screenshots showed Library and Study at opacity 1 beyond the old timer.

### C06 · Header jumps sideways when the scrollbar appears or disappears
- **Where:** Gallery (All works vs Collections, empty search results) and Library. Desktop.
- **Problem:** The header and nav shift about 14 px whenever the page gains or loses a scrollbar.
- **Fix:** `scrollbar-gutter: stable` on the scrolling container (or `html`).
- **Status:** Fixed locally in 666fbd6. 1280x720 Gallery and Library header widths stayed at 1189px across empty and populated searches. Screenshots checked.

### C07 · First Enter lands on a sign-in form
- **Where:** Home › Enter, first visit, desktop.
- **Problem:** The first click on Enter opens `Account.html?welcome`, so a new visitor's first real screen is a login form with guest mode as a small link above it.
- **Fix:** Send first-time visitors straight into the passage as guests. Offer "Sign in to sync" after they save something.
- **Related:** Tracker 02 chose the current layout. This is a product decision for the owner, not a bug.
- **Status:** b2b165a · Keep the first entry account screen with guest access.

### C08 · Very heavy pages
- **Where:** Gallery grid, Gallery › Collections, homepage.
- **Problem:** All 1,456 Gallery items (and every Public art thumbnail in its Collections row) are in the DOM at once. The accessibility tree alone was about 600,000 characters. The homepage loads the whole passage in an iframe behind the splash.
- **Fix:** Paginate or virtualise the grid (for example 60 at a time, more on scroll), lazy-load thumbnails, and only load the passage after Enter.
- **Status:** cd0c68a · Fixed locally. Gallery appends batches and releases distant image sources while retaining card positions. At 864 works the longest observed task fell from 189 ms to below the 50 ms reporting threshold at 390px and from 209 to 51 ms at 1280px. Through 1,456 works, peaks were 95 and 92 ms. 89 main images retained src at the end. Cards still accumulate. Verified return to top, Collections, viewer and zero initial splash iframes. Screenshots end, top, shelf (390), collections (1280), view and home. Local timings vary with load.

---

## P2 · Moderate

### C09 · Three names for one place
- **Where:** Sitewide.
- **Problem:** "Study" on the splash, passage and tab title; "Study boards" in the Spaces menu and phone tab bar; "Forma" as the board heading.
- **Fix:** Pick one name and use it everywhere (owner to choose).
- **Related:** Tracker 32.
- **Status:** b2b165a · Study in navigation, Forma for the canvas and Nodus for a board.

### C10 · "Archive" means two things
- **Where:** Library tab "Archive" and Study's saved-notes drawer "Archive".
- **Fix:** Rename one (for example Library › "All books" or "Shelves").
- **Status:** b2b165a · Materia for saved Study items. Library retains Archive.

### C11 · Unexplained jargon in the UI
- **Where:** Study ("Forma", "Nodus"), Gallery ("Deep search"), passage ("Look closer", "Find a voice", "Make a mark"), book panels ("Gutenberg · 41 / Online edition", "455 KB").
- **Problem:** The empty Study state says "A Nodus is a board for notes, quotes and art" but not why you'd make one. File sizes and catalogue IDs mean nothing to readers.
- **Fix:** Plain labels for actions ("New board"), keep the poetic lines as subtitles, drop file sizes and catalogue IDs.
- **Status:** b2b165a · Study C with smaller help icon and New board. Book details A retains edition metadata. Checked desktop and 390px.

### C12 · Three toggles for the Study archive; edge tab floats over dialogs
- **Where:** Study, desktop.
- **Problem:** The left-edge "Switch spaces" tab, the × in the panel and the "Archive 0" footer button all relate to the drawer. The edge tab overlaps the open drawer and stays bright on top of the dark overlay while the New Nodus dialog is open.
- **Fix:** Keep one archive toggle, and put the edge tab below modal overlays in z-index.
- **Status:** f220cf2 · Desktop New Nodus scrim hides Spaces until dismissal. Spaces and Archive serve different purposes.

### C13 · Spaces menu opens far from its button
- **Where:** Study and Gallery, desktop.
- **Problem:** The Spaces button is top right; the menu appears halfway down the right edge.
- **Fix:** Anchor the menu under its trigger.
- **Status:** 33ef4b1 · Desktop Gallery and Study menus open at y70 below Spaces. Left edge shortcut unchanged.

### C14 · Closed menus and background content stay reachable
- **Where:** Spaces menu, artwork viewer, book panel, passage.
- **Problem:** After closing Spaces, its Gallery/Library/Study boards/Ink/Ivory/Help buttons remain in the accessibility tree. The grid behind the artwork viewer and book panel stays reachable. The passage always exposes a hidden "Return to the passage" panel with an empty heading and paragraph.
- **Fix:** `inert` or `hidden` on closed menus and on content behind open dialogs.
- **Status:** cd0c68a · Fixed locally. Mobile Tab previously escaped Spaces. Background now inert, Tab wraps both ways, Escape restores the trigger including inside Study shadow DOM. Checked artwork dialog and book panel keyboard traversal and Escape. Screenshots menu, nav, view and book. No physical screen reader test.

### C15 · New Nodus dialog focuses Close instead of the field
- **Where:** Study › Create your first Nodus.
- **Fix:** Autofocus the title input. Add ~16 px between the input underline and the Create button, which currently touch.
- **Status:** Fixed locally in 666fbd6. Desktop and 360px New Nodus opened with title focused. Checked 390px layout as well.

### C16 · ↗ used on internal actions, missing on some external links
- **Where:** "View all ↗", "Study ↗", Connected books "↗", "Deep search ↗" (internal); "Listen now" (external, ↗ in the Archive panel but not on the Reading desk).
- **Fix:** Reserve ↗ for links that leave the site, and use it on all of those.
- **Status:** b2b165a · Reserve ↗ for outbound links. Removed from internal navigation, search and connected works.

### C17 · Read buttons disagree
- **Where:** Library › Archive book panel vs Reading desk.
- **Problem:** The Archive panel offers "Read or download ↗" (goes to Project Gutenberg); the desk offers "Read now" (built-in reader). Both also show a separate "Project Gutenberg ↗" link to the same URL.
- **Fix:** "Read" always opens the built-in reader; download and source credit become secondary links.
- **Status:** b2b165a · Read and Resume for built-in editions. Kennedy shows Open on Gutenberg on desktop and phone. Verified Dorian Gray opens internally. Mobile now uses the same corrected narration records.

### C18 · Four button styles in one action row
- **Where:** Book panels (Archive and Reading desk).
- **Problem:** Filled pill, outline pill, underlined text and plain text ("Change cover", "Manage shelves") sit together and wrap onto two lines.
- **Fix:** One primary, one secondary, and a "More" menu for the rest.
- **Status:** 33ef4b1 · Dorian Gray in desk and archive shows Read, Listen and More. Expanded More shows download, save, cover and shelves.

### C19 · Crowded collection controls on phone
- **Where:** Gallery, 500 px.
- **Problem:** A "Collection" pill in the header (not a real button), a "Collections" button and the "All works · 1456" select all relate to collections. Header and filters use about 160 px before the art. Quick search is missing; only Deep search shows.
- **Fix:** One collection control, a compact header, and quick search on phone.
- **Status:** f220cf2 · 390 and 500px narrow Gallery shows search and one collection selector. Creation actions appear in Collections.

### C20 · No bottom tab bar on Study (phone)
- **Where:** Study, 500 px.
- **Problem:** Gallery and Library show the Gallery / Library / Study boards bar; Study does not.
- **Fix:** Show the same bar on Study.
- **Status:** b2b165a · Keep Spaces and existing mobile Study tools without a second tab bar.

### C21 · Inconsistent cover framing
- **Where:** Library grid, all sizes.
- **Problem:** Some covers fill the frame; Alice, Frankenstein, The War of the Worlds and Jekyll and Hyde are letterboxed with dark bars. Generated covers put white titles over busy art (Thus Spake Zarathustra, The Republic).
- **Fix:** A consistent 2:3 frame with `object-fit: cover`, and a dark gradient behind generated-cover text.
- **Related:** Handoff says to preserve the nine curated jackets and three edition designs. Check those before changing framing.
- **Status:** 33ef4b1 · Preserved full jacket text with soft edge fill after cropping clipped War of the Worlds and Jekyll and Hyde. Checked Alice, Frankenstein, Dorian Gray, Republic and Zarathustra. Stronger gradient limited to default type.

### C22 · Missing dates on some books
- **Where:** Library grid.
- **Problem:** Meditations, The Republic and Give Me Liberty or Give Me Death have no year.
- **Fix:** Approximate dates ("c. 180 CE", "c. 375 BCE", "1775").
- **Related:** Tracker 26 (publication era).
- **Status:** c5f5f00 · Verified dates for 6, 1497 and 2680 on desktop and Meditations at 390px. Composition or speech dates use separate labels. Timeline uses 175 as midpoint for 170–180 CE.

### C23 · "↑ Search & filters" button covers text
- **Where:** Library, desktop, scrolled.
- **Problem:** It sits over the Anne of Avonlea author line.
- **Fix:** Bottom padding on the grid equal to the button's height, or move it clear of content.
- **Status:** f220cf2 · Desktop Page Down shows the return arrow beside the last jacket in the gutter.

### C24 · Gallery search empty state is a dead end
- **Where:** Gallery quick search with no match.
- **Problem:** "No matching artwork." offers no next step, and the count still says "All works · 1456".
- **Fix:** Offer Deep search and Clear search, and show 0 results (Library already does this, tracker 11).
- **Status:** f220cf2 · Desktop and 390px show zero works, Clear search and Deep search. Clearing restores artwork.

### C25 · Reading desk background doesn't match the book
- **Where:** Library › Reading desk, Dorian Gray selected.
- **Problem:** An unrelated modern painting sits behind the title.
- **Fix:** Use the book's own cover, blurred, or a neutral texture.
- **Status:** 33ef4b1 · Neutral backdrop checked behind Dorian Gray on desktop desk and archive.

### C26 · Two h1 headings on the homepage
- **Where:** Home.
- **Problem:** "cntknw" on the splash and "Gallery" inside the passage iframe.
- **Fix:** One h1 per page.
- **Status:** e8d928d · No duplicate within either document. Desktop splash and Passage each expose one active heading. Preserved both.

### C27 · Meta and title inconsistencies
- **Where:** `<head>` of home and the space pages.
- **Problem:** The meta description starts lowercase and differs from the on-page line ("Explore art, read books and keep a journal."). Tab titles switch between "CNTKNW" (home, Account) and "cntknw" (Gallery, Library, Study). The passage keeps one URL (`#passage`) and title for all three slides. An `html lang` attribute could not be confirmed.
- **Fix:** Capitalise and align the description, pick one brand casing for titles, and set `lang="en"`.
- **Status:** e8d928d · Desktop description matches existing splash line. Verified English, uppercase Library branding and Gallery, Library and Study slide titles. Kept the shared Passage URL.

---

## P3 · Nitpicks

Each line is one finding. Open unless individually noted.

- **C28** Study empty state: "art." wraps alone onto its own line. Narrow the box or use `text-wrap: balance`.
  - 33ef4b1 · Balanced empty copy on desktop. Exact single-word orphan did not reproduce.
- **C29** Study: the Board view header starts at a different x position from the Read view (about 389 vs 534 px at 1440), so the title jumps between tabs.
  - 33ef4b1 · Forma now at x358 y118 on Board and Read at 1280.
- **C30** Study: zoom (−/100%/+) and Map controls show before any board exists. Hide them until there is something to zoom.
  - 33ef4b1 · Empty board hides Map and zoom. Populated board retains both.
- **C31** Study archive drawer: "Favourites" and "Newest" look like plain text while "All types" is a pill. Style all three as controls.
  - 33ef4b1 · Matched archive filter shapes and verified selected Favourites in Ink and Ivory.
- **C32** Study: the "0" count next to "Archive" is a tiny superscript. Make it legible.
  - 33ef4b1 · 15px count checked in both themes.
- **C33** Desktop: the Spaces button's text sits on a busy art thumbnail with weak contrast.
  - f220cf2 · Desktop Gallery and Study show white lettering on dimmed artwork.
- **C34** Passage: the counter reads "03 —— 03" on the last slide. Show "3 / 3" or only highlight the current dash.
  - b2b165a · Keep the cinematic counter and progress dashes.
- **C35** Passage, phone: the progress dashes between "01" and "03" don't render.
  - f220cf2 · 360x640 shows all three lines between counters.
- **C36** Passage: "PAUSE" and "SCROLL OR DRAG" use small uppercase sans-serif beside italic serif nav. "Scroll or drag" should read "Swipe" on touch.
  - 33ef4b1 · Italic footer on desktop and Swipe cue at 360. Responsive checks only.
- **C37** Passage: the dark hover pill ("MAKE A MARK") is easy to miss on the light Study image.
  - 33ef4b1 · Study hint visible over light and dark areas at 360. Increased size and contrast.
- **C38** Gallery search: the clear × is the browser's default blue. Style it to match.
  - 33ef4b1 · Clear icon uses text colour at 1024 with wave query.
- **C39** Phone: the "Quick search /" placeholder shows a keyboard shortcut that doesn't exist on phones.
  - b2b165a · Hide the keyboard shortcut at phone widths. Checked Gallery at 390px.
- **C40** Gallery, desktop: with search open, "Deep search ↗" almost touches the Spaces button.
  - f220cf2 · Desktop search gap increased from 12 to 22px.
- **C41** Gallery › Collections: rows use the default grey scrollbar with arrow buttons. Style it thin and dark, or hide it and add arrows.
  - 33ef4b1 · Thin scrolling already present. Darkened track and thumb verified by computed style. Browser overlay scrollbar not continuously visible.
- **C42** Gallery › Collections: the drag handle is announced as "⠿". Add an aria-label such as "Reorder Lazi's List".
  - f220cf2 · Desktop Collections retains its grips with Reorder plus collection name in the accessibility snapshot.
- **C43** Gallery: "Lazi's List" appears for every guest. Decide whether it is public (then consider a name like "Curator's picks") or personal.
  - b2b165a · Keep the public Lazi’s List name.
- **C44** Art metadata repeats dates: "Norway, Hardanger, 19th century · 19th century", "Thailand, Sukhothai Period, 14th century · 1300s". "Sketchbook- The Granite Shore…" has a stray hyphen. Strip the century from the culture field when the date field has it.
  - c5f5f00 · Cleaned 68 catalogue labels and linked Study and cover records. Checked Peasant Blouse in desktop search and viewer.
- **C45** Art metadata: "Fragments · Iran or Iraq · 1420–1955" (535-year range) looks like a source error. Check the record.
  - c5f5f00 · Source confirmed by https://openaccess-api.clevelandart.org/api/artworks/143792. Kept the documented date range and identified Iran or Iraq as the region.
- **C46** Library: accessible names on generated-cover books repeat title and author twice ("Persuasion Jane Austen Persuasion Jane Austen · 1817"). Hide the cover text from assistive tech.
  - f220cf2 · Desktop Persuasion jacket visually intact, decorative cover marked aria-hidden, button retains title, author and year. No screen reader session.
- **C47** Audiobook lengths use two formats: "1:21:50" in one panel, "09:30:14" in another.
  - e8d928d · Desktop panels show Sleepy Hollow 01:21:50 and Dorian Gray 09:30:14. Display padding only, original durations unchanged.
- **C48** Reader at 500 px: "Dictionary" is larger than "Contents" and "Highlights", and "Study this book" wraps onto a second row.
  - 33ef4b1 · Single row at 500 and two grouped rows at 360 and 390. Checked Study entry at 360.
- **C49** Reader: the drop cap leaves a visible gap ("T he artist…"). Tighten its margin.
  - e8d928d · Desktop Dorian Gray preface checked visually at 0.045em drop-cap spacing.
- **C50** Stray characters in the markup: a lone "→" after the sign-in form, a lone "·" at the end of the Library frame, a lone "⌄" after the Reading desk tabs, and an empty paragraph under "Sign in to sync".
  - e8d928d · Desktop and 390px account layouts retain visible arrows and creation instructions. Desktop desk and Library snapshots omit orphan punctuation. Player still shows Part 1 · 03:16.
- **C51** Sign-in, desktop: the right column starts high and leaves a large empty area below. Centre it vertically.
  - 33ef4b1 · Already centred with equal 117.5px margins at 1440×900. No change.
- **C52** Splash: "Enter", the purpose line and the Gallery/Library/Study links sit on bright fresco steps with weak contrast, and the links are about 20 px tall. Add a soft dark gradient and make targets at least 44 px.
  - f220cf2 · Desktop gradient strengthened. Library link measured 44px high.
- **C53** 1024 px: the left-edge Switch spaces tab is only about 6 px from the first Gallery column.
  - f220cf2 · 1024px screenshot shows the first column at 48px with a 22px gap.
- **C54** Library: the Dorian Gray card is tinted in the accent colour with no explanation (seems to mark the current book). Add a "Reading" label or drop the tint.
  - b2b165a · Option C. Verified 2% on Dorian Gray after turning pages and reloading desktop and mobile layouts on the same local origin. Unread covers are unmarked.
- **C55** Book panels: "Change cover" is offered to guests. If changes only save locally, say so.
  - b2b165a · Guest-only storage notice in the cover editor checked on desktop and 390px.

---

## Not checked

- True 390 × 844 and 360 × 640 rendering (browser minimum was 500 px).
- Console errors and load timings (not exposed by the review browser).
- Ivory theme, signed-in flows, sync, and anything that creates an account or saves data.

## Owner report added during Phase 1

### C56 · Study stays Ivory when Ink is selected
- **Status:** cd0c68a · Fixed locally. Restored hidden theme controls in narrow Navigate. Verified Ivory to Ink and return from Library in both layouts. Screenshots nav, Ivory, Ink and back. Original device not tested.

### Remaining technical checks · baseline

C02 live unknown path still resolves to 200. C14 Escape returns to the edge tab instead of the Study trigger. C56 Navigate at 390px hides the theme buttons. C08 after eleven jumps to the end, 864 works mounted. Longest observed tasks 189 ms at 390px and 209 ms at 1280px in local Edge. C01 source check remains open.

Local Edge screenshots are in the workspace work folder as five390NAME.jpg and five1280NAME.jpg (800px high, emulated touch at 390px). The names above replace NAME. These checks cover the local build only.

### C02 production verification · e12e9d8

Vercel production deployment dpl_2agkAwQxXaTMVXsBHNvUNtjLbViq reached READY automatically from release/public-splash. Both cntknw.com and www.cntknw.com (redirects to apex) returned the custom HTML with HTTP 404 for /nonexistent-qa-e12e9d8. SVG, ICO, 32px PNG and Apple touch icon all returned HTTP 200 with correct MIME types and matched the build byte for byte. Visually checked five390live404.jpg and five1280live404.jpg. The home link worked. Account.html with a simulated denial query returned the correct document.
