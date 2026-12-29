# CNTKNW reliability review

[Original observations, reproduction steps and retests](CNTKNW-issues.csv) · [Release handoff](PUBLIC_HANDOFF.md)

Phases cover 1. draft recovery, 2. mobile layout, 3. reading and search, 4. Study and navigation, 5. gallery data and performance, 6. onboarding and accounts.

Mark a fix verified only after testing the built UI and checking screenshots. Record dimensions, behavior, limits and release status. Browser sizes simulate devices.

| ID | Phase | Priority | Status | Finding | Verification |
|---|---|---|---|---|---|
| 01 | 6 | P2 | Open | The whole painting is a button with no visible invitation | — |
| 02 | 6 | P2 | Open | A sign-in screen hides the guest experience | — |
| 03 | 6 | P2 | Open | The sign-in form has no visible password recovery path | — |
| 04 | 6 | P3 | Open | Registration changes little besides the heading and button | — |
| 05 | 6 | P3 | Open | The passage makes the other rooms hard to see | — |
| 06 | 5 | P2 | Open | 41 of 59 works have only a number for a name | — |
| 07 | 5 | P2 | Open | Grid order is difficult to predict | — |
| 08 | 4 | P2 | Open | Study can appear empty while opening an artwork | — |
| 09 | 4 | P3 | Open | Two nearby arrows do unrelated things | — |
| 10 | 4 | P3 | Open | The art workspace drops the title while keeping Dictionary | — |
| 11 | 3 | P2 | Open | An empty search suggests editing shelves | — |
| 12 | 3 | P2 | Open | Deep search shrinks a book to a 56 px column | — |
| 13 | 3 | P3 | Open | The result counter says “1 BOOKS” | — |
| 14 | 3 | P2 | Open | All books creates a very long page and loses search controls on scroll | — |
| 15 | 3 | P3 | Open | Changing shelves exits the time and place view | — |
| 16 | 2 | P1 | Verified locally | The drawing canvas can collapse to zero height | 360 × 640 and 844 × 390. All three layouts measured for book and art. Pen strokes survived layout changes. |
| 17 | 2 | P1 | Verified locally | Footer text and drawing controls paint over each other | Checked Size, Opacity, timer, status and Export in portrait and landscape. Larger system text untested. |
| 18 | 2 | P2 | Verified locally | Formatting takes more room than the note | Checked 360 × 640 journal and typed a paragraph in artwork Compare. Physical keyboard and touch retest pending. |
| 19 | 4 | P2 | Open | Two Study controls lead to different workspaces | — |
| 20 | 3 | P3 | Open | Page references change dramatically with the workspace | — |
| 21 | 2 | P1 | Verified locally | Opening Search from Reading desk can remove the Archive toolbar | 360 × 640. Desk search with and without text, then Archive. All controls returned. |
| 22 | 3 | P2 | Open | Continue Reading opens a generic “Read now” sheet | — |
| 23 | 2 | P3 | Verified locally | Short widths split even a single book title awkwardly | Checked Metamorphosis and Alice at 320 and 360 px. Related book sheet resets to top. Larger system text untested. |
| 24 | 2 | P2 | Verified locally | Shelf actions are hard to spot against dark backgrounds | 320 and 360 px. Checked Audio and ellipsis, measured 44 × 44 and opened Shelves directly. Outdoor contrast untested. |
| 25 | 3 | P3 | Open | The duration changes from the whole book to one part without a clear mobile label | — |
| 26 | 3 | P1 | Open | Original publication era includes ebook release dates | — |
| 27 | 3 | P2 | Open | A visible query stops applying in Timeline and World map | — |
| 28 | 3 | P2 | Open | Map points and search modes need clearer alternatives | — |
| 29 | 3 | P2 | Open | The dictionary leads with an obsolete sense | — |
| 30 | 5 | P3 | Open | The reader loads a Three.js build that warns about deprecation | — |
| 31 | 1 | P1 | Verified locally | Escape silently discards a new note | [Desktop and mobile checks](#31-study-note-recovery) |
| 32 | 4 | P2 | Open | The word “board” has several meanings | — |
| 33 | 4 | P2 | Open | Source filters have no distinct names in the browser snapshot | — |
| 34 | 4 | P3 | Open | A board’s identifying words disappear in the header | — |
| 35 | 4 | P2 | Open | The primary route out of Study looks like an image | — |
| 36 | 4 | P2 | Open | Open Nodus shows a board at a Gallery address | — |
| 37 | 4 | P2 | Open | The board picker conceals which destination is selected | — |
| 38 | 5 | P2 | Open | The malformed source credit is copied into saved work | — |
| 39 | 5 | P3 | Open | Provenance and saving are both hidden under the ellipsis | — |
| 40 | 4 | P1 | Open | Desktop Ink makes the Map heading almost invisible | — |
| 41 | 4 | P2 | Open | The connection is visible only as a thin line in the tested Map overview | — |
| 42 | 4 | P3 | Open | Different menus expose different tools | — |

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
