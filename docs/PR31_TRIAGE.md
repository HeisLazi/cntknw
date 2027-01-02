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

- [ ] C02 · P1 · No real 404 page and no favicon
- [x] C05 · P1 · Passage titles missing on slides 2 and 3 at desktop
- [x] C06 · P1 · Header jumps sideways when the scrollbar appears or disappears
- [ ] C08 · P1 · Very heavy pages
- [ ] C14 · P2 · Closed menus and background content stay reachable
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

- [ ] C12 · P2 · Three toggles for the Study archive; edge tab floats over dialogs
- [ ] C19 · P2 · Crowded collection controls on phone
- [ ] C23 · P2 · "↑ Search & filters" button covers text
- [ ] C24 · P2 · Gallery search empty state is a dead end
- [ ] C33 · P3 · Desktop: the Spaces button's text sits on a busy art thumbnail with weak contrast.
- [ ] C35 · P3 · Passage, phone: the progress dashes between "01" and "03" don't render.
- [ ] C40 · P3 · Gallery, desktop: with search open, "Deep search ↗" almost touches the Spaces button.
- [ ] C42 · P3 · Gallery › Collections: the drag handle is announced as "⠿". Add an aria-label such as "Reorder Lazi's List".
- [ ] C46 · P3 · Library: accessible names on generated-cover books repeat title and author twice ("Persuasion Jane Austen Persuasion Jane Austen · 1817"). Hide the cover text from assistive tech.
- [ ] C52 · P3 · Splash: "Enter", the purpose line and the Gallery/Library/Study links sit on bright fresco steps with weak contrast, and the links are about 20 px tall. Add a soft dark gradient and make targets at least 44 px.
- [ ] C53 · P3 · 1024 px: the left-edge Switch spaces tab is only about 6 px from the first Gallery column.

## 4. Markup and reader checks (5)

Inspect semantic headings, metadata, stray glyphs and spacing. Check audio duration values separately from display formatting.

- [ ] C26 · P2 · Two h1 headings on the homepage
- [ ] C27 · P2 · Meta and title inconsistencies
- [ ] C47 · P3 · Audiobook lengths use two formats: "1:21:50" in one panel, "09:30:14" in another.
- [ ] C49 · P3 · Reader: the drop cap leaves a visible gap ("T he artist…"). Tighten its margin.
- [ ] C50 · P3 · Stray characters in the markup: a lone "→" after the sign-in form, a lone "·" at the end of the Library frame, a lone "⌄" after the Reading desk tabs, and an empty paragraph under "Sign in to sync".

## 5. Optional visual polish (15)

Compare before and after screenshots. Keep these separate from functional fixes. Check readability and hit areas before styling.

- [ ] C13 · P2 · Spaces menu opens far from its button
- [ ] C18 · P2 · Four button styles in one action row
- [ ] C21 · P2 · Inconsistent cover framing
- [ ] C25 · P2 · Reading desk background doesn't match the book
- [ ] C28 · P3 · Study empty state: "art." wraps alone onto its own line. Narrow the box or use `text-wrap: balance`.
- [ ] C29 · P3 · Study: the Board view header starts at a different x position from the Read view (about 389 vs 534 px at 1440), so the title jumps between tabs.
- [ ] C30 · P3 · Study: zoom (−/100%/+) and Map controls show before any board exists. Hide them until there is something to zoom.
- [ ] C31 · P3 · Study archive drawer: "Favourites" and "Newest" look like plain text while "All types" is a pill. Style all three as controls.
- [ ] C32 · P3 · Study: the "0" count next to "Archive" is a tiny superscript. Make it legible.
- [ ] C36 · P3 · Passage: "PAUSE" and "SCROLL OR DRAG" use small uppercase sans-serif beside italic serif nav. "Scroll or drag" should read "Swipe" on touch.
- [ ] C37 · P3 · Passage: the dark hover pill ("MAKE A MARK") is easy to miss on the light Study image.
- [ ] C38 · P3 · Gallery search: the clear × is the browser's default blue. Style it to match.
- [ ] C41 · P3 · Gallery › Collections: rows use the default grey scrollbar with arrow buttons. Style it thin and dark, or hide it and add arrows.
- [ ] C48 · P3 · Reader at 500 px: "Dictionary" is larger than "Contents" and "Highlights", and "Study this book" wraps onto a second row.
- [ ] C51 · P3 · Sign-in, desktop: the right column starts high and leaves a large empty area below. Centre it vertically.

## Owner decisions outside the bug queue (12)

Keep the first-visit sign-in choice, public Lazi’s List and current mobile navigation unless explicitly revised. Bring proposed labels and interaction changes to the owner before implementation.

- [ ] C07 · P1 · First Enter lands on a sign-in form
- [ ] C09 · P2 · Three names for one place
- [ ] C10 · P2 · "Archive" means two things
- [ ] C11 · P2 · Unexplained jargon in the UI
- [ ] C16 · P2 · ↗ used on internal actions, missing on some external links
- [ ] C17 · P2 · Read buttons disagree
- [ ] C20 · P2 · No bottom tab bar on Study (phone)
- [ ] C34 · P3 · Passage: the counter reads "03 —— 03" on the last slide. Show "3 / 3" or only highlight the current dash.
- [ ] C39 · P3 · Phone: the "Quick search /" placeholder shows a keyboard shortcut that doesn't exist on phones.
- [ ] C43 · P3 · Gallery: "Lazi's List" appears for every guest. Decide whether it is public (then consider a name like "Curator's picks") or personal.
- [ ] C54 · P3 · Library: the Dorian Gray card is tinted in the accent colour with no explanation (seems to mark the current book). Add a "Reading" label or drop the tint.
- [ ] C55 · P3 · Book panels: "Change cover" is offered to guests. If changes only save locally, say so.

## Added during Phase 1

- [ ] C56 · P1 · Study remains Ivory after selecting Ink. Check first load, switching in both directions, and returning from another space on desktop and mobile.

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
