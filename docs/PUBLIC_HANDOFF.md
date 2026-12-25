# CNTKNW public release handoff

Use the release/public-splash branch of HeisLazi/cntknw for [cntknw.com](https://cntknw.com). Fetch before editing. Compare HEAD with origin/release/public-splash. The main branch and feat/phase-4-connections are separate development lines. The latter has uncommitted entrance, navigation, test and documentation changes. Preserve them and the unrelated documentation ZIP. Do not deploy those files as part of this release.

## What visitors get

- Enter through the animated splash and Passage. Use the miniature Passage or hold Q or the middle mouse button to switch spaces.
- [Library](https://cntknw.com/Reader.html) has 1,370 catalogue records. The offline bundle contains 12 original texts and 15 additions. Many other records open Gutenberg. Streaming narration and remote covers require connectivity. The dictionary saves selected words with sentence context. The reader supports page spreads, split Study, annotations and narration where available.
- [Gallery](https://cntknw.com/Gallery.html#boards) has 18 museum works and 42 selected original works. Three museum works also appear among the 45 picks. The 3D room is archived and excluded from the active build.
- [Study](https://cntknw.com/Study.html) connects quotes and artwork regions on Nodus boards within Forma. The journal and canvas support formatting, drawing, image edits and connections. Browser data is local to the origin. A deployment does not transfer local notes, uploads or cover overrides.
- The four selected books are Metamorphosis, Meditations, The Republic and Thus Spake Zarathustra. Sacred texts has six entries, Philosophy ten and Africa & the diaspora three. These collections overlap. Inferno has 34 cantos. The Bible and Qur’an have section navigation.

## Changes and risks

The public build supersedes d4a77a3. Gutenberg 1452 has been removed from selection.json, the theme, bundled files and offline manifest. The reader migrates favourites and recents for both previous catalogue layouts. Stable book IDs retain other saved data. Never recycle IDs. The service worker moves existing offline downloads into the cache used by the reader and drops that retired URL. A device must reconnect to receive the new worker. No private uploads are removed.

The collector uses browser-local changes first. A fresh browser shows the published defaults. Review Copy Desk exports before transferring numeric book and art IDs to selection.json. Do not publish the entire export, personal uploads, or storage snapshots. Artwork labels are one-based but internal original IDs are zero-based. Museum IDs are 100000 plus the Met object ID. Books use Gutenberg IDs. Keep library additions separate from Lazi’s List.

## Release checks

Follow [build and test instructions](../splash/README.md). Check all three shelf counts and both lists in a clean browser, search for the removed title, open Inferno and verify Contents. Test offline downloads in a disposable browser profile before claiming a complete offline regression pass. A Git push creates a preview. Verify the exact SHA, create a Vercel production deployment from that preview, then verify the public domain. Roll back through Vercel to a known deployment if needed. An older build can reintroduce removed material.

## Next design decision

Review the three original cover prototypes at /CoverProof.html on the local desk. Inferno uses descending rings, Tao Te Ching uses crossing waves and The Souls of Black Folk uses overlapping ellipses. Compare them at shelf and detail sizes before adoption. Preserve personal cover priority, independent title and author typography and the edition reset. No draft is a public default yet. Keep commercial books out of the public bundle without redistribution rights. The editor wants to supply public copy personally.

## Documentation scope

The root README introduces both lines. The documentation index separates historical specifications from this release. Historical audits and sealed v0.2 documents retain their original dates. Their gate results do not certify the public build. Check dependency alerts on the default branch separately.
