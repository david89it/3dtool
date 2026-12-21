# Handover

The one document to read before working on Flat Planner. The folder map and
file-size conventions are in [`docs/architecture.md`](docs/architecture.md). It is kept short on
purpose: read this, then only the files your task names. Update the
"State" and "Log" sections at the end of every piece of work.

Last updated: 2026-12-20, after the interior polish, the loft roof and the hidden reception door.

## 1. What this is

A browser app for planning the interior of 18B Balmore Street, London N19,
a split-level Victorian flat the owners are buying. The main user is a
designer, not a programmer. The original brief is in the first section of
`README.md` and in `DECISIONS.md`. The product goal is to help them decide
how to renovate and furnish the flat. The first decision is opening the
kitchen into the reception, which needs a structural engineer, Building
Control and the landlord's licence.

Main loop: **plan → furnish and finish → 3D walk**, with Checks and Budget as overlays (v2 shell; the old Trace, Openings and Advice modes are gone). Ease of use
beats feature count.

## 2. Ground rules

- Stack is fixed: Vite + React + TypeScript (strict), react-konva (2D),
  three / @react-three/fiber / drei (3D), zustand + immer, fuse.js,
  pdfjs-dist, idb-keyval. Also approved: vitest, @playwright/test,
  @anthropic-ai/sdk. **Ask before adding any other library.**
- Millimetres internally. Plan y points down (from the rear of the house to
  the front). Show units with `formatLength` / `parseLength` in
  `src/model/units.ts`.
- Write all UI text in plain language. No "node", "mesh" or "vertex" in the
  UI. Every number she sees is editable. Hit targets are at least 44 px.
- Data model: `src/model/types.ts` follows the brief exactly. Any new field
  is marked `EXTENSION:` with a comment saying why.
- Every edit goes through the store (`editLevel`, `commit`, or gestures for
  drags), so it can be undone and is saved automatically.
- Each change comes with unit tests for its logic and a Playwright test for
  its main flow. `npx tsc -b`, `npx vitest run` and
  `npx playwright test --trace off` must all pass before you commit.
- Commit messages end with the two attribution lines used in `git log`.
  Never push unless the brief tells you to; the lead agent pushes.
- Agents run on Sonnet 5.5 with fresh context. Run at most two at a time.

## 3. Map of the code

| Folder | What lives there | Start with |
| --- | --- | --- |
| `src/model` | Types, store (zustand + immer patches), undo history, units, autosave and file save/open, seed project (private; loaded via `firstRun.ts`), encrypted-seed unlock, schemes ("Options"), paint palette, wall faces, saved colour schemes (`finishSchemes.ts`) | `types.ts`, `store.ts` |
| `src/geometry` | Wall graph, mitred joints, room detection, dimensions, snapping, openings rules and edits, calibration | `wallGraph.ts`, `rooms.ts`, `openings.ts` |
| `src/catalogue` | about 95 items as data, shape helpers, state sizes, footprints, `obstacleRects`, parametric builders (bookcase surround), colours | `items.ts`, `data/*`, `catalogue.ts` |
| `src/editor2d` | Konva canvas, layers, tools for each mode, hit testing, `canvasApi` bridge (also used by tests) | `PlanCanvas.tsx`, `tools/*` |
| `src/rules` | 23 layout rules (one file per group in `groups/`), engine, fixers | `registry.ts`, `engine.ts` |
| `src/view3d` | 3D scene, wall profiles with holes, walk physics, materials and finishes | `View3D.tsx`, `sceneBuild.ts` |
| `src/advice` | Optional Claude API client (`claude-opus-5-5`, key kept in the browser): advice and describe-a-piece | `claudeAdvice.ts`, `describeItem.ts` |
| `src/ai` | AI magic: furnish a room, colours from a photo, Ask bar commands (all go through `claudeClient.ts`) | `furnishModel.ts`, `space.ts`, `commandApply.ts`, `moodModel.ts` |
| `src/report` | Report a problem: address priority, console ring buffer, details, mailto builder | `report.ts`, `address.ts` |
| `src/ui` | Panels, mode bar, inspector, dialogs, tour, shortcuts, options | `App.tsx`, `Inspector.tsx`, `inspector/*` |
| `e2e` | One Playwright spec per phase or feature | Load the app with `?notour` |
| `assets` | Agent's floorplan, brochure, listing photos (**private**, see §5) | |

Conventions that are easy to get wrong:

- **Walls** are centrelines between shared nodes. Labels show the inside
  face. Openings use `offset` measured from node `a`.
- **Items:** `pos` is the centre of the item in its base state. Front faces
  local +z (down the screen at 0°). Rotation is clockwise. Other states
  (such as a deployed Murphy bed) keep the back edge fixed.
- **3D:** levels share one plan frame and are stacked at their `elevation`.
  Inactive options are hidden through `activeLevelsResolved()`.
- **Rules** apply when the catalogue item's `rules` list contains the rule
  id.
- **Test hooks:** `window.__flatplan` gives `store`, `canvas` and
  `skipTour`; `window.__flatplan3d` exists in dev builds only.

## 4. How to run things

```bash
npm install
npm run dev                          # http://localhost:5173 (?notour skips the tour)
npx tsc -b && npx vitest run         # types + unit tests
npx playwright test --trace off      # e2e; PW_PORT=5191 if 5173 is taken
npm run build                        # static site in dist/
VITE_PUBLIC_BUILD=1 npm run build    # public build: empty start, no seed (see §5)
```

- **Chromium** is preinstalled; do not run `playwright install`.
- **Worktrees:** in a git worktree, copy `node_modules` with
  `cp -al ../../node_modules .`. A symlink breaks Vite's PDF worker path.
- **3D e2e** is slow the first time while three.js loads. Allow 30 s.

## 5. Hosting and the preview link

- **Preview:** the private preview is a claude.ai artifact at
  https://claude.ai/artifact/9ysqKNEzu1cCQavV62tr3R (the lead agent publishes
  it). That viewer blocks downloads and calls to other sites, so saving a
  file, PNG export and Ask Claude only work locally or when hosted. To
  publish, the built JS must have control characters and U+FFFD escaped (see
  the Log).
- **GitHub Pages (built, not yet live):** https://david89it.github.io/3dtool/
  is a **public** site that starts empty. `.github/workflows/pages.yml` runs
  on every push to `claude/flat-planner-brief-o4stwd` and on manual dispatch:
  `VITE_PUBLIC_BUILD=1 npm run build`, then `scripts/encrypt-seed.mjs` writes
  `dist/seed.enc`, then the Pages deploy. The Balmore seed, the floorplan
  crops and the "measure me" notes exist only inside `seed.enc`, encrypted
  with the repository secret `SEED_PASSWORD`; visitors unlock it with
  *File → Open our flat…* (`src/model/seedCrypto.ts`, `src/ui/UnlockDialog.tsx`).
  **Owner steps:** add the secret `SEED_PASSWORD` (a long passphrase) and set
  Settings → Pages → Source to GitHub Actions. Without the secret the site
  publishes with no unlock option. Optional third step: add the secret `REPORT_EMAIL`
  (where *Report a problem* emails go); it is written only inside `seed.enc`.
- **Privacy:** `assets/` and the seed contain the flat's address, plan and
  photos. They must never reach a public build: the seed is loaded only
  through `createStartProject()` in `src/model/firstRun.ts`, behind the build
  flag. After any change to boot or seed code, build with the flag and grep
  `dist/` for "Balmore", "N19" and "floorplan-bleuplan". Never commit a
  `seed.enc` or a password.

## 6. State

**Done (on `claude/flat-planner-brief-o4stwd`, pushed):**

- Brief phases 1–6: trace, openings, furniture, rules and advice, 3D walk,
  tour, shortcuts, options, touch.
- iPad and keyboard fixes from `UX_REVIEW.md`: under 1000 px the details panel opens on selection
  (on pointer-up, not during a drag) and closes on deselect; every `role="dialog"` takes focus, traps Tab
  and returns focus (`useWindowFocus` in `ui/useDialogEsc.ts`, called once from `App`); Esc on a window no
  longer deselects (`keyWasForWindow`); measure-note length and plan image rotation are click-to-type, one-size
  items say "one size"; at 1100 px and under the top chrome is two rows (name and floors, then modes and
  everyday buttons) with Versions, Budget, units, Report, Shortcuts and Settings under "More", and the tool
  hint has its own strip under the plan. Tests: `e2e/ipad-ux.spec.ts`.
- Clearer opening placement: explains full walls and fits openings into
  leftover space.
- Bookcase surround that frames an opening, a colour for each item,
  Japanese bath, and footprints for each part (aae34b5).
- Site measure (`src/sitemeasure`, its UI state in `state.ts`, not the
  store), the LiDAR app guide, and scan import (`src/import`): RoomPlan
  USDZ/USDA/USDC via three's `USDLoader`, and DXF as `Level.vectorUnderlay`
  with snapping to its line ends.
- GitHub Pages workflow, public build mode and the encrypted seed (see §5).
- Versions: named saves, automatic snapshots before big changes, restore with
  a safety copy, plain-language change lists, history optionally inside a
  saved copy (`src/model/versions.ts`, `diffProjects.ts`,
  `src/ui/VersionsPanel.tsx`; `store.snapshotBefore(reason)`).
- Engineer and landlord pack: File → *Print or save as PDF…* (`src/print`),
  notes on the plan (`Level.notes`, `src/model/notes.ts`, Trace panel *Notes*),
  `canvasApi.renderLevelImage`, and the structural badge shrunk to a ⚠ pin
  (`src/editor2d/pins.ts`).
- Materials and paint: a 32-colour palette plus any hex (`src/model/palette.ts`,
  `src/ui/PaintGrid.tsx`), paint per wall face (`Wall.faces`, click a wall in
  3D or use the 2D wall panel), ceiling colour, woodwork colour with skirting
  and door frames, five new floors, and saved colour schemes keyed by room
  name (`Project.schemes`, `src/model/finishSchemes.ts`).

- "＋ Add your own piece" (`src/ui/addPiece/*`, the one entry in Furnish): one box takes a
  shop link, a picture link, a photo or screenshot (drop, paste, Choose photo) or words
  (`src/advice/pieceInput.ts` detects the kind and words the one guidance line;
  `describeItem.ts` and `describeModel.ts` talk to Claude). Claude returns a sized,
  coloured item built from the closest catalogue shape, saved in
  `catalogueOverrides` as `ai-…` with `CatalogueItem.tint` and `.source`. Without a key,
  or via "Enter sizes myself", the same dialog is the sizes form (`ManualForm`, which builds
  the item with `catalogue/customItem.ts`, `custom-…`).

- Costs and shopping list: price, shop, link and status on each piece,
  paint and flooring quantities per room, Budget panel (£ button, File menu),
  copy as a list, CSV, and a Budget page in the print pack
  (`src/model/costs.ts`, `costEdits.ts`, `src/ui/BudgetPanel.tsx`,
  `Project.costSettings`).
- Real sun and sun hours (`src/view3d/sun.ts`, `sunHours.ts`, `sunState.ts`,
  `SunRig.tsx`, `SunPanel.tsx`): real sun for N19 by date and time in London
  time, play the day, dusk and night, a sun-hours table per room for four
  dates, and an optional floor heatmap. `PLAN_UP_BEARING` in `sun.ts` is the
  one number to correct with a compass at the flat. Neighbours are not modelled.

- UI batch part A: collapsible side panels (`[` and `]`, remembered, overlays
  under 1000 px: `ui/layoutState.ts`, `PanelSlot.tsx`), right-click and
  long-press menu on the plan (`editor2d/contextMenu.ts`, `contextActions.ts`,
  `ContextMenu.tsx`), undo history list (`ui/UndoHistory.tsx`, `historyRows` in
  `model/history.ts`), room views (frame in 2D and 3D, walk in here:
  `ui/roomViews.ts`, `roomViewBridge`). No store changes.

- UI batch part B: multi-select in Furnish (Shift-click, Shift box, touch
  long-press then drag; `Selection` kind `items`), groups (`Level.groups`,
  `src/model/groups.ts`, `editor2d/selectionActions.ts`, `ui/MultiPanel.tsx`),
  align and space evenly, and Ctrl/⌘ K search (`ui/searchIndex.ts`,
  `CommandPalette.tsx`, `paletteCommands.ts`). Pieces in groups follow options
  (`cloneLevel`) and show in the versions change list.

- Pack follow-ups: *Compare with* a saved version in the print view
  (`src/print/compare.ts`): walls removed, new, widened and removed openings,
  structural wording, dashed red ghost walls on floor plans
  (`renderLevelImage` option `ghostWalls`), and 3D per floor, with before and
  after for changed floors, from an off-screen renderer
  (`src/view3d/Offscreen3D.tsx`, `renderOverview3D` in `captureBridge.ts`).

- Report a problem (`src/report/*`, `src/ui/ReportDialog.tsx`): top bar button, File menu, Ctrl/⌘ K
  and the error screen; email link under 1800 characters plus *Copy everything* and picture copy or
  download; the address comes from Settings (per browser) or `Project.reportTo`, set only by the
  encrypted seed from the `REPORT_EMAIL` secret. `noAddress.test.ts` keeps addresses out of the repo.

- Safety batch: "Save a copy" reminder (`model/copyReminder.ts`, `ui/CopyReminder.tsx`), one editor tab
  at a time with an overlay and "Use this tab" (`model/tabOwnership.ts`, `tabLock.ts`, `ui/TabOverlay.tsx`),
  Settings → Recovered backups (`model/backups.ts`, `ui/RecoveredBackups.tsx`), and `nodePos` no longer throws
  (`findNodePos`, `findWallEnds`, `wallEnds` degrade to zero length). `e2e/safety.spec.ts`.

**In flight:** none.

**Blocked:**

- **Pinterest import:** the "home" board is secret, so signed-out access
  gets a 404. Two ways forward: the owner makes it public, or sends images
  in folders per room or the pin links. The scraper is ready in the
  worktree branch `worktree-agent-a5b0b6a35de7f154a`
  (`scripts/pinterest-scrape.mjs`, uncommitted). Never sign in with the
  owner's account.

**Next, in order:**

1. Site visit: type in the numbers marked ≈ (loft knee wall height, pitch, flat ceiling height, loft
   outline and ridge direction; chimney breast sizes). Everything else for the loft and chimneys is built.
**Backlog (tracked, not scheduled):**

- From `UX_REVIEW.md`: no P2 items left except keys 1 to 5 for the modes and the P3 polish list.

**Parked:** path-traced photo render, dark mode, electrics layer, live Pinterest sync, fps meter.

**Known gaps:**

- Multi-select and groups: the touch route (hold on empty floor then drag, and
  *Add to selection* in the menu) is not tested on a real iPad; Playwright
  covers mouse and keyboard only. Groups are not shown in 3D or the print
  pack, and a group has no outline until selected. Search covers only the
  option of each floor that is showing, and does not look inside notes or
  budget fields.
- Print pack: a wall that is only shortened is not reported as removed;
  ghost walls are plain rectangles (no mitred corners); 3D pictures use simple
  lights, no sun shadows or furniture lights; floors that were added or
  deleted since the version are ignored; the structural pin is not tappable in
  Furnish mode; notes can only be selected in Trace mode.
- Roof slopes: planes from one or two walls only (no hips, dormers or off-axis ridge); the seed loft's outline is copied from the second floor and the ridge direction is a guess; no head collision in walk mode (eye height is clamped, and you cannot step under 1.1 m). The seed's chimney pieces overlap the old solid masses in 3D (same colour).
- Materials: schemes do not include single-face wall paint; a window or door
  between two rooms takes the woodwork colour of the room on the wall's left;
  skirting is straight boxes (no mitres at corners); the face-click path has
  unit tests but no end-to-end click test; paint colours are chosen by eye.
- Wall-hung items follow their wall (`src/model/mounted.ts`), but one on a wall removed by merging corners is detached, and a wide one can overhang the end of a short wall.
- Fire escape rule (`src/rules/escape.ts`) is guidance only: it checks routes through the kitchen and a kitchen that opens onto the stair or hall on the bedrooms' way out (door = info, cased opening = warning), not distances or door ratings. The seed does not warn after opening the kitchen into the reception (its bedrooms leave by the stair, not through the kitchen).
- The building floats in 3D because only the entrance hall is modelled at
  ground level.
- Seed stairs are rough.
- A painted item's white parts (pillows) take its finish.
- Not tested on a real MacBook or iPad.
- UX review leftovers (mode keys 1 to 5, 3D panel as a bottom sheet, other P3 polish): `UX_REVIEW.md`. The tool hint strip needs `:has()` (Safari 15.4+).
- Ask Claude (advice and describe-a-piece) was tested only with a mock; the structured-output reply and URL image blocks have not met the real API. A tinted item has one colour for all its body materials.
- Scan import has not been tried on a real RoomPlan export. Scans line up
  only by their top-left corner. The site-measure checklist is long (192
  steps on the seed) and its progress is saved per browser.

## 7. Brief template for a new agent

Copy this and fill it in. Keep it self-contained, because the agent has no
other context.

```
Read HANDOVER.md, then only these files: <list>.
Goal: <one sentence, user-facing outcome>.
Build: <numbered, concrete behaviour; data-model extensions allowed: <list>>.
Do not touch: <files/areas another agent owns>.
Done when: <tests to add>; `npx tsc -b`, `npx vitest run`, `npx playwright test --trace off` pass.
Update README (usage) and DECISIONS.md (assumptions). Commit with the attribution lines; do not push.
Report in under 300 words: commit hash, what works, model/store changes, known gaps.
```

## 8. Log (newest first, one line each)

- 2026-12-21 · kitchen breast · `wall-fold-table-shelves` (three oak shelves and a 1.2 x 0.7 m fold-down oak table, no cupboard) replaces the drinks unit on the kitchen chimney breast in the three interior schemes (down in 1 and 2; folded and 1.0 m wide in 3). Builder fix: `item`/`against` with a `state` keep the folded `dims`/`pos`, so an open state is not applied twice.
- 2026-12-21 · catalogue · `larder-fold-table` (from the owners' reference picture): 1.2 x 0.45 x 2.4 m painted larder (joinery, default tint pale sage) with an oak-lined bay, two oak shelves, top cupboards, low cubbies and a flap that folds down into a 1.0 m oak table on one leg at 86 cm; tall larder door beside. States folded / deployed (1.45 m out). Sizes typical, not stated.
- 2026-12-21 · catalogue · `island-inglesham` (Cotswold Co Inglesham whitewash oak breakfast bar island, 140 x 70 x 90 cm, sizes from the owner; the maker's page is behind a bot check). Body set back for a 14 cm overhang on one long side.
- 2026-12-21 · arches in the overview · In the cut-away overview a wall with an arched or shallow-arched opening is built full height (`buildLevel` in `sceneBuild.ts`), so the arch shows. Test in `doorStyles3d.test.ts`.
- 2026-12-21 · markup · Draw and comment on the plan, then Send to Claude (picture + text to paste or share): `Level.markup`, `src/model/markup.ts`, `src/editor2d/markup/*` (overlay, toolbar, send dialog, state), `layers/MarkupLayer.tsx`, `src/report/markupText.ts`, `renderLevelImage({ markup })`, Markup chip in `ModeBar`, M shortcut. Tests: `markup.test.ts`, `markupText.test.ts`, `e2e/markup.spec.ts`. See DECISIONS.md.
- 2026-12-20 · walk start · Walk always starts in the middle of a room (`centreSpot`, nearest clear point to the label) facing its deepest view (`walkStart` in `cameraViews.ts`); the picked room, else the biggest. Leaving Walk forgets the last spawn (View3D effect). Walk lens about 90 degrees across (`walkFov`, 60 to 80 vertical).
- 2026-12-20 · handed pieces · `CatalogueItem.handed` (button text) and `PlacedItem.params.mirror` (1 = other hand, parts flipped across the width in `itemParts`); the corner sofa has "Swap chaise side" in the item panel. Tests: `catalogue.test.ts`, `e2e/corner-sofa-hand.spec.ts`.
- 2026-12-20 · loft idea on old lofts · `loftMediaRoom` starts from the measured loft (`buildLoft`) when the saved loft is not that shape (`hasMeasuredLoftShape`), e.g. the first full-footprint guess with slopes on the short walls, which an owner had edited and so kept. Test in `variants.test.ts`.
- 2026-12-20 · interior polish · Clay walls retuned (#b98170, was an orange #b5593f) and the rugs/chairs that matched it. Guest room wall bed is now the oak desk-front cabinet `bed-murphy-desk` (extended: panelled doors, desk flap down at 750 mm, 1.65 x 0.8 m, 2.15 m out), the owners' Studio MORPHY is the documented alternative. New catalogue pieces: `shower-niche`, `drawer-bench`, `hanging-rail`, `understairs-doors`; the `vanity` has a fluted front. Stair cupboard is a cased opening 1.8 m high with `understairs-doors` in front (drawn closed). Bedrooms get oatmeal carpet; bedroom 1 has an open wardrobe on its east wall. Cameras retaken for half-landing, loft view 2 and bedroom 1; pictures regenerated by `e2e/layout-ideas.spec.ts`. The half-landing now has a sliding bathroom door, an XL vanity, the laundry in the top-right corner and a hand basin in the guest WC; an eighth layout (bedroom 1, bed on the chimney wall, `secondFloorFinished(main, 'king')`) was added. First-floor alcove joinery with a coffee bar (Gaggia E24, Eureka Mignon) and a drinks bar: `src/catalogue/data/alcove.ts`, `kitchenBars` and the `fitted` option of `musicWall` in `src/model/variants/interior.ts`.
- 2026-12-20 · Arched openings: `Opening.head` (square / arch / segmental), geometry in `src/geometry/openingHead.ts`, curved holes, fanlights and architraves in `sceneBuild.ts`, dashed head in the plan, "Top shape" in the opening panel; used in the arched fallback layout. See DECISIONS.md. Test: `e2e/arch.spec.ts`.
- 2026-12-20 · loft roof and media room · The loft now has its real roof (0.5 m knee walls, 47 degree slopes, 2.05 m ridge along x; 0.49 m of standing height; `LOFT_KNEE`/`LOFT_PITCH` in `seed.ts`). `SEED_REVISION` 4: untouched lofts of revisions 1 to 3 are replaced (`seedLoftV2.ts` is revision 2/3), edited ones get "Loft · roof shape from photo". New catalogue pieces: `sofa-togo-2`, `stand-pedestal-bendy-low`, `tv-lg-c9-pedestal`. "Interior · Loft media room" replaces the TV snug (`variants/loft.ts`); read the loft section of `docs/variants/interior-brief.md` (viewing distance is about 1.6 m, and why). `IDEAS_FLOOR=loft` limits the layout-ideas pictures to one floor. `repairProject` drops damaged roof slopes.
- 2026-12-20 · interior pass · Seven layout ideas ("Interior · …" and the dressed fallback "Architect · Arched opening, lighter works"): first floor *Japandi minimal*, *Dining in the living room*, *Dining in the kitchen* (all `firstFloorBase(main, 'open')` plus `musicWall` in `variants/interior.ts`); half-landing *Shower room and guest WC, finished* (`halfLandingFinished`); second floor *Guest study, bedroom 1, stair storage* (`secondFloorFinished`); loft *Loft TV snug* (now the media room, see the next entry). The open plan itself is no longer a layout, only a base. The owners' kit is placed on one shared music wall (screen on the chimney breast, projector hung 2.66 m from it, KEFs on USM modules in the alcoves, sub in the corner, Marantz and turntable on a 2 x 1 USM); the Warren sofa bed's 2.25 m fold-down keeps 1.4 m in front of the sofa clear. New: `PlacedItem.params.lift` (mm off the floor, used by `itemParts`), `Builder.usm`, `Builder.retitle`, wall finish `wall-tile-beige-stacked`, floors `floor-pale-oak-even` and `floor-pine-even` (`Finish.even`), brass for the towel rail, walk-in shower and vanity, the screen's frame no longer coplanar with its picture. Read `docs/variants/interior-brief.md` (concept, palette, pieces, AV reasoning, weak points per scheme; the warnings left and why). `index.json` has `concept`, `palette`, `items`, `takes` per layout; `e2e/layout-ideas-concepts.ts` holds the text and the eye-level cameras. Bedroom 1's storage picture is retaken (wardrobes, and the stair cupboard as a separate view).
- 2026-12-20 · architect pass · The 13 layout ideas are replaced by four ("Architect · …": open plan with glass-brick stair corner, arched opening, guest WC + shower room + laundry, wall bed + wardrobes + stair storage; no loft). `addLayoutIdeas` now removes older "Idea · " layouts first (toast says replaced/added). Plan builders are exported for the interior pass: `firstFloorBase`, `halfLandingBase`, `secondFloorBase` (`src/model/variants/`). Read `docs/variants/architect-brief.md` (purpose, walls, fire strategy, costs). Pictures and `index.json` in `docs/variants/` come from `e2e/layout-ideas.spec.ts`; cameras and text in `e2e/layout-ideas-concepts.ts`. The builders follow the owner's measurements when the seed has them. 
- 2026-12-20 · loft, header, kit · Loft measured off the agent's floor plan (`buildLoft` in `seed.ts`, 2.05 m ceiling, two chimney breasts, stair box). Saved plans now take seed updates: `Project.seedRevision`, `model/seedRefresh.ts` (untouched loft replaced; edited loft kept and the new one added as the layout "Loft · estimated from the floor plan"), `seedLoftV1.ts` holds the old loft for comparison, `addLevelAsOption` in `schemes.ts`. Floor tabs truncate (layout name first) with a tooltip, no more overlap with the Ask bar (`e2e/header-fit.spec.ts`). New category "Sound and screens" (`catalogue/data/av.ts`: KEF Q1, stand, Cambridge SX-120, LG C9 stand/wall, Marantz M1, turntable, Hisense M2 Pro, 100" screen) and `bed-murphy-studio-v` (maker's figures). Seed revision 3 also applies the owner's measurements to the first, half-landing and second floors (see DECISIONS); `buildSeedLevel(id, measured)`. `variants.test.ts` and `addIdeas.test.ts` cases fail until the layout ideas are reworked for the new loft and walls (e2e `layout-ideas` not run).
- 2026-12-20 · variants · Layout-idea pictures: the doll's-house `-eye.png` are replaced by two full-wall interior views per idea (`<slug>-view1/2.png`, High tier, eye 1.5–1.6 m, wall bed folded or deployed); `index.json` has `views: [{file, caption}]` instead of `eyeLevel`. Cameras live in `e2e/layout-ideas-concepts.ts`; test-only hook `window.__flatplanStill(eye, look, fovH)` (dev builds, `View3D.tsx`).
- 2026-12-19: **Layout ideas, design review.** Lead-architect/interior-designer pass over the 13 ideas. Concepts first in `docs/variants/concepts.md` (floor diagnoses, per-idea intent, palette, realism and £ ranges, what changed and why); then `src/model/variants/*` rebuilt to match: real ergonomics (island 1.1 m aisle, table 75 cm from the island, TV 1.9 m from the sofa, WC 600 mm clear, basin fronts, Murphy deploy zones clear), a scheme per idea (room floor/wall/ceiling/woodwork via new `Builder.look`, accent faces via `Builder.accent`, `tint`/`finish` on items). The half-landing closet idea is now *Separate WC, shower room, laundry tower* (partition moves 300 mm so the toilet has its 60 cm; glass bricks screen the shower): **renamed, so anyone who already added the old ideas gets both**; the other 12 names are unchanged and stay idempotent. No catalogue changes. Pictures per idea (plan, eye level inside the key room, overview of that floor only) come from `e2e/layout-ideas.spec.ts`; eye positions and concept text live in `e2e/layout-ideas-concepts.ts`; `docs/variants/index.json` carries both. Known leftovers: a few tight-space rule warnings (galley triangle, shower-to-vanity) are left visible on purpose.
- 2026-12-19: **Layout ideas.** "Add Claude's layout ideas" (layout pill menu and main Menu) appends 13 extra layouts named "Idea · …" to the first, half, second and loft floors, built from each floor's current main layout (nothing changed or deleted, idempotent by name, one undo step, not in the first-run seed). Generators are pure and live in `src/model/variants/` (`kit.ts` builder, one file per floor, `index.ts` `addLayoutIdeas`); they open up the living/kitchen wall (steel beam, glazed sliding door, glass bricks, bay kitchen), annex the utility cupboard into the half-landing bathroom (WC closet, alcove WC, wet room), and give the guest room a Murphy bed with a desk (new catalogue item `bed-murphy-desk`, size a guess). Rules engine now ignores non-hinged door styles in door-swing. Pictures of every idea are in `docs/variants/` (index.json lists them), made by `e2e/layout-ideas.spec.ts`. Ground floor skipped (hall about 0.8 m wide). See DECISIONS.md "Layout ideas".
- 2026-12-19 · door styles · Doors can slide, sit in a pocket or fold, and be glass (`Opening.style`, `.glazed`); walls can be glass bricks or a steel-framed glass screen (`Wall.infill`). Pure layouts in `src/geometry/doorStyles.ts` and `glazedScreen.ts`, 3D in `sceneBuild.ts` / `doorLeaves.ts` / `glassData.ts`, 2D in `WallLayer.tsx`, panels in `OpeningPanel` and `WallPanel`. The door-swing rule ignores sliding and pocket doors. `e2e/door-styles.spec.ts` writes `docs/render/door-styles-*.png`.
- 2026-12-13 · Phone viewer: `src/ui/phoneMode.ts` (rule), `src/ui/phone/*` (shell), `src/view3d/phone/*` (dock, sheet, hint), `View3D phone` prop. Test: `e2e/phone-viewer.spec.ts`; screenshots in `docs/phone/`. See DECISIONS.md.

- 2026-12-09 · floor textures · Painted concrete, carpets, tiles, cork, sisal, rubber and pattern tile now have generated colour and bump maps (`view3d/floorFinishData.ts`, seeded, no downloads; `drawFinish` and the 3D floor material both use it, so the swatches match). Real sizes: grey tile 600 x 600 and white tile 300 x 300 with 7 mm grout, sisal squares 31 mm, studs 25 mm apart. Wood floors and patterns are untouched. The overview background is a cooler `#c8d0d7` and the contact shadow has a tighter second halo (`SoftGround.tsx`), so every floor reads against its surroundings. Swatch thumbnails are drawn at 512 px and shrunk (`ui/PaintGrid.tsx`). Test: `floorFinishData.test.ts`; pictures `docs/render/floors-*.png`. See DECISIONS.
- 2026-12-06 · flicker + finishes QA · Findings in `docs/finishes-qa.md`. **3D depth:** a fixed layer order for ties (`view3d/depthOrder.ts`, units-only polygon offset, a layer per wall colour), tighter near/far (`DepthRange.tsx`), doorway floor strips and holes for free-standing loops (`flatGeometry.ts`), stacked rugs lifted (`rugStack.ts`), heatmap and face highlight layers; `coplanar.ts` + `coplanar.test.ts` audit the seed and a stress room; `scripts/flicker-probe.mjs` nudges the camera and diffs pictures (dev server, `PW_PORT`); dev hook `__flatplan3d.place/near/far/target`. **Apply to all:** the old "All floors" re-applied a saved scheme over her change; new "Use this floor in every room on this floor / in the whole flat" (`model/floorCopy.ts`, `view3d/FloorCopy.tsx`), schemes can be renamed (`view3d/FinishSchemes.tsx`). **Finishes:** wood-to-wood changes from Ask bar and photos keep pattern and direction; sofas and rugs get a Fabric colour picker (`tint`). **Open loops:** `geometry/openEnds.ts`, ring and dashed line on the plan (`editor2d/layers/OpenEndLayer.tsx`), one line in the details (`ui/inspector/OpenEndNote.tsx`). Tests: `floorCopy`, `coplanar`, `openEnds` unit tests, `e2e/finishes-qa.spec.ts`, `e2e/flicker.spec.ts`; pictures `docs/render/qa-*.png`. See DECISIONS.

- 2026-11-30 · Add your own piece · "＋ Add your own piece" replaces "Describe with Claude…" and "Add custom item…" (`DescribeItemBox` and `CustomItemDialog` are gone; new `src/ui/addPiece/*`, `advice/pieceInput.ts`, `advice/pieceImage.ts`, `catalogue/customItem.ts`). One smart box: shop page link (web_fetch), picture link (URL image block), photo, pasted or dropped file or screenshot (base64 JPEG, long edge at most 1568 px), or words; a photo can carry words ("but 80 cm wide"). One line of guidance that adapts; staged progress ("Reading the page…", "Measuring…"); result card "Found: name · W × D × H cm" with the source of the sizes, "≈ … measure me" when estimated (sets `measureNote` on the item and `estimated` on the placed piece); "Place it" arms placement, "Save to Your items" keeps the old behaviour. Failures: blocked page, Pinterest (no request is made) and no key all answer in plain words and point to Choose photo or the sizes form. Still `FAST_MODEL`, same request conventions. Tests: `e2e/describe.spec.ts`, `e2e/addPiece.spec.ts`, `e2e/piece.ts` (helpers), `src/advice/pieceInput.test.ts`; screenshots `docs/v2/E-add-piece-*.png`.

- 2026-11-30 · v2 wave D (onboarding and starters). **Room starters**: `src/starters/` (`recipes.ts` the layouts as data, `frame.ts` wall frames, `plan.ts` deterministic placement checked by the rules engine, `index.ts` `startersFor`), shown as "Start this room" cards in the room details (`ui/starters/*`) when a room has fewer than 3 pieces. **Ghost preview**: starters share wave C's one preview (`ai/AiGhosts` + `ai/FurnishBar`, state in `ai/aiUi.ts`): a starter sets `useAiUi.furnish` with `kind: 'starter'`, one option per layout, so 1/2/3 switch layouts and Use this is one undo step. **Tour**: `src/tour/steps.ts` (pure steps and "did she do it" checks) and `ui/Tour.tsx`: floor, draw a room (only on an empty plan), tap a room, starter or sofa, drag, floor finish, 3D, then optional Connect Claude; remembered per browser, `?notour` suppresses it, restart in Menu > Help. **Look-book**: Share > Look-book (PDF) (`src/lookbook/`: `data.ts` pure, `useLookbookMedia.ts` plan crops via `renderLevelImage({ focus, furniture, clean })` and three stills per room through `Offscreen3D` with the new `camera` option and `roomStills`, print styles reused). Tests: `starters.test.ts`, `steps.test.ts`, `lookbook/data.test.ts`, `e2e/onboarding.spec.ts`; pictures `docs/v2/D-*.png`. See DECISIONS.
- 2026-11-30 · v2-C AI magic · `src/ai/*`. **Furnish this room** (room panel in Furnish & finish, or Ask bar "Furnish this room…"): a sentence plus a compact JSON of the room (`roomContext.ts`) goes to Claude, which returns 2 or 3 layouts; each is checked by `furnishModel.checkLayout` through `space.ts` (inside the room, clear of walls, pieces, door swings and 600 mm doorways; nudged up to 600 mm or dropped) and shown as a ghost (`AiGhosts.tsx`) with `FurnishBar` (Keep all / Try another / Cancel; keeping re-checks and is one undo step). **Colours from a photo** (`MoodDialog`, drop or paste a photo in Furnish & finish, or Ask bar): palette, wall, ceiling, woodwork, floor finish and pattern, fabric colours (`moodModel.ts`, `moodRequest.ts`); applied as one real undo step so Before/After is undo/redo (`MoodBar`, plan tint `MoodTint`), plus a saved colour scheme and a small thumbnail in `Project.moodboards`. **Ask bar commands** (`register.ts` through `ui/askBar.ts`): Claude can only answer with nine fixed actions (`commandModel.ts`); `commandApply.planActions` is pure and validates each, `commandRun.ts` commits them as one step with an Undo toast. Without a key the entries read "Connect Claude to use this" and open Settings. New fields `PlacedItem.tint` (read in `view3d/sceneBuild.ts`, one line) and `Project.moodboards`. Floor tabs: the ones that fit show, the rest are under "More floors" (`topbar/FloorTabs.tsx`, `floorTabFit.ts`). Claude is reached only through `ai/claudeClient.ts`, which uses `advice/claudeStatus.claudeClient()`; `ai/connect.ts` reads the saved-key flag. Tests: `src/ai/*.test.ts`, `e2e/ai.spec.ts` (API mocked); pictures `docs/v2/C-*.png`. See DECISIONS.
- 2026-11-30 · v2-A shell · Slim top bar (`ui/TopBar.tsx` + `ui/topbar/*`: name, floors, Ask bar, Undo/Redo, Share, Menu), three modes (`Mode = 'plan' | 'furnish' | '3d'`; Plan merges Trace and Openings via `editor2d/tools/planSelectTool.ts`), Checks as a floating panel with a badge (`ui/checks/*`, `checksUi.ts`), Budget as an overlay, Design/Survey switch (`ui/viewMode.ts`, localStorage `flatplan.viewmode`), room finishes in the room details in Furnish & finish (reuses `view3d/FinishPanel`; tapping bare floor in Furnish selects the room), item details with Buying folded (`itempanel/BuyingSection.tsx`), Start again in Settings > Advanced, the Claude-key note replaced by a *Describe with Claude…* button, Ask bar extension point (`ui/askBar.ts`), design tokens (`tokens.css`, `controls.css`, `shell.css`), calmer plan colours (`editor2d/theme.ts`). Owner decision applied: **no built-in prices** (`model/costs.ts`): totals add only prices she typed; Budget split into *Your spend* and *What to order*; headline "£X from N priced items · M items without a price"; old saved prices equal to the old defaults count as unset. Tests: `e2e/v2-shell.spec.ts`, `askBar.test.ts`, `costs.test.ts`; pictures in `docs/v2/A-*.png`. See DECISIONS.
- 2026-11-30 · v2 wave B (3D delight). Walk starts in the chosen (else biggest)
  room at the door, facing the longest view or a window (`cameraViews.ts`), with
  a mini-plan to jump rooms. "Views": three stills per room (doorway/corner,
  corner, raised magazine view; 65 degree lens) plus "Take photos of this room".
  Furniture gets default real materials (`itemLooks.ts`; a finish or tint still
  wins). Overview is a ~40 degree fitted view (`overviewFit.ts`) with a soft
  contact shadow instead of a ground slab. Quality is automatic (`quality.ts`:
  device check plus FPS sampling; `QualitySetting` / `useQualitySetting()` are for
  Menu > Settings). Daylight is folded. `src/advice/claudeStatus.ts` has
  `useClaude()`. Print pack uses the same lighting and camera fit.

- 2026-11-28 · layouts · Per-floor layouts she can try: pill on the plan (`ui/layouts/LayoutPill.tsx`) with Try an alternative, rename, make main (`model/layouts.ts`), delete, and key L to flip; side-by-side Compare (`CompareView.tsx`). Built on the old options (`schemes.ts`, names now "Layout A"). Tests `layouts.test.ts`, `e2e/layouts.spec.ts`. See DECISIONS.
- 2026-11-28 · floors · Fixed blocky patches on walls in 3D: z-fighting between the seed's chimney walls and the chimney piece (piece materials now use polygon offset), plus shadow bias that follows the texel size (`view3d/shadowBias.ts`). Floor patterns for wood: straight, wide plank, herringbone, chevron, basket weave, with direction (`Room.floorPattern/floorAngle`, `model/floorPatterns.ts`, `view3d/floorTextures.ts`, `FloorPatternPicker.tsx`, Floor tab in Finishes); budget adds extra wood and a laying note. Tests `floorPatterns.test.ts`, `shadowBias.test.ts`, `e2e/floorpattern.spec.ts`; pictures in `docs/render/`.
- 2026-11-27 · refactor · No behaviour change. Split the big files: rules registry into `rules/groups/*`, Inspector into `ui/inspector/*`, ItemPanel into `ui/itempanel/*`, PlanCanvas into hooks and parts in `editor2d/canvas/*`, PrintPack into `print/pages/*` plus `usePackState.ts`, TopBar into `ui/topbar/*`, Budget tabs into `ui/budget/*`, catalogue data into `catalogue/data/*`, persistence into `savedProject`/`autosave`/`projectFile`, versions into `versionImages`/`versionJobs`, seed builders into `seedBuild`. Removed unused functions. Version jobs (`runJob`, `autoSnapshot`...) now import from `model/versionJobs`. Map: `docs/architecture.md`.
- 2026-11-27 · ux-context · Floating toolbar by the selection (`editor2d/SelectionToolbar.tsx`, `selectionAnchor.ts`), "Removed x · Undo" toast for every Remove/Delete step (`store.ts` `deletedWording`, `Toast.action`), mode-aware empty floor with a Draw walls button (`EmptyPlan.tsx`), one-line hint that follows the tool and selection (`toolHint.ts`, `ToolHint.tsx`), two-row top bar up to 1600 px. Findings: `docs/ux-review.md`; tests `selectionAnchor.test.ts`, `toolHint.test.ts`, `e2e/contextual-ui.spec.ts`.
- 2026-11-27 · render · 3D look: environment-map lighting, textured PBR materials, sky haze, Fast/Beautiful quality (`quality.ts`; Beautiful adds GTAO ambient occlusion in `postfx.tsx`, 4096 soft shadows, rounded furniture), *Save a photo* (`Photo.tsx`, `QualityPanel.tsx`). Review and screenshots in `docs/render-review.md`.
- 2026-11-26 · ipad-ux · Details panel on selection under 1000 px, window focus trap and Esc fix, typeable note length and image rotation, two-row top chrome with a More menu at 1100 px and under; `e2e/ipad-ux.spec.ts`.
- 2026-11-26 · loft · Sloped ceilings (`Room.slopes`, `geometry/roof.ts`, `RoofLayer`, room panel *Sloped ceiling*,
  3D ceiling planes and cut walls in `sceneBuild.ts`, walk eye clamp in `walkPhysics.ts`/`WalkRig.tsx`,
  `loft-headroom` reads the real height), seed Loft with walls and estimated slopes, Chimney breast item
  (`measureNote`, `PlacedItem.estimated`) placed on the seed, fire-escape note for a kitchen opening onto the
  stairs (`kitchensOntoRoute`). Tests `roof.test.ts`, `chimney.test.ts`, `escape.test.ts`, `e2e/loft.spec.ts`.

- 2026-11-26 · safety · Copy reminder, single editor tab (BroadcastChannel hand-over, flush before release, reload from
  storage), Recovered backups in Settings, `nodePos` made safe; tests `copyReminder`, `tabOwnership`, `backups`,
  `wallGraph`, `e2e/safety.spec.ts`. See DECISIONS.
- 2026-11-26 · fire-escape · Rule `fire-escape` (room graph through doors, openings and stairs; `escape.ts`, `escape.test.ts`), `Opening.isEntrance` ("Front door of the flat"), `on` switch in Settings; wall-hung items follow wall/node moves, thickness and splits (`model/mounted.ts`, `mounted.test.ts`).
- 2026-11-20 · report · Report a problem by email: `src/report` (address priority, console ring buffer
  installed first in `main.tsx`, details, `buildMailto` capped at 1800 characters), `ReportDialog`,
  Settings → Problem reports go to, `Project.reportTo` from the `REPORT_EMAIL` secret via
  `encrypt-seed.mjs`, version injected by Vite `define`, `report.test.ts`, `noAddress.test.ts`,
  `e2e/report.spec.ts`.
- 2026-11-20 · ux-review · UX pass over every mode and window at 1440, 1024 and
  768 wide: top bar wraps, File menu closes on a tap outside, Esc closes every
  window (`ui/useDialogEsc.ts`), 44 px everywhere, about 80 tooltips, one word
  per thing (item, plan image, colour scheme: see DECISIONS), focus ring,
  `e2e/ux-audit.spec.ts`. Remaining issues in `UX_REVIEW.md`.
- 2026-11-20 · review · Stability and performance review (`CODE_REVIEW.md`): `model/repair.ts`
  repairs damaged plans on load, start-up never replaces a plan it could not read, autosave saves
  after drags and retries, error boundaries (`ui/ErrorBoundary.tsx`), memoised plan layers, lazy
  panels, `.github/workflows/test.yml`, `scripts/perf-browser.mjs` (dev server) and `src/perf.ts`
  render counters.
- 2026-11-11 · pack-2 · Compare with a version in the print view
  (`print/compare.ts`, `compare.test.ts`, `state.ts` remembers the choice),
  removed walls on cover and structural page, ghost walls in `renderLevel.tsx`,
  per-floor and before/after 3D from `view3d/Offscreen3D.tsx` (the old
  `SnapshotRig` is removed), e2e in `printpack.spec.ts`.
- 2026-11-11 · ui-b · Multi-select and groups (`Selection` kind `items`,
  `Level.groups`, `model/groups.ts`, `selectionActions.ts`, `MultiPanel`),
  align and space evenly, Ctrl/⌘ K search (`searchIndex.ts`, `CommandPalette`),
  `groups.test.ts`, `searchIndex.test.ts`, `e2e/groups.spec.ts`.
- 2026-11-11 · ui-a · Collapsible panels, plan context menu (right-click and
  500 ms long press), undo history list, room views (frame, walk in here),
  `e2e/uibatch.spec.ts`; closed a missing `}` in `styles.css`.
- 2026-11-11 · costs · Budget and shopping list: `PlacedItem.price/supplier/link/status`,
  `Project.costSettings`, `CatalogueItem.price`, `src/model/costs.ts` (paint,
  flooring, totals, CSV, text), Budget panel, Cost section in the item panel,
  Budget page in the print pack, `e2e/budget.spec.ts`. Defaults are rough UK
  figures.
- 2026-11-11 · sun · Real sun for N19 (`sun.ts` NOAA maths, London time via
  Intl, `PLAN_UP_BEARING`), Daylight panel with dates, time slider and play,
  dusk and night, shadow camera fitted to the floors in view, sun hours per
  room (`sunHours.ts`, raycasts in time slices) and floor heatmap, `sun.test.ts`,
  `sunHours.test.ts`, `e2e/sun.spec.ts`.
- 2026-11-10 · describe · Add a piece by description or image link
  (structured outputs, `describeModel.ts` pure half, `DescribeItemBox`,
  `tint` and `source` on `CatalogueItem`, "Your items" group, `e2e/describe.spec.ts`
  with the API mocked).
- 2026-11-10 · materials · Palette (`src/model/palette.ts`), `Wall.faces`,
  `Room.ceilingFinish/woodworkColor`, `Project.schemes`, skirting and door
  frames in `sceneBuild.ts`, tabs and schemes in `FinishPanel.tsx`, 2D
  "Paint" in the wall panel, `e2e/materials.spec.ts`. Fixed a missing `}` in
  `styles.css` that left everything after `.check-row input` unstyled.
- 2026-11-10 · versions · Named and automatic versions in IndexedDB (own keys,
  images stored once by hash), Versions panel (clock button, File menu),
  `diffProjects`, restore with a "Before restoring" copy, history in saved
  copies. Side-by-side compare is still parked.
- 2026-11-10 · pack · Notes on the plan (`Level.notes`), print pack
  (`src/print`, `renderLevelImage`, `captureBridge`), structural pin,
  `e2e/printpack.spec.ts`.
- 2026-11-10 · a07d248 · Live at https://david89it.github.io/3dtool/. The repo
  is public (owner's choice). The build job runs in the `github-pages`
  environment; `seed.enc` is encrypted from the `SEED_PASSWORD` repository
  secret.
- 2026-11-10 · hosting · Public build flag `VITE_PUBLIC_BUILD`, empty first run,
  `scripts/encrypt-seed.mjs` (AES-GCM, PBKDF2) + "Open our flat" unlock,
  `.github/workflows/pages.yml`, `e2e/pages.spec.ts`.
- 2026-11-10 · merge `sitemeasure` (0d0a4f5) · Site measure checklist,
  LiDAR guide, USDZ/DXF import.
- 2026-11-10 · aae34b5 · Bookcase surround (parametric builder,
  `params.gapW/gapH`, Fit to opening), `PlacedItem.finish`, `obstacleRects`,
  `bath-japanese`.
- 2026-11-10 · b1e64ac · Opening placement explains full walls and fits
  narrower openings (`placeOnWall`, `OPENING_MIN_WIDTH`).
- 2026-11-09 · c17c73b · Phase 6: tour, shortcuts, options (schemes), touch,
  3D cut-away.
- 2026-11-09 · 3d0ca0e · Phase 5: 3D and walk (merged from a worktree).
- 2026-11-09 · 060227c · Phase 4 UI: Advice mode, settings, Ask Claude.
- 2026-11-09 · 9a6c942 · Phase 3: furniture. The rules engine was merged
  from a worktree.
- To publish the preview: build, copy `dist/assets`, inline the CSS into the
  page (including the View3D CSS), add a `vite:preloadError` guard, and
  escape `\x00-\x1f` and U+FFFD in JS (the pdf worker and the SDK chunk).
- **AI cost split:** Opus 5.5 stays on Furnish this room and floor advice. Sonnet 5.5 now handles photo colours, Ask bar commands and describe/link sizing. Furnish caches its catalogue and rules block. See DECISIONS.md, "Which Claude model does what".
- **Free sizing:** every piece's width, depth and height can be edited from 1 cm to 20 m; the catalogue range only triggers an "unusual size" note (see DECISIONS.md).

- First-floor stair-hall wall: reception door moved to the east end as a hidden flush fire door (`FIRST.hallDoor` in `src/model/variants/first.ts`), with a test and one Japandi picture of the corner. Not modelled: concealed frame and the reeded vision panel (notes only).
- First-floor kitchen kept as today (L-shaped: sink north, hob and fridge-freezer on the east wall x 2810): `kitchenRun`, `FIRST.glassWall.y0` 2550, `FIRST.nook`, tables re-fitted south of the fridge; text, briefs and views updated; test added. See DECISIONS.md, "First floor: the kitchen is kept as today".
- Copy and paste furniture between layouts and floors (`src/model/clipboard.ts`, `copySelected` / `pasteClipboard` in `selectionActions.ts`, `PasteChip`), selection bar "Copy" vs "Duplicate"; layout Rename always shown plus double-click on the pill name. Tests: `clipboard.test.ts`, `e2e/copy-paste.spec.ts`, `e2e/layout-rename.spec.ts`. See DECISIONS.md.
