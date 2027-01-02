# CNTKNW review work order

[Original critique](SITE_CRITIQUE_2027-01-02.md) · [Merged PR 31](https://github.com/HeisLazi/cntknw/pull/31) · 55 findings

The original P grades indicate reviewer severity. Work order below reflects evidence and dependencies. Checkboxes track triage. Record verified fixes in the original critique with commit, viewport and screenshot evidence.

## First checks

- C02 partially confirmed on production. An unknown route and /favicon.ico returned 200 HTML. The homepage already declares /favicon.svg, which returned 200 image/svg+xml. Preserve that icon. Test direct links, OAuth callbacks, static assets and offline entry before changing routes.
- C08 code inspection confirmed that Gallery creates cards for the full catalogue. It already defers image loading with IntersectionObserver. Measure DOM count, transferred bytes, long tasks and time until usable for splash, Gallery and Collections. Compare before and after on identical devices. Preserve scroll position, search, drag and drop, and artwork navigation.
- C05 and C06 need desktop reproduction across all three slides and scrollbar states. C14 and C15 need keyboard checks for focus entry, Tab, Escape and return.
- Test the built site at 1440×900, 1024×800, 390×844 and 360×640. Recheck 500×844 for parity. Include Ink and Ivory. The original guest review did not cover account sync or saved work.

## 1. Routing, navigation and performance (6)

Reproduce broken routes, missing slide titles, layout shifts and keyboard access. Record cold and warm loads before picking a performance fix.

- [x] C02 · P1 · No real 404 page and no favicon
- [x] C05 · P1 · Passage titles missing on slides 2 and 3 at desktop
- [x] C06 · P1 · Header jumps sideways when the scrollbar appears or disappears
- [x] C08 · P1 · Very heavy pages
- [x] C14 · P2 · Closed menus and background content stay reachable
- [x] C15 · P2 · New Nodus dialog focuses Close instead of the field

## 2. Art credits and catalogue accuracy (6)

Check source credits and resolution separately. Compare editions before deduplicating. Verify title spelling, date ranges and missing data against primary records.

- [ ] C01 · P1 · Uncredited and low-resolution hero art
- [x] C03 · P1 · Library shows raw catalogue metadata and duplicates
- [x] C04 · P1 · "Inagural" typo on three covers
- [x] C22 · P2 · Missing dates on some books
- [x] C44 · P3 · Art metadata repeats dates: "Norway, Hardanger, 19th century · 19th century", "Thailand, Sukhothai Period, 14th century · 1300s". "Sketchbook- The Granite Shore…" has a stray hyphen. Strip the century from the culture field when the date field has it.
- [x] C45 · P3 · Art metadata: "Fragments · Iran or Iraq · 1420–1955" (535-year range) looks like a source error. Check the record.

## 3. Mobile usability and accessibility (11)

Reproduce obstruction, overflow, contrast and screen reader failures. Keep the existing navigation model. Test search recovery with zero results.

- [x] C12 · P2 · Three toggles for the Study archive; edge tab floats over dialogs
- [x] C19 · P2 · Crowded collection controls on phone
- [x] C23 · P2 · "↑ Search & filters" button covers text
- [x] C24 · P2 · Gallery search empty state is a dead end
- [x] C33 · P3 · Desktop: the Spaces button's text sits on a busy art thumbnail with weak contrast.
- [x] C35 · P3 · Passage, phone: the progress dashes between "01" and "03" don't render.
- [x] C40 · P3 · Gallery, desktop: with search open, "Deep search ↗" almost touches the Spaces button.
- [x] C42 · P3 · Gallery › Collections: the drag handle is announced as "⠿". Add an aria-label such as "Reorder Lazi's List".
- [x] C46 · P3 · Library: accessible names on generated-cover books repeat title and author twice ("Persuasion Jane Austen Persuasion Jane Austen · 1817"). Hide the cover text from assistive tech.
- [x] C52 · P3 · Splash: "Enter", the purpose line and the Gallery/Library/Study links sit on bright fresco steps with weak contrast, and the links are about 20 px tall. Add a soft dark gradient and make targets at least 44 px.
- [x] C53 · P3 · 1024 px: the left-edge Switch spaces tab is only about 6 px from the first Gallery column.

## 4. Markup and reader checks (5)

Inspect semantic headings, metadata, stray glyphs and spacing. Check audio duration values separately from display formatting.

- [x] C26 · P2 · Two h1 headings on the homepage
- [x] C27 · P2 · Meta and title inconsistencies
- [x] C47 · P3 · Audiobook lengths use two formats: "1:21:50" in one panel, "09:30:14" in another.
- [x] C49 · P3 · Reader: the drop cap leaves a visible gap ("T he artist…"). Tighten its margin.
- [x] C50 · P3 · Stray characters in the markup: a lone "→" after the sign-in form, a lone "·" at the end of the Library frame, a lone "⌄" after the Reading desk tabs, and an empty paragraph under "Sign in to sync".

## 5. Optional visual polish (15)

Compare before and after screenshots. Keep these separate from functional fixes. Check readability and hit areas before styling.

- [x] C13 · P2 · Spaces menu opens far from its button
- [x] C18 · P2 · Four button styles in one action row
- [x] C21 · P2 · Inconsistent cover framing
- [x] C25 · P2 · Reading desk background doesn't match the book
- [x] C28 · P3 · Study empty state: "art." wraps alone onto its own line. Narrow the box or use `text-wrap: balance`.
- [x] C29 · P3 · Study: the Board view header starts at a different x position from the Read view (about 389 vs 534 px at 1440), so the title jumps between tabs.
- [x] C30 · P3 · Study: zoom (−/100%/+) and Map controls show before any board exists. Hide them until there is something to zoom.
- [x] C31 · P3 · Study archive drawer: "Favourites" and "Newest" look like plain text while "All types" is a pill. Style all three as controls.
- [x] C32 · P3 · Study: the "0" count next to "Archive" is a tiny superscript. Make it legible.
- [x] C36 · P3 · Passage: "PAUSE" and "SCROLL OR DRAG" use small uppercase sans-serif beside italic serif nav. "Scroll or drag" should read "Swipe" on touch.
- [x] C37 · P3 · Passage: the dark hover pill ("MAKE A MARK") is easy to miss on the light Study image.
- [x] C38 · P3 · Gallery search: the clear × is the browser's default blue. Style it to match.
- [x] C41 · P3 · Gallery › Collections: rows use the default grey scrollbar with arrow buttons. Style it thin and dark, or hide it and add arrows.
- [x] C48 · P3 · Reader at 500 px: "Dictionary" is larger than "Contents" and "Highlights", and "Study this book" wraps onto a second row.
- [x] C51 · P3 · Sign-in, desktop: the right column starts high and leaves a large empty area below. Centre it vertically.

## Owner decisions outside the bug queue (12)

Keep the first-visit sign-in choice, public Lazi’s List and current mobile navigation unless explicitly revised. Bring proposed labels and interaction changes to the owner before implementation.

- [x] C07 · P1 · First Enter lands on a sign-in form
- [x] C09 · P2 · Three names for one place
- [x] C10 · P2 · "Archive" means two things
- [x] C11 · P2 · Unexplained jargon in the UI
- [x] C16 · P2 · ↗ used on internal actions, missing on some external links
- [x] C17 · P2 · Read buttons disagree
- [x] C20 · P2 · No bottom tab bar on Study (phone)
- [x] C34 · P3 · Passage: the counter reads "03 —— 03" on the last slide. Show "3 / 3" or only highlight the current dash.
- [x] C39 · P3 · Phone: the "Quick search /" placeholder shows a keyboard shortcut that doesn't exist on phones.
- [x] C43 · P3 · Gallery: "Lazi's List" appears for every guest. Decide whether it is public (then consider a name like "Curator's picks") or personal.
- [x] C54 · P3 · Library: the Dorian Gray card is tinted in the accent colour with no explanation (seems to mark the current book). Add a "Reading" label or drop the tint.
- [x] C55 · P3 · Book panels: "Change cover" is offered to guests. If changes only save locally, say so.

## Added during Phase 1

- [x] C56 · P1 · Study remains Ivory after selecting Ink. Check first load, switching in both directions, and returning from another space on desktop and mobile.

### Reproduction on 30b2530

- C02 live unknown URL and favicon.ico returned 200 HTML. SVG favicon passed.
- C05 Library and Study h1 opacity fell to 0 after 3.2 seconds. Checked 1280 desktop and 1440 framed Passage.
- C06 empty Gallery and Library searches changed client width 1265 to 1280 and header width 1188 to 1203.
- C08 desktop Gallery mounted 1504 articles for 1456 displayed items. Collections raised image elements to 2965. Splash created an 18 KB Passage document before entry.
- C14 closed Passage panel appeared in snapshot despite inert. Spaces Escape on Ink left menu open. Gallery viewer already native modal and Library background uses inert. Test keyboard separately.
- C15 Close received focus in New Nodus on desktop and 390.
- C56 Ink applied to the board and Read here, but the shared Nodus dialog stayed light even with Ink selected. Check browsers lacking host-context support.

First verification: C06 stayed at 1189px with and without results. C15 title received focus. C56 exposed a light search input inside the dark form. C05 and splash deferral failed because entrance.html replaces the generated page. Corrected the shipped template and queued retest.

### Local verification at 666fbd6

- C02 Partial verification in 666fbd6. Local HTTP 404 and desktop screenshot passed. SVG icon preserved. Verify Vercel routes and OAuth callbacks in preview.
- C05 Fixed locally in 666fbd6. 1440x900 Passage screenshots showed Library and Study at opacity 1 beyond the old timer.
- C06 Fixed locally in 666fbd6. 1280x720 Gallery and Library header widths stayed at 1189px across empty and populated searches. Screenshots checked.
- C08 Partial verification in 666fbd6. Desktop initial articles 1504 to 161. Collections images 2965 to 227. Confirmed 72 to 144 visible works, final-record search and deferred splash frame. Check long-session performance and mobile scrolling separately.
- C14 Partial verification in 666fbd6. Escape dismissed Spaces from Ink and the closed Passage panel disappeared from the snapshot. Native artwork modal and inert book background already present. Full keyboard and screen reader sweep pending.
- C15 Fixed locally in 666fbd6. Desktop and 360px New Nodus opened with title focused. Checked 390px layout as well.
- C56 Partial verification in 666fbd6. Ink and Ivory switched on 360px board. Read and Nodus screenshots checked in Ink. Reproduced light dialog at 390px and desktop. Original all-Ivory board symptom not reproduced here. Retest affected browser.

### Phase 2 reproduction

- C01 video dimensions measured at 736×1024, 474×394 and 474×468. Study record 68 has a descriptive label only. No verified artist or higher-resolution source yet.
- C03 Archive search confirmed expanded Kennedy and Montgomery names, duplicate Orczy surname, and distinct Gutenberg IDs 42 and 43. Census records 29, 37 and 115 differ.
- C04 visually confirmed Inagural embedded in the three edition JPEGs (3, 8, 9).
- C22 publication metadata missing on 6, 1497 and 2680. Confirmed blank Meditations year in search.
- C44 Peasant Blouse repeats 19th century in search. Catalogue also contains redundant Sukhothai dates and Sketchbook- prefixes.
- C45 Cleveland API record 143792 gives 1420–1955 explicitly. Preserve the museum range.

### Phase 2 local results · c5f5f00

- C01 Open. Blender source jacket.jpg is 474×468. Verify creator and obtain better originals before replacing the selected artwork. No inferred credits.
- C03 Corrected reported names and distinguished Gutenberg 42 from 43. Desktop and 390px search checked. Kept distinct editions and census records to preserve saved references. Shelf grouping remains a design decision.
- C04 Three typeset jackets checked at desktop and 390px. Personal cover overrides remain first.
- C22 Verified dates for 6, 1497 and 2680 on desktop and Meditations at 390px. Composition or speech dates use separate labels. Timeline uses 175 as midpoint for 170–180 CE.
- C44 Cleaned 68 catalogue labels and linked Study and cover records. Checked Peasant Blouse in desktop search and viewer.
- C45 Source confirmed by https://openaccess-api.clevelandart.org/api/artworks/143792. Kept the documented date range and identified Iran or Iraq as the region.

### Phase 3 reproduction on a975744

- C12 New study board leaves the switcher above the scrim. It opens Spaces, so the duplicate archive claim is inaccurate.
- C19 Navigate at 390 and 500 shows a redundant Collection pill and creation actions without quick search.
- C23 Page Down puts the return button over a jacket. The exact text covered depends on scroll position.
- C24 A nonsense query leaves the full collection count with no recovery action.
- C33 Busy thumbnail behind white type. C40 measured 12px to Spaces at 1280, a spacing preference.
- C35 At 360 the numbers show without lines. C53 at 1024 the gutter leaves about 4px beside the switcher.
- C42 Collections exposes only a grip symbol. C46 Persuasion repeats details within the accessibility tree although its button name is already correct.
- C52 Existing gradient and 43.6px link boxes on desktop. Partial reproduction only.

### Phase 3 first visual pass

Confirmed C23, C33, C35, C40, C42, C46, C52 and C53. Retesting C12 for the native dialog, C19 at 390px for clipped totals and C24 for the unfiltered count.

### Phase 3 local verification · f220cf2

- C12 Desktop New Nodus scrim hides Spaces until dismissal. Spaces and Archive serve different purposes.
- C19 390 and 500px narrow Gallery shows search and one collection selector. Creation actions appear in Collections.
- C23 Desktop Page Down shows the return arrow beside the last jacket in the gutter.
- C24 Desktop and 390px show zero works, Clear search and Deep search. Clearing restores artwork.
- C33 Desktop Gallery and Study show white lettering on dimmed artwork.
- C35 360x640 shows all three lines between counters.
- C40 Desktop search gap increased from 12 to 22px.
- C42 Desktop Collections retains its grips with Reorder plus collection name in the accessibility snapshot.
- C46 Desktop Persuasion jacket visually intact, decorative cover marked aria-hidden, button retains title, author and year. No screen reader session.
- C52 Desktop gradient strengthened. Library link measured 44px high.
- C53 1024px screenshot shows the first column at 48px with a 22px gap.

### Phase 4 reproduction on 796d4e6

- C26 One h1 per document. Only the active one appears in the accessibility snapshot.
- C27 English already set. Home description differs from splash, Library tab reverts to lowercase and Passage title stays unchanged on slide 2.
- C47 Sleepy Hollow 1:21:50 and Dorian Gray 09:30:14 use different hour padding.
- C49 Dorian Gray preface shows a gap after the floated T.
- C50 Accessibility snapshots expose generated punctuation from inactive controls plus the empty sign-in introduction.

First pass verified C26, C27 and C47. C49 needs a little more breathing room. C50 removed the orphan glyphs but merged the active part number and duration in the accessibility snapshot. Retest both states.

### Phase 4 local verification · e8d928d

- C26 No duplicate within either document. Desktop splash and Passage each expose one active heading. Preserved both.
- C27 Desktop description matches existing splash line. Verified English, uppercase Library branding and Gallery, Library and Study slide titles. Kept the shared Passage URL.
- C47 Desktop panels show Sleepy Hollow 01:21:50 and Dorian Gray 09:30:14. Display padding only, original durations unchanged.
- C49 Desktop Dorian Gray preface checked visually at 0.045em drop-cap spacing.
- C50 Desktop and 390px account layouts retain visible arrows and creation instructions. Desktop desk and Library snapshots omit orphan punctuation. Player still shows Part 1 · 03:16.

### Phase 5 baseline on d3d6cdf

- C13 Spaces starts 165px down in a 720px window. C28–32 empty Study wraps “and art.”, heading moves from x358 to 454, Map/zoom appear, filter styling varies and count is tiny.
- C18 Archive and desk mix buttons and links. C21 Dorian Gray and Alice have edge bands, Metamorphosis has busy lettering. C25 Dorian Gray uses the Zarathustra painting.
- C36–37 uppercase footer, absent mobile gesture cue, visible but small Study pill. C38 blue clear icon at 1024. C41 artRun is already thin, colour needs checking.
- C48 at 500 Study wraps and Dictionary is oversized. C51 not reproduced at 1440×900, main y117.5–782.5, centred exactly.

First pass verified C13, C18, C25, C28–32, C36–38, C41 and C48 at 500px. C21 full-bleed crop clipped War of the Worlds and Jekyll and Hyde. Retest with complete art and softened edge fill. C51 already centred.

### Phase 5 local verification · 33ef4b1

- C13 Desktop Gallery and Study menus open at y70 below Spaces. Left edge shortcut unchanged.
- C18 Dorian Gray in desk and archive shows Read, Listen and More. Expanded More shows download, save, cover and shelves.
- C21 Preserved full jacket text with soft edge fill after cropping clipped War of the Worlds and Jekyll and Hyde. Checked Alice, Frankenstein, Dorian Gray, Republic and Zarathustra. Stronger gradient limited to default type.
- C25 Neutral backdrop checked behind Dorian Gray on desktop desk and archive.
- C28 Balanced empty copy on desktop. Exact single-word orphan did not reproduce.
- C29 Forma now at x358 y118 on Board and Read at 1280.
- C30 Empty board hides Map and zoom. Populated board retains both.
- C31 Matched archive filter shapes and verified selected Favourites in Ink and Ivory.
- C32 15px count checked in both themes.
- C36 Italic footer on desktop and Swipe cue at 360. Responsive checks only.
- C37 Study hint visible over light and dark areas at 360. Increased size and contrast.
- C38 Clear icon uses text colour at 1024 with wave query.
- C41 Thin scrolling already present. Darkened track and thumb verified by computed style. Browser overlay scrollbar not continuously visible.
- C48 Single row at 500 and two grouped rows at 360 and 390. Checked Study entry at 360.
- C51 Already centred with equal 117.5px margins at 1440×900. No change.

### Owner decisions · b2b165a

- C07 · Keep the first entry account screen with guest access.
- C09 · Study in navigation, Forma for the canvas and Nodus for a board.
- C10 · Materia for saved Study items. Library retains Archive.
- C11 · Study C with smaller help icon and New board. Book details A retains edition metadata. Checked desktop and 390px.
- C16 · Reserve ↗ for outbound links. Removed from internal navigation, search and connected works.
- C17 · Read and Resume for built-in editions. Kennedy shows Open on Gutenberg on desktop and phone. Verified Dorian Gray opens internally. Mobile now uses the same corrected narration records.
- C20 · Keep Spaces and existing mobile Study tools without a second tab bar.
- C34 · Keep the cinematic counter and progress dashes.
- C39 · Hide the keyboard shortcut at phone widths. Checked Gallery at 390px.
- C43 · Keep the public Lazi’s List name.
- C54 · Option C. Verified 2% on Dorian Gray after turning pages and reloading desktop and mobile layouts on the same local origin. Unread covers are unmarked.
- C55 · Guest-only storage notice in the cover editor checked on desktop and 390px.

### Remaining technical checks · baseline

C02 live unknown path still resolves to 200. C14 Escape returns to the edge tab instead of the Study trigger. C56 Navigate at 390px hides the theme buttons. C08 after eleven jumps to the end, 864 works mounted. Longest observed tasks 189 ms at 390px and 209 ms at 1280px in local Edge. C01 source check remains open.

- C01 · cd0c68a · Partial. Added a linked credit for Jacob Lawrence, Pool Parlor (1942), https://www.metmuseum.org/art/collection/search/488043. Checked it clears mobile navigation and disappears on Library. No verified higher-resolution masters or reuse permissions yet. Library and Study remain unattributed. Local references in board-art/sources.json end in 5493cbd83911ac8363098918996ad2fa.jpg and 3f3f1548596d8fa480acbbae820407cd.jpg. Screenshots credit and next.

- C02 · cd0c68a · Local checks passed. Missing page 404. SVG, ICO, 32px PNG, Apple icon, mobile entry, Navigate, Study and Account with a simulated callback query returned 200. Checked the account screen with access denied. Production verified below. Real OAuth round trip and offline entry were outside the routing test. Screenshots 404 and account.

- C08 · cd0c68a · Fixed locally. Gallery appends batches and releases distant image sources while retaining card positions. At 864 works the longest observed task fell from 189 ms to below the 50 ms reporting threshold at 390px and from 209 to 51 ms at 1280px. Through 1,456 works, peaks were 95 and 92 ms. 89 main images retained src at the end. Cards still accumulate. Verified return to top, Collections, viewer and zero initial splash iframes. Screenshots end, top, shelf (390), collections (1280), view and home. Local timings vary with load.

- C14 · cd0c68a · Fixed locally. Mobile Tab previously escaped Spaces. Background now inert, Tab wraps both ways, Escape restores the trigger including inside Study shadow DOM. Checked artwork dialog and book panel keyboard traversal and Escape. Screenshots menu, nav, view and book. No physical screen reader test.

- C56 · cd0c68a · Fixed locally. Restored hidden theme controls in narrow Navigate. Verified Ivory to Ink and return from Library in both layouts. Screenshots nav, Ivory, Ink and back. Original device not tested.

Local Edge screenshots are in the workspace work folder as five390NAME.jpg and five1280NAME.jpg (800px high, emulated touch at 390px). The names above replace NAME. These checks cover the local build only.

### C02 production verification · e12e9d8

Vercel production deployment dpl_2agkAwQxXaTMVXsBHNvUNtjLbViq reached READY automatically from release/public-splash. Both cntknw.com and www.cntknw.com (redirects to apex) returned the custom HTML with HTTP 404 for /nonexistent-qa-e12e9d8. SVG, ICO, 32px PNG and Apple touch icon all returned HTTP 200 with correct MIME types and matched the build byte for byte. Visually checked five390live404.jpg and five1280live404.jpg. The home link worked. Account.html with a simulated denial query returned the correct document.
