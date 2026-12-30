# CNTKNW reliability review

[Original observations, reproduction steps and retests](CNTKNW-issues.csv) · [Release handoff](PUBLIC_HANDOFF.md)

**Released.** All 42 rows passed local review. The phase notes below describe verification before deployment. Commit `6860384` shipped the six phases and email routing. The subsequent `cf3a0f1` dependency update produced identical public files. See the [current publishing procedure](PUBLIC_HANDOFF.md#deploy-and-recover) for automatic production tracking and the remaining device checks.

Phases cover 1. draft recovery, 2. mobile layout, 3. reading and search, 4. Study and navigation, 5. gallery data and performance, 6. onboarding and accounts.

Mark a fix verified only after testing the built UI and checking screenshots. Record dimensions, behavior, limits and release status. Browser sizes simulate devices.

| ID | Phase | Priority | Status | Finding | Verification |
|---|---|---|---|---|---|
| 01 | 6 | P2 | Verified locally | The whole painting is a button with no visible invitation | 1366 × 768 and 320 × 640 showed Enter, the purpose line and all three named links before interaction. Enter opened the welcome form. |
| 02 | 6 | P2 | Verified locally | A sign-in screen hides the guest experience | 320 and 390 × 640 showed guest, device storage notice and sign-in without scrolling. Scrolled at 360 × 380 and entered Passage as guest at 360 × 640. |
| 03 | 6 | P2 | Verified locally | The sign-in form has no visible password recovery path | 390 × 640 local mock. Checked retained email, Google guidance, reset request, simulated recovery link and password update confirmation. Real signup and reset emails received. See release checks below. |
| 04 | 6 | P3 | Verified locally | Registration changes little besides the heading and button | 390 × 640 showed confirmation guidance and an eight-character minimum. Short input gave a visible error. A valid local mock registration returned to sign-in with email confirmation instructions. |
| 05 | 6 | P3 | Verified locally | The passage makes the other rooms hard to see | 360 × 640 guest Passage showed all three links without the overlapping wordmark. Library opened the Archive directly. |
| 06 | 5 | P2 | Verified locally | 41 of 59 works have only a number for a name | Inspected the 41 uncredited images and wrote visual descriptions. At 1280px verified 59 distinct accessible image names, including 41 marked Artist unknown. |
| 07 | 5 | P2 | Verified locally | Grid order is difficult to predict | 1280px four columns and 390px two columns · Tab passed from Wave to its Add button and Socrates. Viewer opened at 2/59 and Next advanced to the Degas work. |
| 08 | 4 | P2 | Verified locally | Study can appear empty while opening an artwork | 360×740 · delayed the workspace request locally. Socrates preview, status, Gallery and Retry stayed visible. Retry eventually opened the painting and journal. Original cause unconfirmed. |
| 09 | 4 | P3 | Verified locally | Two nearby arrows do unrelated things | 1280px · counter, Spaces and blur control occupy separate positions. Tested Previous and Next at 1440px without the edge switcher. |
| 10 | 4 | P3 | Verified locally | The art workspace drops the title while keeping Dictionary | 360px main and 390px mobile · Socrates title visible, expanded credits show artist, date and museum. No Dictionary in art header. |
| 11 | 3 | P2 | Verified locally | An empty search suggests editing shelves | 360px · unmatched query on Lazi’s List offers Search all books and Clear filters. |
| 12 | 3 | P2 | Verified locally | Deep search shrinks a book to a 56 px column | 360px · globe above full-width place control and readable Metamorphosis card. |
| 13 | 3 | P3 | Verified locally | The result counter says “1 BOOKS” | 360px · 1 book and 0 books checked in Deep search. |
| 14 | 3 | P2 | Verified locally | All books creates a very long page and loses search controls on scroll | 360px · 36 of 1,371 initially, then 72. Opened The Return of the Native and returned to its row. Search shortcut visible. Physical phone profiling pending. |
| 15 | 3 | P3 | Verified locally | Changing shelves exits the time and place view | 360px · changed Collections to Lazi’s List then All books inside Deep search. Globe stayed open. |
| 16 | 2 | P1 | Verified locally | The drawing canvas can collapse to zero height | 360 × 640 and 844 × 390. All three layouts measured for book and art. Pen strokes survived layout changes. |
| 17 | 2 | P1 | Verified locally | Footer text and drawing controls paint over each other | Checked Size, Opacity, timer, status and Export in portrait and landscape. Larger system text untested. |
| 18 | 2 | P2 | Verified locally | Formatting takes more room than the note | Checked 360 × 640 journal and typed a paragraph in artwork Compare. Physical keyboard and touch retest pending. |
| 19 | 4 | P2 | Verified locally | Two Study controls lead to different workspaces | 360px · Study this book opened Journal and Sketchboard beside Metamorphosis. Study boards opened Forma. |
| 20 | 3 | P3 | Verified locally | Page references change dramatically with the workspace | 390px → 360px · opened Part I bookmark from Contents after reflow from 50 to 67 pages. Same “between its four familiar walls” passage visible. Older bookmarks retain page fallback. |
| 21 | 2 | P1 | Verified locally | Opening Search from Reading desk can remove the Archive toolbar | 360 × 640. Desk search with and without text, then Archive. All controls returned. |
| 22 | 3 | P2 | Verified locally | Continue Reading opens a generic “Read now” sheet | 390px · Continue Reading opened Part I directly at page 4. After advancing two pages the shelf updated from 2% to 3% on close. |
| 23 | 2 | P3 | Verified locally | Short widths split even a single book title awkwardly | Checked Metamorphosis and Alice at 320 and 360 px. Related book sheet resets to top. Larger system text untested. |
| 24 | 2 | P2 | Verified locally | Shelf actions are hard to spot against dark backgrounds | 320 and 360 px. Checked Audio and ellipsis, measured 44 × 44 and opened Shelves directly. Outdoor contrast untested. |
| 25 | 3 | P3 | Verified locally | The duration changes from the whole book to one part without a clear mobile label | 360px and 1280px · Full audiobook 02:23:47 in details vs Part 1 46:42 at scrubber. Opened Contents with all three parts. |
| 26 | 3 | P1 | Verified locally | Original publication era includes ebook release dates | 390px · Timeline shows Kennedy 1961 and Constitution 1787. Build uses Reader dates for 1,018 works, others undated. Spot check only. |
| 27 | 3 | P2 | Verified locally | A visible query stops applying in Timeline and World map | 390px · Metamorphosis retained across all views. Missing location explained. Edited nonsense query stayed in map and showed zero in both modes. |
| 28 | 3 | P2 | Verified locally | Map points and search modes need clearer alternatives | 390px · keyboard selected United States (3), with focus visible and pressed state on place and World map. Physical screen reader untested. |
| 29 | 3 | P2 | Verified locally | The dictionary leads with an obsolete sense | 390px and 1280px · vermin now leads with the animal and insect sense. Expanded historical Webster entry shows Obsolete. Source files do not identify edition year. |
| 30 | 5 | P3 | Verified locally | The reader loads a Three.js build that warns about deprecation | 1280px · opened Deep search, saw loading state and location selector, rotated globe with ArrowRight, returned to Metamorphosis. No browser errors or warnings. Offline fallback not forced. |
| 31 | 1 | P1 | Verified locally | Escape silently discards a new note | [Desktop and mobile checks](#31-study-note-recovery) |
| 32 | 4 | P2 | Verified locally | The word “board” has several meanings | 390px · artwork actions distinguish gallery collection, Study board and Sketchboard. Forma subtitle checked on desktop. |
| 33 | 4 | P2 | Verified locally | Source filters have no distinct names in the browser snapshot | 1440px · opened Note and visually checked Sort by, Item type and Study board. All three combobox names exposed. |
| 34 | 4 | P3 | Verified locally | A board’s identifying words disappear in the header | 320px · 59-character destination wraps to two lines. Enter on heading reveals full name in Forma. |
| 35 | 4 | P2 | Verified locally | The primary route out of Study looks like an image | 360×740 · visible Spaces control opens the illustrated destinations above local controls. |
| 36 | 4 | P2 | Verified locally | Open Nodus shows a board at a Gallery address | 390px · saved Socrates, opened Study with nodus and item in address, reloaded into details, Back restored Socrates search and one result. |
| 37 | 4 | P2 | Verified locally | The board picker conceals which destination is selected | 390px new name field and 320px existing selection checked. Full name visible below picker and safe gutters on both sides. |
| 38 | 5 | P2 | Verified locally | The malformed source credit is copied into saved work | Saved an unattributed work on desktop and Socrates on mobile. Reopened the older Socrates entry in Study, checked separators and the museum link ending in 436105. At 390 × 844 the copied citation matched the plain-text export including the museum URL. The browser did not confirm file download. |
| 39 | 5 | P3 | Verified locally | Provenance and saving are both hidden under the ellipsis | 390px · title, Jacques Louis David, Details and Save visible on opening. Saved to an existing board without opening the overflow menu. |
| 40 | 4 | P1 | Verified locally | Desktop Ink makes the Map heading almost invisible | 1440×900 · inspected Forma on dark Map with Ink and Ivory, plus 360px breadcrumb and recenter button. |
| 41 | 4 | P2 | Verified locally | The connection is visible only as a thin line in the tested Map overview | 1440px · connected Portraits and Landscapes, checked counts and line, pressed L to open named connections, then verified Undo and removal. Also checked removal at 360px. |
| 42 | 4 | P3 | Verified locally | Different menus expose different tools | Desktop rail and Study Spaces share Ink, Ivory, Account and Help. At 360 and 390px checked Gallery, Library, Study boards, Account and Help. Theme controls remain desktop only. |

## 31 Study note recovery

Verified in an isolated guest workspace through Navigate → Study. Local build only.

- At 1440 × 900, entered a twelve-word note without a title, pressed Escape, and reopened Add → Note. Checked the restored body and status visually.
- At 360 × 640, opened a second Nodus and closed an empty note. The next note was blank. Entered a title, source and body, pressed Escape and reopened. Checked all three fields and the restored status visually.
- Changed the body and reloaded immediately while editing. The latest words returned. Saved and reloaded. Visually confirmed one card, Archive count 1, and a blank new editor. The original Nodus still held the first draft.
- One new note draft per Nodus lives in the same browser profile under the guest or account identity. Save note commits it to Study. Device storage failure, concurrent edits and physical phones remain untested.

## Phase 2 visual checks

Guest preview on the built site. These are browser viewport tests. Live deployment and physical-device checks are pending.

| Source and viewport | Compare canvas height | Split | Focus |
|---|---:|---:|---:|
| Metamorphosis, 360 × 640 | 147 px | 181 px | 320 px |
| Under the Wave off Kanagawa, 360 × 640 | 202 px | 244 px | 412 px |
| Metamorphosis, 844 × 390 | 146 px | 146 px | 146 px |
| Under the Wave off Kanagawa, 844 × 390 | 222 px | 222 px | 222 px |

- Main reader, findings 16–18. Checked the canvas element itself, drew diagonal pen strokes between opposite corners, changed layouts and checked the marks. Confirmed Draw selects Pen. Inspected collapsed and expanded toolbars at 320 × 568, the 390 × 844 brush controls and both landscape slider values. A 320 px book board retained 104 px of canvas in Compare with menus closed. Typed a paragraph and moved to its start in the artwork journal.
- Mobile Library, findings 21, 23 and 24. Verified both search return paths, title wrapping, direct shelf management and audio labels. Checked the header of a related book after leaving a scrolled sheet.
- Follow-up on hardware. Check larger system fonts, on-screen keyboard behavior, outdoor readability and touch drawing.

## Phase 3 · Reading and search

Verified locally in the built guest preview, including 320 × 568, 360 × 740 and 820, 390 × 844 and 1280 × 820. No production release. 19 of 42 findings checked through Phase 3.

- Checked chapter progress beside layout-dependent page numbers and below-one-percent book progress on Collections. After a partial line appeared in Compare, fitted the scrollable body to whole lines and inspected fresh 320 and 390 px views.
- Timeline uses the Reader catalogue for all 1,371 entries. 353 have no recorded work date. This is a consistency check, not independent historical validation.
- Physical-device performance and screen-reader testing remain outstanding. The historical dictionary files identify Webster’s Unabridged without a confirmed edition year.

## Phase 4 · Study and navigation

32 of 42 findings verified in local builds through Phase 4. Tested with a guest profile at simulated widths from 320 to 1440 px. No production release.

- Artwork loading was tested with a delayed local response. The preview remained visible and Retry recovered after a delay. The cause of the original stall is still unknown.
- Checked Map connections, keyboard access to related boards with L, and Undo. Checked the long board name and selected item after reload, then returned to the filtered Gallery with Back.
- Account and Help are available on phone and desktop. Ink and Ivory remain desktop controls. Physical devices and assistive technology were not tested.

## Phase 5 local check

37 of 42 verified locally. Reviewed Gallery at 1280 and 390 CSS pixels and checked the globe in desktop Deep search. The 41 works without confirmed credits use visual descriptions and Artist unknown. Browser widths simulate devices. Build, release verification, account and import checks passed. No deployment.

## Phase 6 local check

42 of 42 reviewed and verified locally. Browser sizes simulate devices. Registration and recovery used a local mock. See the subsequent hosted test below. Public settings confirmed email verification, but did not expose the server password policy. The form uses eight characters for new passwords only. No deployment.

## Hosted email checks

An isolated test alias received both emails. Signup returned a valid confirmation at the site root when the www callback was requested. Recovery returned to https://cntknw.com/Account.html. Updated the test password with the recovery token, signed in with the new password, checked the same account ID and signed out. These were hosted API checks. The form was tested separately with local fixtures. Email links now request the working account URL on both production hosts. The entrance forwards fallback email responses to Account.
