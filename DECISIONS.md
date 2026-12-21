# Decisions and assumptions

Written as I go. Each entry says what was assumed and why, so it can be
challenged.

## Process

- **Go-ahead for Phase 1.** I proposed the Phase 1 file plan and asked two
  questions. The reply was the floorplan, brochure and photos. I read that
  as approval of the plan and went ahead.
- **Two dev-only libraries beyond §1, pending your OK:** `vitest` for unit
  tests and `@playwright/test` for the smoke tests (§8 requires both).
  Playwright is pinned to 1.63.0 to match the browser already installed.
  Neither ships to the browser. If you'd rather not have them, say so and
  I'll find another way to run the tests.

## Seed project (18B Balmore Street)

- **Scale.** The agent's plan is 12.18 mm per image pixel. Wall positions
  measured off the image at that scale reproduce every printed room size
  to within about 1%, so I used it for anything the plan doesn't label.
- **Plan coordinates.** (0, 0) is the inside corner of the rear wall and the
  left party wall. x runs across the building, y runs from the rear (garden)
  to the front (street). The bathroom outrigger is at negative y.
- **Wall thicknesses.** Brief defaults: front and rear 330 mm (solid brick),
  party walls 230 mm, internal walls 100 mm. Bay walls are 200 mm because
  they are mostly glass. Inside faces are placed from the printed room
  sizes; thickness only moves the outside faces. All are marked estimated.
- **Room sizes used.** Kitchen 2.81 m wide × 3.32 m deep, reception 4.52 m ×
  3.48 m plus a 0.51 m bay (3.99 m total, as printed), bathroom 2.25 × 2.18 m,
  bedroom 2 2.81 × 3.35 m, bedroom 1 4.52 × 3.45 m (printed 3.42 m). The two
  floors' partitions are 30 mm apart (3.37 m and 3.40 m from the rear wall)
  so that both printed sizes hold. Correct this on site.
- **The wall to open.** The kitchen/reception partition is `loadBearing`
  (provisional, per the brief). The image shows it lines up with the
  bedrooms' partition above. Everything else is `unknown`, including the
  bedrooms' partition.
- **Chimney breasts** are 320 mm deep (measured off the plan). Each is drawn as
  three thin walls against the party wall. Any closed loop smaller than
  0.4 m² is drawn as solid masonry, not as a room, so breasts come out solid
  and their depth stays editable.
- **First-floor hall.** The rear of the stair/hall strip is open, because the
  stair rises to the half-landing there, so the hall is not a closed room.
  The kitchen's rear wall is one 330 mm wall up to the kitchen's side wall.
  The plan shows it thinning at the stair; that detail is left out.
- **Ground floor.** The flat's ground floor is the narrow entrance hall and
  stair off the communal hallway. It is placed under the right-hand side of
  the building, in line with the stair strip above.
- **Half-landing** (its own level, per the brief): bathroom, cupboard and the
  door to the garden stairs (from the brochure: "a door to stairs down to a
  shared rear garden").
- **Second floor.** The cupboard opening into bedroom 1 sits under the loft
  stair. The landing closes off as a room ("Landing").
- **Heights (all estimated).** Floor levels above the front door: ground 0,
  first 2.95 m, half-landing 4.43 m, second 5.90 m, loft 8.80 m. Ceilings:
  2.70 m (ground and first, per brief), 2.40 m (half-landing), 2.60 m
  (second, per brief), 2.20 m (loft).
- **Windows and doors.** Positions are measured off the plan. Sills (0.7 to
  1.1 m) and heights are guesses. All are marked estimated.
- **"Measure me" pins.** One per chimney breast. Radiators where the photos
  show them (reception party wall by the door, kitchen by the table, under
  bedroom 2's window). Also the bay and windows, and the front door. The
  loft gets "Dimensions unknown, measure on site".
- **Stairs** are drawn for orientation only, between the levels the plan
  implies. Positions are rough.
- **Lease covenant (brochure).** Floors must be carpeted except kitchen and
  bathroom, where cork or rubber is allowed. Not used yet; it should feed the
  floor-finish palette (Phase 5) and an advice tip (Phase 4).
- **Underlays.** Each level's underlay is a crop of the plan for that floor,
  stored as a PNG data URL (about 0.1–0.3 MB each), locked, 45% opacity.

## Data model extensions (each also commented in `src/model/types.ts`)

- `Level.markers` holds the "measure me" pins. `Level.estimated` marks seed
  heights.
- `Wall.estimated` and `Opening.estimated`: values copied from the agent's
  plan. They show as "≈" until she edits the value or presses "I've
  measured this wall".
- `Stair` convention: `pos` is the centre. `length` runs along local x. The
  arrow points to local +x before `rotationDeg`, which is clockwise on
  screen.

## Geometry

- **Walls are centrelines.** Joints are mitred by intersecting neighbouring
  faces in angle order at each corner. Junctions of 3+ walls get a filler
  polygon so there are no gaps.
- **Rooms** are traced as faces of the wall graph. Free-ended walls are
  ignored. Area is measured on inside faces. Room names follow the loop
  that shares most of their corners, so moving or splitting walls keeps
  "Kitchen" called Kitchen. Removing a wall between two rooms keeps one
  of the two names.
- **Dimension labels** show the length of the face that bounds a room, the
  shorter face if both sides do. Walls hidden behind a chimney breast get
  no label. Typing a length moves the wall's free end, or end b. Walls at
  that end that are square to it move too, so rectangles stay rectangles.
- **Drawing over walls.** A new wall that crosses or touches existing walls
  splits them, so the graph stays planar and rooms are found. A drawing
  chain ends by itself when it reaches an existing corner or wall.
- **Splitting** never cuts through a door or window. The split point moves
  to the opening's nearer edge.

## Interaction

- **Wheel** works like Figma: two-finger scroll pans; pinch or Ctrl/⌘ +
  scroll zooms. A notched mouse wheel zooms.
- **Dragging a wall** slides it square to itself, in 10 mm steps. Alt frees
  it. Dragging a corner snaps to other corners, midpoints and walls, and
  lines up with neighbouring corners. Dropping it on a corner or wall
  joins them.
- **Undo** keeps 200 steps. A whole drag is one step. While drawing, each
  wall segment is its own step.
- **Typed lengths.** A bare number is read in the unit shown. Implausible
  values fall back sensibly: "332" on a metre field means 332 cm, "3320"
  means mm. Thickness fields read bare numbers under 100 as cm.
- The **mode bar** shows all five modes. The ones not built yet are greyed
  out with "Coming in a later phase".
- The **amber structural badge** (Phase 2) shows in Phase 1 only in the wall
  panel, for cased openings. Phase 2 implements it properly.

## Phase 2: openings

- **Which openings get the structural badge.** Every door and window in the
  seed is marked `existing`. The badge appears on a wall that is
  load-bearing or "Don't know" once it has a new opening. Moving an
  existing opening, making it wider or taller, or moving it to another
  wall turns it into a new one. Changing a sill or flipping a door swing
  does not. Outside and party walls count too: they are structural unless
  she marks them "Not load-bearing".
- **Ends and piers.** An opening is measured between the inside faces of the
  walls at each end of its wall, using the mitred outlines. The 100 mm pier
  applies at both wall ends and between neighbouring openings, in any wall
  not confirmed non-load-bearing. "Allow less than 10 cm" is per opening
  (`nibOverride`). The opening then shows a "Narrow pier" warning while a
  pier is under 100 mm.
- **Dragging and drop targets.** Openings snap to 10 mm along the wall (Alt:
  free). A dragged opening moves to another wall only when the pointer is
  right on that wall. Otherwise it stays on its own wall. If the drop
  point has no room, it goes to the nearest free spot on that wall. If
  there is no room anywhere on the wall, it is refused with "No room on
  this wall".
- **Palette uses pointer events, not HTML drag and drop**, so it works with a
  finger or an Apple Pencil. Clicking an item (without dragging) arms it;
  the next click on a wall places it.
- **"Open up this wall"** adds the widest cased opening the wall allows,
  2.10 m high, keeping piers. On the seed, the kitchen/reception wall gives
  2.61 m. The kitchen and reception stay two named rooms either side of
  the opening: rooms come from walls, and an opening doesn't remove the
  wall.
- **Default sizes:** door 80 cm × 2.00 m, window 1.00 × 1.20 m on a 90 cm sill,
  opening 1.20 × 2.10 m, bay window face 1.00 × 1.60 m on a 70 cm sill.
- **Deleting a wall that may be structural** shows a warning toast. The
  delete still happens: undo is always there, and the brief asks for
  warnings, not blocks.
- **Measurements of the selected opening** (width, and the wall left at each
  side) are drawn on the plan and can be clicked to type. While one is
  selected, the other wall labels are hidden to keep it readable.

## Phase 3: furniture

- **Catalogue:** 82 items with typical UK sizes, built only from boxes and
  cylinders. A TV is part of "TV unit with TV". The sofa-to-TV distance is
  a rule (Phase 4), not a clearance strip, because a 2.5 m strip
  swamped the plan.
- **Item frame and states:** `PlacedItem.pos` is the centre of the item in
  its default state, and `dims` is her size in that state. Other states
  scale their catalogue size by the same ratios and keep the back edge
  fixed. All of this lives in `src/catalogue/catalogue.ts`, shared by the
  plan, 3D and rules.
- **Placing:** a new item backs onto the nearest wall face within 60 cm
  (more when zoomed out), turning to face away from it. Things meant to
  stand free (anything with an "all round" clearance: tables, island) are
  not pulled to walls. Wall items (shelves, radiator, towel rail, wall
  cupboards, mirror cabinet) must go on a wall and record `mountedTo`.
  Items don't yet follow a wall when the wall is moved.
- **Moving** keeps an item's turn. If its back is parallel to a wall within
  15 cm (or 20 px) it slides flush along the wall. Alt turns all snapping
  off. Positions round to 10 mm.
- **Resizing:** edge dots appear only for dimensions the catalogue allows,
  within its range. The opposite edge stays put, including when the item
  is folded down. In the panel, width grows from the centre and depth
  grows from the back. Fixed-size items show their sizes as plain text.
- **Turning:** the handle snaps to 90° (Alt: 1°). R turns 90° clockwise,
  Shift+R anticlockwise. Items turn about their centre.
- **Lock:** a locked item can't be dragged, resized or turned. A drag on it
  shows a short note. It can still be selected, duplicated and removed.
- **Clearance colours:** orange strips (darker = minimum, lighter = ideal),
  blue dashed arcs for hinged doors, purple dashed outlines for drawers and
  for folding down or extending. They show for the selected item, or for
  everything when the toggle is on. The toggle is saved with her settings.
- **Custom items:** a single box (wall items sit high on the wall), resizable
  from half to double the given size. Front and side clearances share one
  reason. Removing a custom item from the list also removes it from the
  plan; undo brings both back.
- **Typing sizes:** in size fields, a decimal under 10 means metres ("2.4"),
  a whole number under 100 means centimetres ("45"), anything larger means
  millimetres.
- **Tests on another port:** `PW_PORT=5174 npm run e2e` runs the Playwright
  tests against a dev server on another port, so two checkouts can test
  side by side.

## Phase 4: layout advice

- **Where it shows.** Advice mode lists every problem on the current floor,
  grouped by room, with the worst rooms first. The Advice button shows a
  count coloured by the worst severity. A selected item lists its own
  problems in Furnish mode. Rules re-run on every change, memoised per
  level object, with stable formatter and settings objects.
- **Highlight.** Clicking a problem stores `highlight` (item and wall ids) in
  the store, outlines those in red on the plan in every mode, and zooms to
  them with 1.2 m of context. Changing mode or floor clears it.
- **Fix** runs `fixIssue` (nearest valid position or quarter turn for the
  named items only, never locked ones). It applies the result as one undo
  step. When there is no mechanical fix, a toast says "No simple fix: move
  things by hand".
- **Rule settings** are stored per project in `Project.ruleOverrides`
  (EXTENSION, commented in types.ts), so they travel with saved files and
  are undoable. Lengths are edited like every other length. The two TV
  factors are plain numbers (× screen size).
- **Claude advice** is optional and off by default. The switch and the key
  live in this browser's IndexedDB only (`src/advice/keyStore.ts`); the key
  is never put in the store, the project or any file. The Anthropic SDK
  (`@anthropic-ai/sdk`, the official client; added beyond §1, flagged to
  you) is loaded only when she presses *Ask for advice*. Requests use
  `claude-opus-5-5` with the server-side refusal fallback (`fallbacks:
  "default"`) and medium effort. The answer is rendered from a tiny,
  HTML-escaped Markdown subset (headings, lists, bold, italics); nothing in
  it can inject markup.
- **Engine simplifications** (rules engine, built alongside):
  - Clearance rays stop at windows; only doors and cased openings let them
    through. Otherwise a desk facing a window wall would measure metres of
    clear floor.
  - `loft-headroom` warns when an item's top is within 50 mm of the
    ceiling, because there is no roof-slope model yet.
  - `walkway` checks pairs where one item has the walkway rule, with gaps
    from 300 mm up to the comfortable width. Items under 500 mm tall
    (coffee tables, footstools) are ignored.
  - `bed-side-access` applies to beds at least 1.3 m wide. A side with
    under 150 mm counts as against the wall.
  - `dining-chair-pullback` ignores chairs and stools, skips wall-side
    edges, and reports the tightest side.
  - `sofa-tv-distance` measures centre to centre, for a sofa and a TV
    facing each other. Screen diagonal = screen width ÷ 0.87.
  - Kitchen runs are worktop-height units in line, with gaps of 20 mm or
    less.
  - There is no mechanical fix for `structural-opening`, `loft-headroom`,
    or the kitchen worktop, sink-hob and triangle rules: those need units
    added or reordered, not a nudge.

## Phase 5: 3D and walkthrough

- **Axes.** Plan millimetres become metres. Plan (x, y) maps to world
  (x, z), and up is world y, so a top-down 3D view reads like the plan.
  All floors share the plan's coordinates and sit at their `elevation`.
- **Which floors show.** The overview shows the floor selected in the tabs
  and everything below it; floors above are hidden so she can see in. Walk
  shows every floor.
- **Walls** are side profiles with rectangular holes, extruded (no CSG).
  Each wall is two half-thickness slabs, so each face wears the finish of
  the room on that side. Ends are extended by half the thickest wall
  meeting at an angle, so corners close. Walls running straight through a
  T-junction are not extended. A hole always keeps 20 mm of wall at the
  ends and top (a hole may not touch the outline). Doors and openings keep
  1 mm below them, hidden under the floor.
- **Chimney breast voids** (closed loops under 0.4 m²) are solid masonry to
  ceiling height.
- **Windows** get a glass pane, a frame and a meeting rail. **Doors** get a
  leaf at the same hinge, side and angle as the 2D swing arc. Cased
  openings get nothing.
- **Ceilings** face down, so they are invisible from above (overview) and
  visible from inside (walk).
- **Stairs** are drawn as steps along their footprint, rising linearly from
  their level's floor to the target level's floor. The seed's stairs are
  rough, so some flights overlap where the agent's plan is vague.
- **Merging.** Each floor's geometry is merged into one mesh per material: a
  whole floor is a few dozen draw calls. Materials are shared and created
  once. A floor rebuilds only when that level, the custom catalogue or a
  floor height changes. three.js loads only when she first opens 3D, so
  the plan editor starts fast.
- **Lighting.**
  - One sun with a shadow map (2048², PCF), plus soft sky light. The sky
    light's ground colour is a pale floor tone, not brown, so ceilings stay
    white.
  - Neutral tone mapping keeps the swatch colours true.
  - Ceiling lights: one warm point light per room, at its label point,
    30 cm below the ceiling. Off by default.
- **Sun direction.** Plan "up" (towards the garden) is taken as bearing 330°
  (NNW), from the agent's north arrow. The bay then faces 150° (SSE), as
  the brief says. The sun slider is a compass bearing, defaulting to 200°
  at 35° high.
- **Finishes.**
  - `Room.floorFinish` holds a swatch id. `Room.wallFinish` is a new
    extension.
  - Defaults match the listing photos: pale oak floors, a grey tile
    bathroom floor, white walls, white tile in the bathroom.
  - Swatches are drawn procedurally on canvas, so no image files ship.
  - The lease hint appears when a hard floor is chosen outside the
    kitchen and bathroom, or anything but carpet or cork in them. It is a
    hint, never a block.
  - Rubber isn't in the palette yet.
- **Walk.**
  - Eye height 1.6 m, speed 1.4 m/s, player radius 250 mm. Collisions
    are worked out in 2D on the plan.
  - Doors and cased openings at least 1.8 m tall with no sill let you
    through. Windows don't.
  - Furniture blocks you if it is a floor obstacle (rugs, ceiling lights
    and wall cupboards don't).
  - On a stair footprint you follow its ramp when it is within reach of
    your feet. Otherwise you stand on the highest floor at or below your
    feet + 400 mm. The floor tabs follow you.
- **Controls.**
  - Desktop: click the view to look with the mouse (pointer lock); Esc
    frees it; W A S D or arrow keys walk.
  - Touch (coarse pointer): left thumb joystick, drag on the right to look.
  - Tab toggles plan and 3D. It returns to the 2D mode she came from.
  - All 2D shortcuts are off in 3D, so W walks instead of drawing.
- **Frame rate.** Headless Chromium uses software rendering (SwiftShader).
  It measured about 7–11 fps in the overview there, which says nothing
  about a real laptop GPU. The 60 fps target on a 2022 MacBook Air has not
  been measured yet.

## Phase 6: polish

- **Tour.** It has five cards, each pointing at the real control and switching
  to that mode. It shows on the first visit and is remembered in this
  browser's settings (`tourSeen`). Skip, Esc or finishing all count as seen.
  The last step opens 3D, and "Start planning" returns to Trace. The tour
  never blocks the plan: only the card takes clicks. `?notour` in the
  address skips it, and every browser test uses it.
- **Shortcuts overlay** (`?` key or the top-bar button) lists the keys that
  exist in the code: global, plan, Trace, Furnish and 3D walk.
- **Compare options.** These extensions are commented in `types.ts`:
  `Level.scheme = { group, name }`, where group is the original floor's
  id, and `Project.activeSchemes[group]`. Duplicating deep-copies the floor
  with fresh ids everywhere: nodes, walls, openings, rooms (boundaries
  remapped, so names survive), items (`mountedTo` remapped), stairs and
  pins. The original becomes "Option A".
  - Only the active option of each floor appears in the tabs and in 3D.
    Stairs whose destination is a floor with options lead to the option
    that is on (`activeLevelsResolved`).
  - Choosing an option isn't an undo step. Undoing an edit made on Option
    B switches back to Option B, so you always see what changed.
  - Deleting down to one option makes it a plain floor again.
  - Rules, advice and the Ask Claude call work on the option you are
    looking at.
- **Touch.** In the click-to-place tools (draw walls, set scale, place
  opening, place furniture), a finger tap places and a finger drag pans.
  In the select tools, dragging empty floor already pans. After a pinch,
  the finger left on the screen is ignored, so lifting it doesn't place
  anything. The plan and panels turn off text selection and the iOS
  long-press callout; inputs keep text selection. A pen (Apple Pencil)
  goes through the mouse path, so it is precise and needs no hover.
- **3D overview camera** looks down at about 58° from the street side,
  framing the floor. **Cut-away walls** are on by default in the overview
  and cut at 1.2 m:
  - an opening that reaches the cut splits the wall, so there is no thin
    strip above it, and windows keep the wall below the sill;
  - glass shows below the cut; door leaves, frames and ceilings are hidden;
  - furniture is shown full height.
  Walk always builds full-height walls.
- **Advice highlight** clears when you click empty canvas (deselect) or
  press Esc.

## Bookcase surround, finishes and the Japanese bath

- **Parametric items.** `CatalogueItem.builder` names a shape builder in
  `src/catalogue/builders.ts`. `itemParts()` calls it instead of stretching
  the parts, and `PlacedItem.params` holds its numbers. The bookcase
  surround keeps its gap the size of the opening (`gapW`, `gapH`); its
  towers take the remaining width, and the bridge fills from the head of
  the opening to the top. Widening it with the edge handles widens the
  towers, not the gap.
- **Fitting to an opening.** Placed or dragged near a door, window or
  opening, the surround centres on it on the side the pointer is on, backs
  onto the wall face, takes the opening's width and height, and runs up to
  50 mm below the room's ceiling (the floor's, if the room has no override).
  After an opening is resized, it re-fits only when she presses *Fit to
  opening*, so manual changes aren't overwritten.
- **Hollow footprints.** `obstacleRects()` gives the plan rectangles of
  parts whose underside is below 0.9 m. The rules engine (ray casts,
  overlaps, door swings, walkways, windows, fixer checks), walk collision
  in 3D and clicking on the plan use these instead of the whole outline. So
  the opening in a surround stays passable, and an L-shaped corner sofa no
  longer blocks the empty corner. Clicking the plan uses them only for
  parametric pieces, so clicking a sofa's seat still selects it.
- **Finish colour.** `PlacedItem.finish` (hex) repaints the parts using the
  joinery, cabinet, wood and white tokens, in 2D and 3D. Glass, metal,
  fabric and so on keep their own colour. Swatches are classic joinery
  colours, plus a free colour picker.
- **Japanese soaking bath (ofuro).** A 1.1 m square, 650 mm deep hinoki tub
  with water 100 mm below the rim. The stool and slatted duckboard sit just
  in front of its footprint, inside the 700/900 mm space it needs in front,
  so its outline stays the tub itself.

## Site measure and scan import

- **Checklist.** Built from every active option of every floor: level heights
  (while `Level.estimated`), each estimated wall's inside length (walls hidden
  behind a chimney breast have no face, so only their thickness is asked),
  each estimated opening's width, height and (windows) sill, and every pin.
  Step ids are `levelId|kind|targetId`, so her place survives reloads. The
  list is fixed when she starts; anything newly estimated is added at the
  end next time. Progress and position are kept in this browser only
  (`flatplan:sitemeasure:v1`), not in the project file.
- **A measurement is not a design change.** Measured opening sizes are written
  as given: no pier check, no overlap check, and `existing` is kept, so
  measuring a seed window never raises the structural badge. Wall lengths go
  through `setInternalLength` (the same as typing a length on the plan).
- **RoomPlan USDZ.** Parsed with three's `USDLoader` (USDA and binary USDC,
  zipped or not), so there is no new dependency. Surfaces are found by prim
  name (`Wall0`, `Door0`, `Window0`, `Opening0`, case-insensitive). Each
  prim's box is measured in its own frame; the longer horizontal axis is the
  surface's length. Flat RoomPlan surfaces have no thickness, so walls under
  30 mm thick become 100 mm.
- **Axes.** World metres, Y up, become plan mm with plan (x, y) = world
  (x, z) × 1000: the same mapping the 3D view uses, so a scan isn't mirrored.
  The scan is then turned so its walls run square to the page (a 4-fold
  average of wall directions; RoomPlan's axes are wherever the phone
  started) and moved so its top-left corner sits on the existing plan's
  top-left corner (or the origin on an empty floor). Exact alignment with
  the agent's plan is left to her.
- **Joining.** Wall ends within 150 mm become one corner; an end within 150
  mm of another wall joins it. Doors, windows and openings go on the nearest
  parallel wall within 400 mm; any that match no wall are counted as left
  out. The median wall height becomes the floor's ceiling height. Everything
  from a scan is measured (`estimated` unset) and its openings are
  `existing`. Rooms are named "Scanned room N".
- **Replace or add.** "Replace this floor's walls" swaps the walls on the
  current option (furniture, pins, stairs and the plan picture stay). "Add as
  a new option" duplicates the floor as a new option first and puts the scan
  there, so the original stays as Option A. This was simpler and safer than
  merging a scan into an existing wall graph.
- **DXF.** LINE, LWPOLYLINE and POLYLINE/VERTEX only, in the units of
  `$INSUNITS` (millimetres when unset); y is flipped (DXF is y-up). Stored as
  `Level.vectorUnderlay` (an extension), drawn faintly under the walls, with
  its line ends as snap points for drawing walls. Walls are not built from
  DXF lines automatically.
- **App guide wording.** The LiDAR guide names Polycam (Room mode), 3D
  Scanner App (Room scan) and Canvas as examples, and tells her to check
  each app's export options; it doesn't promise prices or formats.

## Public site on GitHub Pages

- **Public build, private flat.** `VITE_PUBLIC_BUILD=1` makes the first run
  an empty project ("My flat", one empty "Ground floor") and removes the seed
  from the bundle: `firstRun.ts` imports the seed dynamically behind that
  flag, so the bundler drops it, with the address, the notes and the
  floorplan PNG. Checked by grepping `dist/` for "Balmore", "N19" and
  "floorplan-bleuplan" (and the e2e checks the page text). Normal `dev` and
  `build` still open on the seed.
- **Encrypted seed, no new dependencies, no browser.**
  `scripts/encrypt-seed.mjs` loads the app's own `buildSeedProject()` and
  `applySeedUnderlays()` through Vite's `ssrLoadModule`, cuts the floorplan
  crops in Node (`node:zlib` PNG read and write, composited on white like
  the canvas version), and encrypts with AES-256-GCM, key from
  PBKDF2-SHA256 (600,000 iterations, random 16-byte salt and 12-byte IV).
  This avoids installing Chromium on the CI runner. `seed.enc` is never
  committed (git-ignored) and the password is read only from `SEED_PASSWORD`;
  without it the script warns and exits 0.
- **Unlock.** `seedCrypto.ts` fetches `./seed.enc` (relative, so it works
  under `/3dtool/`) with revalidation, decrypts with WebCrypto, then
  `validateProject` and `loadProject`, then saves. The password is only kept
  in the open dialog. The option is hidden unless the file exists and parses
  (a dev server answers any path with the app's page, so a 200 alone is not
  enough). A wrong password and a damaged file both fail the GCM check and
  give "That password didn't work."
- **Honest limit.** The file is public, so its strength is the password's:
  guesses can be tried offline, only slowed by the 600,000 iterations. The
  README says to use a long passphrase.
- **Public wording.** "Start again from the agent's plan" becomes "Start a
  new empty plan", and tour step 1 no longer says a floorplan is already
  underneath.


## Versions

- **Own keys, not in the project.** Versions live in IndexedDB beside the
  autosave (`flatplan:version:<id>`, an index under `flatplan:versions:index`
  and `flatplan:image:<hash>`), so the autosave of the plan stays small and
  `Project` is unchanged. Code: `src/model/versions.ts`. The core functions
  take a tiny key-value interface so unit tests use a `Map`
  (`fake-indexeddb` is not installed and was not added).
- **Images stored once.** Each underlay image is hashed (SHA-256 of the data
  URL; a plain fallback hash on pages without WebCrypto) and the stored copy
  holds `img:<hash>`. Restore swaps them back exactly. An image that has
  gone missing drops that floor's picture with a warning. Images no version
  uses any more are deleted with the last version that used them.
- **Retention.** Named versions are never pruned. Automatic ones: the newest
  30, plus the newest of each calendar day (local time) for 14 days.
- **When snapshots happen.** `store.snapshotBefore(reason)` is called before
  deleting a wall (button and key), "Open up this wall", adding an opening to
  a wall that is not marked non-load-bearing, importing a plan picture, DXF
  or scan, opening a saved plan or the owners' flat, and "Start again". The
  first change of each day also snapshots the plan as it was (`commit` and
  `endGesture` call `noteChange`). Snapshots capture the immutable project
  synchronously and save in the background, one job at a time; asking again
  for the same unchanged project does nothing. A failing automatic save shows
  one warning per session, never blocks the edit.
- **Restore.** Saves the current plan as "Before restoring <name>" first (and
  stops if that fails), then `loadProject(project, { keepLevel: true })`.
  Undo history is cleared by `loadProject`, as for opening a file; the
  safety version is the way back.
- **Change summary.** `diffProjects` (`src/model/diffProjects.ts`) matches
  floors, walls, openings, items and rooms by id and writes plain sentences;
  walls are named by the rooms they bound ("Kitchen wall", "wall between
  Kitchen and Reception"). Items are counted, not named, to keep the catalogue
  out of the model code. A row shows up to 3 lines, Compare up to 12, the
  default cap is 8 plus "and N more changes".
- **File format.** Saving a copy with versions adds a `versionHistory` key
  (`{ format: 1, versions, images }`) beside the plan's own fields, so older
  copies of the app still open the file and `validateProject` is unchanged.
  Opening such a file offers to add the versions; ones with an id already
  here are skipped.
## Engineer and landlord pack, notes, smaller structural pin

- **The structural badge is a pin, not a text box.** On the plan it is now a
  28 px amber ⚠ circle (44 px target) beside the first new opening, on the
  side away from the measurements. It is still drawn for every wall where
  `needsStructuralBadge()` is true and cannot be switched off. Hover shows the
  full `STRUCTURAL_BADGE_TEXT` in a tooltip; a tap selects the wall, whose
  panel already shows the text. The pin is hit-tested in the select tools
  (Trace and Openings), before anything under it. In Furnish mode it is drawn
  but not tappable.
- **Notes are `Level.notes` (EXTENSION), not markers.** Markers are the
  agent's "measure me" pins (one point, text, hideable). Notes are the
  owners' own annotations with three kinds (`note`, `measure`, `arrow`),
  colour, and they always show. A measure's length is computed from its two
  points, never stored, so it stays right when a point is dragged. Added to
  `levelBounds` so Fit and the print include them.
- **Placement tools are real tools** (`placeNote`, `placeMeasure`,
  `placeArrow`), each placing on the second click (or first for a note), then
  going back to Select with the new note selected. Notes are hit in the
  Trace select tool only (not Openings or Furnish) and before walls and
  markers. Drag uses a gesture, measured from where the drag started, so it
  is one undo step. Text edits save when the box loses focus or the panel
  closes (one undo step each), so typing never makes dozens of steps.
- **Print pack is a portal over the app**, not a route: it reads the project
  once when opened, so it cannot change under the reader. Print CSS hides
  `#root` and prints the pack (`@page` A4 landscape, 10 mm margins, a page
  break after each section; floor pages are fixed to one page).
- **Plan pictures reuse the Konva layers.** `canvasApi.renderLevelImage`
  mounts the same Room, Wall, Stair and Overlay layers in a detached React
  root with a fresh Stage, fitted to the page, with no selection or hover
  and no photo underlay, furniture or "measure me" pins. This works in any
  mode, including 3D, where the editor canvas is not mounted. Text is drawn at
  its screen size on a 1040 x 560 stage at pixel ratio 2.5 (about 2600 px),
  so it prints crisp at 9-10 pt. The scale bar is drawn into the picture so it
  stays true however the page is scaled. North is not modelled and is left out.
- **Structural table rows are per new opening.** A wall with two new
  openings has two rows. Piers are measured from the inside face at each end
  of the wall (`usableRange`, `endDistances`), or to the next opening when one
  is beside it. Sides are named as the plan shows them (left and right, or
  top and bottom). Wall location is in words from the rooms on each side
  ("Wall between Kitchen and Reception").
- **Walls removed.** The model has no "before" state, so a deleted wall
  cannot be detected. The cover lists new openings and says when one runs
  along almost all of its wall (90% or more of the usable length). Versions
  (planned) would let the pack compare.
- **3D picture without three.js.** `view3d/captureBridge.ts` holds the last
  overview picture (JPEG from the live canvas, refreshed every 5 s while the
  overview shows). The pack imports only the bridge, so printing never loads
  three.js; it just has no 3D section until 3D was opened. Walk view does not
  update it.

## Add a piece by description or image link

- **Sizes are estimates.** Claude gives the size it was told, a typical UK
  retail size, or a guess, and says which (`sizeConfidence`: stated, typical,
  guess). A guess gets a "?" badge in the list and a note in the item panel.
  She can edit every size in the preview before adding. A size she stated
  ("2.4 m") is kept up to 4 m even if it is wider than the base shape's
  usual range; estimated sizes are clamped to the base shape's range (100 to
  4000 mm if the shape is unknown).
- **The image is fetched by Anthropic's API, not by the browser.** The image
  goes in as a URL source block, so there is no CORS problem and no copy is
  kept. It does mean the link is sent to Anthropic and must be a public,
  direct image address (a Pinterest pin page is not an image; the image
  address on i.pinimg.com is). Only http(s) links are accepted. Only the text and the
  link are sent, never the plan.
- **Same client as advice.** Same key (IndexedDB), model, beta fallback
  and error messages as `claudeAdvice.ts`; shown only when Ask Claude is
  turned on and a key is saved. Replies use structured outputs
  (`output_config.format` as a JSON schema, with the base shape restricted to
  the catalogue's ids) and are validated again locally: unknown shape falls
  back to a plain box, bad colours are dropped, sizes clamped.
- **Shape and clearances come from a real catalogue item** (the closest
  one, chosen by Claude), scaled to the sizes. If the mounting differs from
  that item's (a floor item wanted on the wall), a plain box is used.
- **Colour is a `tint` on the catalogue item** that repaints the body
  materials (fabric, wood, joinery, cabinet, rug, custom, hinoki) in plan and
  3D. A piece's own finish still wins. Glass, metal and screens keep their
  look. A single hex per item, so a two-tone piece is approximate.
- **Items are stored in `project.catalogueOverrides`** with ids `ai-…`, plus
  `source` (kind, text, link, size confidence). Adding goes through `commit()`
  so it can be undone, and the item travels with saved copies and versions.
## Materials and paint

- **One value, three kinds.** A finish stored in the project (`Wall.faces`,
  `Room.wallFinish`, `ceilingFinish`, `woodworkColor`) is a finish id
  (`wall-tile-white`, `floor-oak`), a paint id (`paint-sage`) or a hex
  colour. `findSurface()` in `src/view3d/finishes.ts` resolves all three, so
  projects saved before the palette still open. Old wall ids such as
  `wall-sage` map to the palette entry with the same colour.
- **Palette.** 32 paints in six groups (`src/model/palette.ts`) with plain
  descriptive names; no paint-brand names or brand colour names. Colours are
  chosen by eye, not matched to any maker's chart.
- **Face sides.** `Wall.faces.L / R` are the left and right of the wall drawn
  from node a to node b, the same sides the 3D build already used for each
  room's finish. `wallSideRooms()` (`src/model/faces.ts`) says which room is on
  each side; the 2D panel words it "Side facing Reception". A side with no
  room (outside the flat) cannot be painted. Splitting a wall copies its face
  paint to both halves.
- **Resolution order:** face override, then the room's wall finish, then the
  default (white, tile in a bathroom).
- **Woodwork.** One colour per room covers skirting, door leaves and
  frames, and window frames. A door or window sits between two rooms, so it
  takes the woodwork colour of the room on the wall's left side, else the
  right. Skirting takes the colour of the room it faces. Doors gain a simple
  50 mm architrave on both faces. Skirting (120 x 18 mm) is merged geometry
  with one mesh per colour, skips openings that reach the floor, and is also
  drawn in the cut-away view. Ceilings: white unless `ceilingFinish` is set.
- **Schemes** (`Project.schemes`, `src/model/finishSchemes.ts`) are saved
  colour sets, not the floor "options" of compare mode. A scheme keeps one
  floor's rooms (floor, walls, ceiling, woodwork) by room name. Applying one
  sets what the scheme has and clears what it leaves out, so the room looks as
  it did when saved. Rooms whose names are not in the scheme are left alone.
  Single-face wall paint is not part of a scheme (it belongs to a wall, not a
  room). *All floors* means the active option of every floor.
- **Lease hint.** Rubber counts like cork: allowed in the kitchen and
  bathroom, the plain carpet note elsewhere. Sisal gets its own note (a woven
  covering, but the lease says carpet), because it is not clear it counts.
- **Clicking a face.** Wall meshes are merged per finish, so each merged mesh
  keeps a list of triangle runs per wall face (`MeshSpec.wallFaces`);
  `e.faceIndex` finds the face. The selected face gets one tinted sheet; there
  is no hover effect, so moving the mouse never rebuilds the scene. Materials
  are cached by colour and textures by finish id.
- **Fixed on the way:** `styles.css` was missing the closing brace of
  `.check-row input`, so every rule after it was nested and never applied.
  The notes colour dot `.swatch` also clashed with the item colour swatches;
  it is now `.note-swatch`.

## Costs and shopping list

- **Rough defaults, all editable.** Paint £12 a litre, one litre covers 12 m²
  per coat, 2 coats, 10% extra flooring, 10% spare money, and a price per m²
  for each of the 14 floor finishes (for example pale oak £60, grey carpet £25, grey
  tile £45). They are rough UK figures for a first total, not quotes. They
  are saved in `Project.costSettings` and edited in the Budget panel, so
  undo and saved copies include them. Missing values fall back to
  `DEFAULT_COST_SETTINGS` (`src/model/costs.ts`).
- **Wall area.** For each room, the inside length of each wall face (from the
  mitred corners) times the wall's height (else the room's ceiling height),
  minus the width × height of every opening in that wall, doors, windows and
  cased openings alike. An opening between two rooms comes off both. Skirting,
  tiled walls, chimney breasts and sloped ceilings are not allowed for, and
  paint is priced for every wall whatever its finish.
- **Items.** `PlacedItem.price` is for one piece, in £. `status` is missing
  while it is an idea. Items with no price count as £0 and are counted in
  the Summary ("n without a price"). An item is put in the room whose inside
  face contains its centre, else under "Not in a room". `CatalogueItem.price`
  is a default for her own items, copied when placed.
- **Spare money** is a percentage on furniture plus decorating. Everything is
  in pounds only, formatted with `Intl` en-GB (whole pounds when there are
  no pence).
- **CSV** is one table (furniture, then decorating rows, then totals) with a
  byte-order mark so spreadsheets read it as UTF-8. A cell that starts with
  `=`, `+`, `-` or `@` gets a leading `'` so a spreadsheet will not run it.
- **Editing.** Prices and settings are saved when the box loses focus or
  Enter is pressed (one undo step each), not on every key. The Budget panel
  is derived from the project on every change; it stores nothing of its own.
## Real sun and sun hours

- **Sun position** (`src/view3d/sun.ts`) is the NOAA approximation
  (declination, equation of time, hour angle) for 51.565 N, 0.137 W. It is
  geometric (no refraction) except sunrise and sunset, which use the usual
  90.833 degree zenith. Times use Europe/London through `Intl`, so BST and GMT
  read right. Unit tests check noon heights (about 62 and 15 degrees, due
  south) and sunrise and sunset against published London times within 5 minutes.
- **Orientation.** The one number that ties the plan to the compass is
  `PLAN_UP_BEARING` (330 degrees: plan "up", towards the garden, points north-
  north-west, so the front bay faces south-south-east). It is read off the
  agent's north arrow, so it is a guess. After a site visit, set it from a
  compass in `src/view3d/sun.ts`; the light, shadows and sun-hours table all use
  it. The old direction slider used the same mapping, which is kept.
- **Sun hours.** For each room, points are sampled on the inside floor polygon
  (grid 50 cm, coarser if that would give more than 200 points). Every 15
  minutes between sunrise and sunset, a three.js `Raycaster` fires from 2 cm above
  the floor towards the sun at the built walls, solid masses, floor slabs and
  ceilings of every floor from the one measured upwards. Window panes are left out
  (transparent); furniture and stairs are left out too (the question is the
  room, not the sofa). A point is sunlit if nothing is hit. A room's hours are
  the average over its points of (lit samples x 0.25 h). The geometry is cut
  into small chunks, so a ray only tests the ones near it. The work runs in
  12 ms slices with a progress bar. If the plan is edited afterwards the table
  says so.
- **Neighbours are not modelled** (no terrain, no buildings, no trees, no
  roof overhang, no reveal depth beyond the wall thickness), so real sun will be
  less, most of all in winter when the sun is low. This is said under the table.
- **Light.** The time slider only changes light properties (position, colour,
  intensity), never geometry. Sun state lives in a small zustand store
  (`sunState.ts`), not the project store, so it is not saved or undone. Below
  the horizon the sun goes out, the sky light dims and the background turns
  dark blue. The shadow camera is refitted every frame to the box of the floors
  in view, as seen from the sun.
- **Privacy.** The real-sun label names the address in the private build
  only; the public build says "Real sun for this flat". The site coordinates
  are in the code of both builds (they are only good to about 100 m).


## UI batch part A: panels, menu, history, room views

- **Panels.** Each side panel sits in a `PanelSlot` with a 44 px chevron.
  Collapsed, it is a 48 px rail with only the button and its name; the panel
  itself is not drawn, so its state (typed text) is dropped. State lives in
  `ui/layoutState.ts`, not the project store, and is saved per browser in
  `localStorage` (try/catch). Under 1000 px the panels start closed and are
  never remembered; opening one floats it over the plan (a scrim closes it) and
  opening the other closes it. The plan keeps its middle in the middle when its
  area changes size, rather than refitting, so her zoom is not lost.
- **Menu.** One hit order for right-click and long press: notes, furniture,
  openings, walls, rooms, empty floor (`editor2d/contextMenu.ts`, pure and
  tested). The thing under the pointer is selected. The right button never
  reaches the tools. A touch or pen press held 500 ms within 8 px cancels the
  tool's pending action (and any half-made drag), and lifting the finger does
  nothing more. Choices call the same functions as the panels
  (`editor2d/contextActions.ts`; *Open up this wall* and *Delete wall* now
  live there and the Inspector calls them). Touch menus ignore taps for the
  first 350 ms so the finger that opened one cannot pick a row.
  "Paste" is left out on purpose.
- **Undo history.** Pure `historyRows` and `jumpPlan` in `model/history.ts`;
  jumping calls `undo()` or `redo()` repeatedly, so the store is unchanged.
  The list shows redoable (undone) entries above the current one, a window of 30
  that always includes where she is, and a "Start" row when the whole history
  fits. Labels were audited: only "Change structure" read technically (now
  "Change load-bearing note"); the rest were already plain.
- **Room views.** `ui/roomViews.ts` plus `roomViewBridge` in
  `view3d/captureBridge.ts` (no three in the UI). A request made while 3D is
  closed waits and is taken when 3D opens on that floor. Frame: orbit camera
  from the front at 52 degrees, about 1.7 room-spans away. Walk: stand 700 mm
  inside the room's first door, facing the middle of the room; no door means
  the middle. Rooms with a stair or an odd shape may put the walker close to
  furniture; collision still applies.
- **CSS.** A missing `}` after `.item-source .source-link` had left all rules
  after it (paint grid, budget, and anything new) unstyled; closed.

## UI batch part B: several pieces, groups, search

- **Selection.** New `Selection` kind `{ kind: 'items'; ids }` (2 or more
  pieces; one piece stays `{ kind: 'item' }`). `selectionStillValid` trims ids
  that no longer exist and falls back to one piece or nothing. Handles (resize
  and turn) show only for a single piece.
- **Groups.** `Level.groups?: { id; name; itemIds }[]` (EXTENSION, per floor).
  A piece is in at most one group. Rule: a group has 2 or more members.
  `pruneGroups` runs inside the store's `tidy`, so every edit (panel, key,
  menu, rule fix) drops missing members and dissolves small groups, with no
  special case at each delete. Clicking a member selects the group; Alt-click
  picks one piece (and the piece panel offers *Select the whole group*). Group
  names are plain text and not unique. Duplicating a group copies it only when
  all its members are copied, named "... copy". `cloneLevel` (options) remaps
  member ids and gives the group a new id. The versions change list has
  "Group 'x' added / removed / renamed to".
- **Moves.** Dragging a multi-selection moves each piece by the same rounded
  (10 mm) offset from where it started, as one gesture; wall snapping and
  wall-hung links are off (a moved piece comes off its wall, as for one
  piece). Locked pieces never move, turn or align; the panel counts them. A
  turn is about the middle of the box that the movable pieces' centres span,
  so four turns return to the start exactly (positions kept to 0.01 mm). One
  piece turns about itself, so single-piece behaviour is unchanged. All the
  keyboard, panel and menu actions share `editor2d/selectionActions.ts`.
- **Align and space evenly.** Pure box maths in `model/groups.ts`. Align uses
  each piece's footprint box (turned pieces included) against the union of the
  boxes; centre and middle align to the middle of the union. Space evenly keeps
  the first and last piece (by position) and makes the gaps equal; it needs 3.
- **Selection box.** A piece is picked when the middle of its footprint box is
  inside the box (so a big rug under a table is not picked by a box round the
  chairs). With Shift the box adds to the selection. On touch the existing
  500 ms long press on empty floor in Furnish mode starts the box instead of
  opening the menu straight away; lifting without moving opens the menu.
- **Menu on a piece.** The press keeps the selection if the piece is in it,
  otherwise selects it (and its group). *Add to selection* appears when
  something else was selected first (the touch route to multi-select);
  *Group*, *Ungroup* and *Rename group…* appear when they apply.
- **Search (Ctrl/⌘ K).** `ui/searchIndex.ts` (pure, tested) indexes rooms of
  the showing option of every floor, placed pieces (room found from the wall
  centreline loop the piece's middle is in, else the floor name), catalogue
  items and commands; fuse.js, threshold 0.35. With no text it lists recent
  picks, then commands. Ranking: fuzzy score, ties go rooms, commands, pieces,
  catalogue; recent picks get a small bonus. The shortcut works even while
  typing in a field. Picking a room or piece switches floor, selects it and
  frames it (once now and once after 120 ms, because the plan fits itself to a
  floor it has not shown yet); a piece also switches to Furnish. Recents are
  kept in `localStorage` only (`ui/paletteState.ts`). Tab and the *Toggle 3D*
  command share `ui/modeToggle.ts`.


## Pack follow-ups: compare with a version, 3D per floor

- **Before and after.** `print/compare.ts` (pure, tested) compares a saved
  version ("before") with the plan now ("after"). Floors match by id, walls by
  id; a wall with no id match counts as still there if at least half its centre
  line (sampled every 100 mm) is within 50 mm of walls in the new plan. That
  covers splitting a wall (new ids) and re-drawing it in place. Openings match
  by id (splitting keeps them), then by type and position (150 mm). Opening
  widths more than 20 mm larger count as widened. Openings that went with a
  removed wall are not listed again. A wall that is only shortened is not
  reported (it is more than half still there).
- **Engineer wording.** A removed wall that is load-bearing or "Don't know" is
  marked as needing the structural engineer (unknown is treated as
  load-bearing, as everywhere else); one marked not load-bearing says the
  engineer should still confirm.
- **Default version.** The oldest named version, else the oldest automatic
  one, else none. A choice (including "Nothing") is kept in `print/state.ts`
  for the session only. Versions are read through `runJob` (quiet) and
  `validateProject`; the version storage format is untouched.
- **Ghost walls.** Done inside the canvas render: `renderLevelImage` takes
  `ghostWalls` (outline polygons in plan mm) and draws them as dashed red
  closed lines under the labels. Each outline is the wall's centre line widened
  by its thickness (no mitring), taken from the "before" plan.
- **3D renders.** The pack does not use the open 3D view. It mounts, lazily,
  `view3d/Offscreen3D.tsx`: its own off-screen WebGL canvas (1200 x 646,
  `preserveDrawingBuffer`), registered on the capture bridge. `renderOverview3D
  (project, levelId)` queues one picture at a time (steady camera as the
  overview: from the front at an angle, cut-away walls on, floors above
  hidden) and returns a PNG, or null after 20 s, on any error or with no WebGL.
  This was chosen over mounting View3D because it works whether or not 3D is
  open, never moves her camera, and can draw any project, so the "before"
  version is rendered in 3D too (for changed floors, side by side with
  "after"). The old "last overview" snapshot (`SnapshotRig`) is gone. Pictures
  use simple lights (no sun shadows). Printing never waits for 3D: the button
  works once the plans are drawn; a missing 3D picture shows a short note.

## UX review: names, targets, windows

- **One word for each thing.** The words she sees were counted across the UI
  and the most used one kept:
  - **item** for one thing she places (sofa, bath, light, rug). "Piece" is
    gone from the UI; "furniture" stays only as the name of the group of
    things (the Furnish mode, the Furniture tab and list), never for one
    thing. So: "3 items selected", "Add an item by description", "Group
    items".
  - **plan image** for the picture she traces over (14 places against 7 for
    "plan picture"), including the Versions change list ("Plan image
    added"), the scan import and the tour.
  - **Options** are alternative layouts of a floor (`Level.scheme` in the
    code). Saved paint and floor sets are **colour schemes** everywhere in
    the 3D Colour panel, so "scheme" never stands alone and cannot be
    mistaken for an Option.
  - **pin** for the amber "measure me" markers and the note pins (the code
    says marker).
  - Words from the code that stay out of the UI: node, edge, vertex, mesh,
    underlay (the UI says wall corner, plan image, drawing).
- **Hit targets.** Every button, tab, chip, slider, date field and pop-up
  list is at least 44 px high (`--hit`); the 36 and 40 px sizes were raised.
  `e2e/ux-audit.spec.ts` measures this in the browser in every mode, in the
  main windows and menus, at 1440x900, 1024x768 and 768x1024.
- **Names.** A button that is only a symbol or a short word (m, ft, ?, £, ×,
  3D, the mode buttons, Fix, Close, Duplicate...) has a tooltip (`title`) that
  says what happens and the shortcut if there is one. A button whose only
  content is a symbol (?, £, ×) also has an `aria-label`; the m and ft units
  buttons are named "Metres and millimetres" and "Feet and inches". A button
  with visible words keeps those words as its name (no `aria-label` that
  differs from them).
- **Esc and click outside.** Every window closes with Esc, wherever the focus
  is (`ui/useDialogEsc.ts`; only the one on top reacts, and a field that uses
  Esc for itself, such as typing a length, keeps it). Menus (File, Options)
  also close on a tap or click outside (`useDismiss`): the File menu used to
  close only when the mouse left, which never happens on an iPad. Windows
  where she may have typed something (Add your own item, Open our flat, Add
  saved versions) do not close on a tap outside, so nothing is lost by
  accident.
- **Top bar.** At 1500 px and under it gets tighter; at 1400 px and under the
  floor tabs and the Options menu move to a second row, so nothing runs off
  the side or is clipped. At 900 px and under "Undo" and "Redo" show only
  their arrows (tooltip and name keep the words).
- **Focus.** All keyboard focus shows a 2 px blue ring (`:focus-visible`).

## Report a problem

- **Email, not a server.** The app has no back end (plans stay in the browser), so a report is an
  email link (`mailto:`) that opens her own mail app. Nothing is sent by the app itself; she presses
  send. A hosted form or a service would need a server or a key, and would collect data
  centrally, which the app has avoided so far.
- **The address is a secret that never enters the repo.** The repo and the site are public. The
  address is `Project.reportTo` (an EXTENSION), set only by `scripts/encrypt-seed.mjs` from the
  `REPORT_EMAIL` repository secret and so present only inside the encrypted `seed.enc` (it is read
  after she opens our flat). `src/report/noAddress.test.ts` fails if anything shaped like an email
  address (other than example.com, noreply@anthropic.com and similar placeholders) appears in
  `src/`, `scripts/`, `.github/` or `e2e/`. A per-browser address in Settings (IndexedDB key
  `flatplan:report-to`) wins over it. Because `reportTo` is part of the plan, a saved copy of the
  plan (File, Save a copy) and a saved version contain it; do not post those publicly.
- **What is sent, and what never is.** Version (git short SHA and build date, set at build time with
  Vite `define`: `GITHUB_SHA`, else `git rev-parse --short HEAD`, else `dev`), date and time,
  floor and mode, the selection in words ("a piece of furniture: Sofa", never positions), the last 10
  undo labels, the last 20 console errors and warnings plus `window.onerror` and unhandled
  rejections (a ring buffer installed first in `main.tsx`; keys, picture data and email-shaped text
  are scrubbed), browser, screen and window size, touch yes or no, and whether saving is paused.
  No walls, sizes, positions, plan image or API key. She sees all of it under *What gets sent*
  before anything goes.
- **Length cap.** Many mail apps (iPad Mail, macOS Mail) drop `mailto:` links longer than about 2000
  characters, so the link is built to at most 1800. Her words go first and are kept (cut only if
  they alone exceed the cap); the details are added by priority (summary, errors, changes, device)
  and trimmed from the bottom, with one line saying that more was left out. *Copy everything*
  always has the full text.
- **Pictures.** A `mailto:` cannot carry an attachment, so the picture is a separate step: *Copy
  picture* (a `ClipboardItem` of `image/png`, to paste into the email) or *Download picture*. If the
  browser refuses the clipboard, *Copy everything* shows the text selected in a box to copy by hand.
- **Works on the error screen.** The dialog is also mounted inside the crash fallback and reads the
  store defensively, so a broken plan still gives a report (the crash is in the error list).
- **A tap outside does not close it** (she may have typed a lot); Esc and Close do.

## Shop page links in "describe a piece"

- **One link box.** It takes a picture link or a shop product page. A link
  is a picture if its path ends .jpg .jpeg .png .webp .gif (query string
  allowed) or its host is i.pinimg.com / i.imgur.com / images.unsplash.com;
  anything else http(s) is a page. A link pasted into the description is
  picked up the same way. Wrong guesses cost one failed request with a plain
  message.
- **Pages are read by Claude's server-side web fetch tool**
  (`web_fetch_20260209`, `max_uses: 3`), not by the browser, so no CORS issue.
  Citations are off because they cannot be combined with
  `output_config.format`. `pause_turn` is handled by re-sending with the
  assistant content appended, at most 3 calls; the JSON is read from the
  last text block. A fetch error comes back as HTTP 200 with a
  `web_fetch_tool_result_error` block, which we turn into a plain message.
  The installed SDK already types this tool, so no casts beyond the loop's
  message params.
- **Sizes from a shop page use `sizeConfidence: 'stated'`**, with
  `source.kind: 'link'` the panel says "Sizes from the shop page" (for a
  typed description, 'stated' still reads "as you described it"). Page URL
  is `source.url` and is copied to `PlacedItem.link`.
- **Price** is taken only if the page clearly states it in £ (schema allows
  null); it goes to `CatalogueItem.price` and is copied when placed. Never
  guessed. She can edit it in the item panel.
- **No key:** the box shows one line and an Open Settings button, no fields.
- **Not verifiable without a real key:** how well each shop's page text
  yields dimensions, and whether some shops (bot-blocking) refuse the fetch.

## Fire escape check and wall-hung pieces

**Guidance, not compliance.** The rule `fire-escape` ("Way out in a fire", `src/rules/escape.ts`
and `registry.ts`) is advice in plain words. It is not a check against Approved Document B and
must not be read as one; every message says "Ask Building Control". Open-plan flats usually need a
protected entrance hall, or the cooking kept away from the way to the front door, a mains-wired
heat alarm in the kitchen and smoke alarms on the route, or a sprinkler or mist system (BS 8458 or
BS 9251) designed by a fire engineer. Above 4.5 m with a loft room it is stricter; the message adds
a line when the floor is more than 4.5 m above the lowest floor shown.

- **Graph.** Each closed room is a node, and so is "open space outside any room" on each floor
  (called "Hall or stairs": a stair well, landing or the street). Doors and cased openings that
  sit below 100 mm above the floor join the two sides (found by sampling a point 150 mm off each
  face). Windows never count. A stair joins the space it stands in to the space where the stair
  with the opposite direction on the floor it leads to stands (by the stair's centre point).
  All floors showing (the chosen option of each) are used, so a bedroom upstairs is followed down
  the stairs. Rooms on the same floor joined only through the outside space are treated as joined
  (a balcony door and the stair well are not told apart).
- **Kitchen.** A room is a kitchen if its name contains "kitchen", or it holds a hob or a
  cooker/oven item (centre of the item inside the room). **Bedroom:** name contains "bed", or it
  holds a `bed-*` item.
- **Front door.** EXTENSION `Opening.isEntrance`, set with *Front door of the flat* in the opening
  panel (doors only). If none is marked: any door between a room and the open space outside rooms,
  on the lowest floor that has one (several are all accepted as exits). The room side of that door
  is where the route ends; if that room is the kitchen, every way out passes the kitchen. If both
  sides are rooms (a marked door between two rooms) both count as the exit.
- **Warning** on a bedroom when a route to the front door exists but every route passes through a
  kitchen. A bedroom with no drawn route to the door at all is not reported (that is a missing
  door, not this rule's concern). **Tip** (info) on a new door or opening (not `existing`) that
  joins a kitchen to another space. **Tip** when bedrooms exist but no front door can be found.
- **Not covered:** distance to the exit, door ratings, inner-room geometry beyond "passes the
  kitchen", the 9 m travel limit, whether a stair is protected, or whether the kitchen and the
  stair are separated by a door or are open to each other. A kitchen that opens straight onto the
  stair (a living room door on the stair) is not flagged, only routes that go through it.
- **Switching off.** There was no on/off for rules, so the rule has one setting, `on` (1 or 0),
  keep their numbers only.
- **Other floors and caching.** The rule reads other floors through `RuleContext.project.levels`
  (optional), so the issue memo in `runRules` also compares the other floors and `activeSchemes`.

**Wall-hung pieces follow their wall** (`src/model/mounted.ts`, called by `editLevel` and
`updateGesture` in the store, so it is inside the same undo step and works during a drag). For
each piece with `mountedTo`, if its wall's corners or thickness changed (or the wall was split),
position and rotation are recomputed: same offset along the wall from node a (clamped to the wall
length), flat on the face it was on (the face its front looked away from, read before the edit),
`pos` = face + half the piece's depth. After a split the piece goes to whichever half now holds
its offset. If the wall no longer exists `mountedTo` is cleared and the piece stays where it was.
Pieces on walls that did not change, and pieces with no `mountedTo`, are never touched (so
resizing a mounted piece still works as before). Not done: walls merged by dragging one corner
onto another count as deleted (the piece is detached); there is no clamping by the piece's own
width, so a wide piece can overhang the end of a short wall.

## Safety: copy reminder, one editor tab, recovered backups, damaged corners (2026-11-26)

- **Reminder rule** (`model/copyReminder.ts`, pure): show when there are at least 5 edits and 7 days since the last copy
  (or since the first edit if she never saved one), or 200 edits since the last copy. "Later" snoozes 3 days. Never on a
  blank plan, during the tour, or in a tab that is only looking. An edit is one undo entry (a drag counts once). The record
  (`flatplan:copyreminder:v1`: last copy, snooze, edit count) is per browser, in IndexedDB, written only by the editing tab.
  Only File, Save a copy (and the banner button) count as a copy; the error-screen rescue copy does not.
- **One editor tab** (`model/tabOwnership.ts` pure, `tabLock.ts` BroadcastChannel `flatplan:editor`). A new tab says hello and
  waits 250 ms; an editor answers and this tab becomes a viewer (overlay, app `inert`, shortcuts and saving off). Taking over:
  the claim carries a time later than any seen, the old editor flushes its pending save, pauses and replies "released"; only
  then the claimant reads the plan from storage and edits (undo history of that tab is reset by the reload; 2.5 s timeout
  if the other tab is frozen or gone). Simultaneous starts: later time wins, tie goes to the larger tab id. No
  BroadcastChannel: the tab edits as before and the older "another window saved" guard stays as the fallback (it is switched
  off when the tab lock runs, because it would fire during a planned hand-over). No Web Locks or storage-event fallback.
  A reload of the editing tab keeps the role (the viewer never answers hello).
- **Recovered backups** (`model/backups.ts`) read `flatplan:unreadable:*` records; the date is the time in the key, the size
  is the JSON size. Deleting needs a second click. They are never deleted automatically.
- **Damaged corners.** `nodePos` no longer throws: a missing corner logs once and answers the origin. `findNodePos` and
  `findWallEnds` return undefined; `wallEnds` collapses a wall with a missing corner to zero length at the end that exists
  (logged once per wall), which the drawing code already treats as nothing to draw. `repairProject` already drops such
  walls on load. Callers inside `editor2d`, `rules` and `advice` were not changed (owned by other work); they now get the
  fallback instead of an exception.

## Modular storage (USM Haller style)

- **One item, a grid of modules**, not separate stacked pieces: `builder: 'modules'` with
  `params.cols` (across, 1-8) and `params.rows` (stacked high, 1-5). Stacking separate items would
  need a height-above-floor on every piece, which the model does not have; a USM unit is one
  frame anyway. Six modules can be one 3 x 2 unit, or several units side by side.
- **Fixed module size from the owners:** 750 wide, 750 high, 370 deep (mm), plus 30 mm feet. Not
  resizable; the panel changes whole modules and keeps the left end of the unit where it is.
- Chrome frame (`metal`), panels take the piece's colour (`cabinet`). The name says "style": no
  brand claim.

**Distance guides when moving furniture** (`src/editor2d/guides.ts`, drawn by `layers/GuideLayer.tsx`,
labels in `PlanCanvas.tsx`). In the piece's own frame (so 15° or 30° turns work) its footprint
edge is swept forward, back, left and right. Obstacles are wall outlines (mitred polygons from
`computeJoints`, plus junction fillers) and other pieces' floor-level parts (`obstacleRects`).
Walls are treated as solid, so a door gap in a wall still counts as wall. The nearest hit within
3 m gives the gap; a gap under 1 mm (touching) or over 3 m draws nothing. Colour: red under the
catalogue `min` for that side (`all` counts for every side; the largest value wins), amber under
`ideal`, otherwise the accent blue. Alignment snaps use the moving piece's own axes: its centre
line or edges against another piece's bounding centre or edges, within 6 px (zoom independent).
Per axis, if nothing lined up, the gap to the nearest wall rounds to 10 mm, or pulls to the
clearance min/ideal within 20 mm. Alt turns all of it off; wall-mounted pieces and bookcase
surrounds keep their own snapping (guides only). A piece the wall snap has just backed flush
keeps its front/back position (only sideways snaps apply). Pieces in the same group are ignored.
Speed: wall obstacles are cached on the level's `walls` array, each piece's rectangles on the
piece object, and the guides live in the overlay (not the store), so no item is redrawn per move.
After the drop the same distances show for the selected single floor piece; the label is an
`EditableLength` in a 44 px target. Typing a gap moves the piece along that direction in one
`editLevel`. Not done: labels for several selected pieces, wall-mounted pieces, locked pieces;
no guides while resizing or turning; rays do not see through gaps made by openings.

## Round pieces

- **Round is worked out from the shape** (`isRound` in `catalogue.ts`): a cylinder part at least
  90 % of the piece's width and depth. `CatalogueItem.round` (EXTENSION) overrides it; her own
  items set it from *Shape: Round*, *Make it round*, or a round base shape from Claude.
- **One diameter:** round pieces are kept with width = depth. Ovals are not modelled. The outline
  on the plan is a circle; rules and distance guides still use the square around it (slightly
  cautious near corners).
- *Make it round* rebuilds her item as a round table (tables) or a drum, at the larger of width and
  depth, and resizes every placed copy, in one undo step.

## Loft: sloped ceilings, chimney breasts, kitchen onto the stairs (2026-11-26)

- **Slope model.** `Room.slopes` (up to two `RoomSlope`s: wall id, knee height in mm, pitch in
  degrees, and `estimated` listing the values still guessed). Each slope is a plane that is the
  knee height at the wall's inside face and rises into the room at the pitch. Ceiling height at a
  point is the lowest of the room's flat ceiling and each plane (`src/geometry/roof.ts`). The wall is
  only a reference line: if it is split, the slope still works. A slope whose wall is deleted is
  ignored. This does not model hips, dormers or a ridge that is not parallel to a wall; two slopes
  on opposite walls cover the usual terrace roof.
- **Estimates (seed).** Knee wall 900 mm, pitch 35°, flat ceiling 2.2 m, on the front and back walls
  (the ridge is assumed to run along the street). The loft had no walls at all, so the seed
  now copies the second floor's outline (-115..4635 by -165..7065) as an estimated four-wall room
  called Loft, with a down stair at the second floor's stair top. The ridge direction, the room size and
  all three numbers are to be measured. This adds walls to the Loft level only; no other floor's wall
  graph changed.
- **Usable floor area.** 1.5 m is the usual UK convention for floor that counts. The plan draws a
  dashed 1.5 m line and hatches floor below it; the area is clipped by half-planes, so a very odd
  concave room is approximate.
- **Walls under a slope.** Each side of a wall follows its own room's slope (a side facing no room
  follows the room on the other side). The top is cut with exact breakpoints. Windows and doors are
  trimmed to 30 mm under the slope line; one that would be under 150 mm tall is dropped from the 3D
  wall (the plan still shows it).
- **Walk.** There is no head collision in walk mode, so: eye height is clamped to the headroom minus
  120 mm (never below 600 mm), and you cannot step into space under 1.1 m unless you are already
  lower. The sloped ceilings are not collision surfaces for anything else.
- **`loft-headroom`.** Now reads the real ceiling at the footprint (corners, edge middles, centre) for
  the top-of-piece check. New measurements only inside rooms with slopes: ceiling 300 mm in from the
  head of a bed at least 1300 mm (tip up to 1500 mm), and ceiling 450 mm in front of a storage,
  kitchen, bath or utility piece at least 1800 mm. Rooms with flat ceilings behave as before.
- **Chimney breast.** The old "Chimney breast block" item is now "Chimney breast": wall-mounted, in
  the masonry colour, with a `measureNote` and `PlacedItem.estimated`. The seed's solid masses are
  still drawn as masonry from the wall graph (unchanged); the item sits exactly over each one, so the
  two overlap in 3D with the same colour. It counts as a floor obstacle (rules, walking), and has the
  door-swing and window rules.
- **Kitchen onto the route (escape).** A kitchen node is one named kitchen or holding cooking; it is
  "open plan" when 20 m² or more or named with a living space. It is reported when it joins, by a door
  or cased opening, the open space outside any room (stairs, landing) or a room named hall, landing,
  stairs, lobby, entrance or corridor that lies on a bedroom's way out. A door gives an info (tip)
  note; a cased opening, or no leaf, gives a warning. The rule also notes the existing seed kitchen
  door onto the stair (info only). After the kitchen/reception wall comes out, the merged room keeps
  one of the two names ("Reception"), so it counts as a kitchen only once a hob is placed in it, or
  after she renames it.

## Plain numbers in size boxes are cm

- Small sizes (furniture, gaps, heights; `ctx: 'small'`) are shown in cm, so a plain number is
  always cm. The old guess ("2.4" was metres, "450" was mm) surprised her: "120" for a table
  diameter gave 12 cm. Wall lengths keep their rule (3.32 m, 332 cm). `lengthHint` writes the
  rule under every size box while typing and in *Add custom item*.
- Budget leaves out pieces of the building (chimney breast, pillar). Esc from a field with no
  unsaved edit closes the window it is in.

## Contextual UI: toolbar by the selection, Undo on every delete (2026-11-27)

- The floating toolbar reuses the right-click menu's actions (`runContextAction`), so keyboard, menu and
  toolbar do the same thing. It hides during a drag, a typed measurement, the menu and non-select tools.
  Buttons are 44 px; text labels for words she needs ("Copy", "Delete"), arrows for turning.
- The Undo toast is raised in the store `commit`, for any step labelled "Remove ..." or "Delete ...", so no
  delete path can forget it. Its button undoes only while that step is still the latest; otherwise it points
  to the Undo list.
- Toolbar labels avoid the names the side panels use ("Duplicate", "Open up this wall") so each button has
  one accessible name on the page.
## 3D render quality (Fast / Beautiful)

- No separate render agent existed; the 3D view and the print-pack offscreen renderer were the whole pipeline.
- Lighting comes from three.js RoomEnvironment baked once into a PMREM map (no downloads). Flat hemisphere and ambient lights were cut so sun shadows still read.
- Tone mapping stays Neutral (not ACES or AgX) so paint and timber match their swatches; exposure 0.85.
- Ambient occlusion uses three built-in GTAOPass, so no new dependency. Beautiful only.
- Furniture is merged boxes, so UVs are box-projected in metres (uvProject.ts); textures are generated greyscale canvases (proceduralTextures.ts) used as colour multiplier and bump map.
- Default quality: Beautiful on a mouse device, Fast on touch or under automation; remembered in localStorage only, never in the project. Photo width 1920 (Fast) or 3840 (Beautiful).
- Not done: per-room default camera angles beyond frame-room, glass transmission, light shafts.

## Layouts: try an alternative arrangement of a floor

- **Same feature as "options", renamed for her.** A floor's layouts are the old compare-mode options
  (`Level.scheme`, `Project.activeSchemes`, `model/schemes.ts`), so persistence, project files, versions,
  backups, tab ownership and autosave needed no change: a layout is just another `Level` in the project.
  New ones are named "Layout A", "Layout B"; plans saved earlier keep "Option A". Old plans load with one
  layout per floor.
- **What differs per layout: everything on the floor.** Walls, openings, furniture, notes, room names,
  finishes and stairs are all copied into the new layout (`cloneLevel`), so she can also try moving a wall
  or opening up a room. This was already how options worked, and it is the clean choice: the rules, fire
  escape, 3D, budget and print all read the active layout of each floor (`activeLevelsResolved`) and need no
  special case. The UI says so: "Walls, doors, furniture and notes are saved separately in each layout".
  Shared by all layouts: the catalogue, her own items, prices and settings, colour schemes and the project
  name.
- **Main layout** = the first layout in the list (shown with a star). "Make this the main layout" swaps
  its place with the current main layout in `Project.levels`, so floor order is unchanged. It is also what a
  floor falls back to if the remembered choice is lost. No new saved field.
- **Where it lives:** a pill on the plan (top left, `ui/layouts/LayoutPill.tsx`), not in the top bar, with
  "Try an alternative", rename, make main, delete (asks twice, never the last one) and compare.
  Key **L** (Shift L backwards) flips layouts of the current floor, in 2D and 3D.
- **Compare** is a read-only split view of two layouts of the floor (`ui/layouts/CompareView.tsx`: two
  Konva stages with rooms, furniture, walls and stairs; each side has a layout picker and "Use this one").
  It is screen state (`compareState.ts`), not saved. It stacks top and bottom under 700 px.
- **Undo and redo are not segmented.** Switching layouts is not a history step. Every edit remembers the
  layout it was made on, so undoing from another layout jumps back to the one that changed. Rename, make
  main, try-an-alternative and delete are ordinary undoable steps.
## 3D wall speckle and floor patterns (2026-11-28)

- The blocky grey patches on walls were z-fighting, not shadow acne. The seed draws each chimney breast twice: a box of walls and a full-height catalogue piece whose faces sit exactly on the walls' faces. Two coplanar faces flicker against each other, worst on the 1.2 m cut-away walls under a tall piece. Fix: piece materials use polygon offset, so a piece wins every depth tie against a wall or floor it sits flush with (`materials.ts`). Nothing in the plan data changed, so room areas and the rules are as before.
- The sun's shadow bias now follows the shadow map's texel size (`shadowBias.ts`, set each frame in `SunRig`): the normal bias is about two texels, clamped to 1 to 12 cm. A fixed bias suited one flat size only. It did not cause the patches, but it removed faint banding on floors at low sun. PCFSoft was not needed.
- Floor patterns are a per-room choice (`Room.floorPattern`, `Room.floorAngle`, EXTENSION). A pattern applies to wood finishes only (oak, pale oak, walnut, and the two existing herringbone and chevron floors). A room without the field gets the pattern its finish has by itself, so old projects look the same. The colour still comes from the finish.
- Patterns: straight, wide plank, herringbone, chevron, basket weave. Direction: along, across, diagonal. Versailles was left out: its panels need borders and inlays that do not repeat as one small tile.
- Budget: a laid pattern adds extra wood to buy (herringbone 10%, chevron 15%, basket weave 5%, on top of the cutting allowance) and a plain note that fitters usually charge more. The price per m² is still hers to set per finish. The 2D plan does not draw floor finishes, so there is no pattern hint there. Colour schemes keep the pattern and direction.

## v2 shell: modes, overlays, Design and Survey, no built-in prices (2026-11-30)

- **Three modes.** `Mode` is now `plan | furnish | 3d`. Plan = the old Trace and Openings. They shared the canvas, so Plan's select tool (`planSelectTool`) gives a press to the opening tool when it lands on a door, window or opening (or a measurement of the selected one) and to the wall select tool otherwise. A press stays with one tool from down to up. Doors and windows are always in the Plan panel, so nothing needed a mode switch. The tour, the report text ("Mode: Plan") and the palette ("Go to Plan", "Go to Furnish", "Go to 3D") follow.
- **Checks is an overlay, not a mode.** A floating panel (Esc closes it, it stays open across mode changes) with the same issue cards and Fix buttons. The 25-line "What is checked" list was dropped (the numbers are in Settings > Layout rules); "Ask Claude" sits at the foot of the panel. The badge keeps `data-testid="advice-badge"`. Budget was already a dialog; it is now a toggle button beside Checks.
- **Design / Survey** is a per-browser view choice (`localStorage flatplan.viewmode`), not part of the plan. Design is the default. Design hides: the ≈ marks and the dashed amber estimate chips (plan labels and the ceiling and floor-height boxes), the "?" pins (and their hit-testing), the plan image and vector drawing (so its ghost text), the Plan image panel, the "To measure on site" list, and the sloped-ceiling section unless the room already has slopes or the floor is named loft or attic. The print pack still shows everything (the overlay layer defaults to Survey). Switching to Design while calibrating drops back to Select.
- **Finishes in the room details.** In Furnish & finish a selected room shows its name and area, then the existing `FinishPanel` (floor, walls, ceiling, woodwork, patterns, colour schemes), then the room details. To make a room selectable there, tapping bare floor (no drag) in Furnish selects that room; outside every room it still deselects. 3D keeps its own panel. No `src/view3d` file was changed.
- **Item details order:** colour, size, turn, checks, space needed, then *Buying* (a collapsed `<details>` with Cost, Shop, Link, Status; the closed row shows the price and status). Start again moved to Settings > Advanced. The Claude-key note in Furnish is replaced by one *Describe with Claude…* button (opens Settings); the full explanation stays in Settings.
- **Ask or search.** The bar opens the existing palette. `registerAskExtension` lets later features add commands and offer to handle the typed words (an *Ask* row under the results). Nothing registers yet.
- **Tokens and sizes.** `tokens.css` holds type, spacing, colour (warm neutrals, one blue accent, amber only for estimates), radii, elevation, motion (150 to 180 ms ease-out, off under reduced motion). Controls are 36 px with a mouse and 44 px when `html.is-touch` or `pointer: coarse`. The UX audit keeps 44 px on the touch sizes and 36 px on the desktop size. The older `--hit` (44 px) stays for things that must stay large (selection toolbar, plan labels).
- **No built-in prices (owner decision).** `DEFAULT_FLOOR_PRICES` and the default £12 per litre are gone: a price exists only if she typed it. Quantities (wall and ceiling m², litres, floor m² and buy-m² with waste and pattern waste) are unchanged and use the same coverage, coats and wastage defaults. Totals add only typed prices: furniture prices, £ per litre, £ per m² of each floor in use. Computed lines are rounded to whole pounds, so pennies only appear when she typed them. Spare money is a percentage of what she priced and has its own line. The headline is "£X from N priced items · M items without a price", where items are priced furniture, the paint price and each floor finish in use (what she is able to enter); X excludes the spare money. Rows without a price say "add a price", never £0.
- **Saved plans.** A saved `costSettings` that equals an old default cannot be told from the guess, so on read (`costSettings()`) any `floorPerM2` value equal to the old default for that finish, and a `paintPerLitre` of 12, is treated as unset. A price she typed that differs from the old defaults is kept. (If she had typed exactly an old default she will see "add a price" once and can type it again.) Nothing is rewritten in the file.
- **Quantities and estimates.** A room's quantities carry ≈ when any wall around it is still estimated or the floor's ceiling height is. One line says "Quantities follow the plan's measurements; the ≈ ones are estimates until measured". The CSV, the pasted list and the print pack follow the same wording ("WHAT TO ORDER", "YOUR SPEND").
## 3D delight, wave B (2026-11-30)

- Walk and stills choose views by scoring sightlines (depth across the lens, a bonus for a window), never by a fixed yaw, so nobody starts facing a wall. Doors win as the start point unless they only see a wall. Furniture outlines are avoided.
- Thumbnails for Views are drawn off screen into a render target (no flicker) but only when walls are full height (walking or in a still); in the overview, which cuts walls to 1.2 m, a small diagram shows the camera and its cone instead.
- Furniture materials are a 3D-only look table keyed by catalogue id and kind; the plan colours and the data model are unchanged, and her finish or a described item's tint always wins.
- The big ground plane is gone: the sun's shadow on it was the "hard slab". A blurred contact shadow sits under the flat, on a warm background.
- Quality is Auto by default: touch/iPad, software or weak GPU, little memory or test automation start Fast; a Beautiful view under 24 fps (median, after warm-up) drops to Fast once. It never goes up by itself. A stored Fast or Beautiful is the manual override (Auto removes it).
- Fast/Beautiful left the main panel (Advanced fold, and `<QualitySetting/>` for Settings). Daylight is a fold, closed by default.
- Every AI feature should use `useClaude()` / `claudeClient()` (`src/advice/claudeStatus.ts`); the key still lives in `keyStore.ts`.

## Onboarding, starters and the look-book, wave D (2026-11-30)

- **Starters are recipes, placed by search.** Each starter is a list of pieces in a wall frame (x along the wall, y out from it). The planner tries the longest wall first, centred, then slides along in 200 mm steps; table layouts search outwards from the middle of the room. A candidate must keep every piece inside the room, off walls, door swings, a 900 mm zone in front of each door and existing furniture, and the layout rules must find no errors on the new pieces. Fewer warnings (then tips) win; a layout with every piece beats one with a piece left out. Pieces that cannot fit (a TV unit in a narrow room) are left out rather than forced. Rugs shrink to fit. Kitchens only offer a nook with no warnings at all. No randomness: the same room always gives the same layout.
- **Room kind comes from the name** (living, lounge, reception; bed, master, guest; dining; office, study; kitchen). Halls, bathrooms and the like get no starter; a name we cannot read gets one idea per kind. A starter shows only while the room has fewer than 3 pieces.
- **One ghost preview.** Starters and "Furnish this room" share wave C's `ai/AiGhosts` and `ai/FurnishBar` (I first built a generic one, then dropped it: C's re-checks the layout on keeping and gives an undo toast). A starter is a `FurnishPreview` with `kind: 'starter'` and one option per layout; the bar says Use this and hides Try another. Esc, changing floor or going to 3D cancels.
- **The tour waits for her.** Each step is true or false from a small snapshot of the store (`tour/steps.ts`), so it moves on by itself after a short "Nice." and also has "Skip this step". Steps that are already true (one floor; a plan that already has rooms) are skipped. "Open 3D" counts as the last task; taking a photo is suggested, not required. Connect Claude is optional and ends the tour. Seen-ness is stored in the browser as before (`tourSeen`); `?notour` still suppresses it.
- **The look-book reuses the print pack.** Same full-screen A4 pages and print styles, same offscreen renderer. Stills use `roomStills` (the Views cameras) at 1200 x 646. One picture at a time, so a 10-room flat takes about a minute on a software renderer and seconds on a real graphics chip; a progress bar shows it. Prices and links appear only when she entered them; only http and https links are made clickable. Rooms under 2.5 m² (cupboards) are left out.
## v2 AI magic: furnish, photo to colours, Ask bar commands (2026-11-30)

- **Claude never edits the plan.** It returns JSON that follows a schema; our code checks every item and applies it. Placements (furnish) are validated and nudged or dropped; commands can only be one of nine fixed actions (`setWallColour`, `setFloorFinish`, `addItem`, `moveItem`, `rotateItem`, `removeItem`, `switchMode`, `selectRoom`, `furnishRoom`). Rooms and pieces are found by id, then by name; unknown rooms, finishes, catalogue ids, locked or wall-fixed pieces and moves that would not fit are skipped with a plain reason in the toast. No action can delete a wall, change structure or touch another floor.
- **Geometry is reused, not rewritten.** `ai/space.ts` wraps the rules engine's `RuleContext` (wall outlines, door swing sectors, solid parts of furniture) and adds a 600 mm keep-clear rectangle in front of each door and open doorway. Rugs and ceiling lights may overlap other pieces, everything else may not. Wall-hung pieces are not offered to Claude.
- **Preview and undo.** Furnish: the layout is a ghost only; Keep re-checks it against the plan as it is then and adds the pieces in one `editLevel` step. Photo to colours: the scheme is applied as a real undo step straight away and Before/After is undo/redo of that one step (3D shows it too; the plan tints the rooms while the trial is open because the plan does not draw finishes). If she edits something else meanwhile the trial ends and the scheme stays. Cancel undoes and forgets the step. Ask bar commands: one `editLevel`, so one Undo.
- **Photo.** Sent as a base64 JPEG (longest side 1024 px). Only a 160 px JPEG thumbnail plus the palette is kept, as `Project.moodboards`. The same step saves a colour scheme "Photo: ..." (the existing scheme mechanism). Whole-floor schemes skip bathrooms and wc rooms, which keep their tiles.
- **Piece colours.** `PlacedItem.tint` is the per-piece version of `CatalogueItem.tint`; `finish` still wins on wood and joinery. Floor seating and beds get the scheme's fabric colours in turn. One line in `view3d/sceneBuild.ts` reads it.
- **Same Claude plumbing as Describe a piece:** the saved key, `claude-opus-5-5`, server-side fallback, `effort: low`, JSON schema, last text block. Everything goes through `ai/claudeClient.ts` (`askClaudeJson`, injectable client for tests) on top of `advice/claudeStatus.claudeClient()`. The code and SDK load only when she picks an entry.
- **No key:** the Ask bar still searches. AI rows show "Connect Claude to use this" and open Settings.
- **Floor tabs.** The tabs that fit show, the rest go under "More floors"; the current floor is always visible. Widths are measured from an invisible copy of the tabs.


## Add your own piece: one entry, one box (owner request)
- **One button, "＋ Add your own piece", at the top of Furnish.** It replaces "Describe with Claude…" and "Add custom item…". Wording check: the list group stays "Your items", the mode stays "Furnish & finish", and the empty-search note says "add your own piece".
- **One smart input instead of separate fields.** The kind is detected, not asked for: a shop page link (web_fetch), a picture link (URL image block, including image CDNs such as Shopify files, Cloudinary and Contentful), a dropped, pasted or chosen photo or screenshot (base64 JPEG, long edge at most 1568 px, which is the size Claude reads at full detail), or words. A photo may carry words. A page link next to a photo sends both because she gave both; otherwise a page link sends no picture and a photo wins over a picture link, so only one image is ever sent.
- **One line of guidance, never more.** Default "Best results: the shop's product page link — we read the exact sizes." It changes with the input (photo: sizes are not visible; page link; sizes typed; Pinterest).
- **Pinterest is refused before any request** (nothing can be read there): the line says so as soon as the link is typed. Blocked or unreadable shop pages say "That shop doesn't let us read its page. Drop a screenshot of the product page instead — it works just as well." and the Choose photo button turns primary. A screenshot of a product page works because the prompt tells Claude to read printed names and sizes and mark them `stated`.
- **Estimates are marked the existing way:** "≈" in the headline and "measure me" in the source line, plus `measureNote` on the item and `estimated` on the placed piece (the same convention as the chimney breast). Once she types a size herself it counts as hers and the mark goes.
- **No key:** the box is replaced by the sizes form (name, shape, W/D/H, group; price, stands on and space needed are under "More options"). The hint "Connect Claude to read links and photos" opens Settings. "Enter sizes myself" is always available. Both forms of the item are built by the shared `catalogue/customItem.ts` (round tables, drums, wall pieces), not duplicated.
- **Model unchanged:** `FAST_MODEL`, `server-side-fallback-2026-07-01`, `fallbacks: 'default'`, `effort: low` with a JSON schema, the `pause_turn` loop (3 turns), JSON from the last text block.
- **"Place it" arms placement** like any catalogue item; "Save to Your items" only keeps it (the old behaviour).

## Which Claude model does what, and prompt caching (owner decision)
- **Claude Opus 5.5 (`ADVICE_MODEL`):** "Furnish this room" (spatial reasoning, where a bad layout breaks the experience) and the floor advice.
- **Claude Sonnet 5.5 (`FAST_MODEL`):** photo → colours, Ask bar commands, and sizing from a description or shop link. These are reading-and-converting jobs into a fixed JSON format.
  - Pick the model with `tier: 'fast'` on `askClaudeJson` (src/ai/claudeClient.ts); `describeItem.ts` uses `FAST_MODEL` directly.
- **Prompt caching on Furnish:**
  - The whole catalogue and the clearance rules are sent as a second system block with `cache_control: {type: 'ephemeral'}` (`furnishReference()` in src/ai/roomContext.ts). It is built the same way every time, well above the 512-token minimum.
  - The output schema also lists every catalogue id, so it doesn't change between rooms either.
  - Room-specific limits (no sink in a bedroom) are stated in the room part and enforced after the answer by `onlyAllowed()`.
  - Repeat calls within 5 minutes ("Try another", the next room) read the catalogue at a tenth of the input price.
  - To check that caching works, look at `usage.cache_read_input_tokens` on the second call.

## Every size can be edited (owner request)
- **Ranges are advice, not limits.** Catalogue `resizable` ranges are now only the *typical* size (`typicalRange` in src/editor2d/itemOps.ts).
- **Her edits are free.** Typed sizes, edge drags and the diameter field accept anything from 1 cm to 20 m (`editRange`, `EDIT_MIN`/`EDIT_MAX`). That includes pieces that used to be "one size".
- **Unusual sizes get a note, never a block.** Outside the typical range, the size panel shows "Depth is smaller than usual for this piece (usually 40 cm to 90 cm). That's fine if it's what you have."
- **Exceptions:**
  - Pieces sized another way keep their own limits: modular storage (module steppers) and opening surrounds.
  - Starter layouts still use the typical range (`clampTypical`), since those sizes are picked by the app, not by her.

## 3D flicker, "use this floor everywhere", finishes QA and open loops (2026-12-06)
Findings in `docs/finishes-qa.md`.
- **Who wins a depth tie is a fixed order of layers** (`src/view3d/depthOrder.ts`): floors and ceilings 0, wall paint -4 to -32 (one layer per colour, so two walls of different colours overlapping at a corner never fight), glass, woodwork and frames, door leaves, stairs, furniture and rugs, then the sun heatmap and the selected-face highlight. Polygon offset uses **units only** (factor 0): the old slope factor pulled grazing surfaces through the wall in front of them. Steps are at least 4 units because interpolation noise is a few units. `coplanar.ts` finds coplanar, same-facing, overlapping triangles of different materials with the same layer; `coplanar.test.ts` keeps the seed and a stress room at zero.
- **Depth range.** Near 0.1 / far 120 (was 0.05 / 300); in the overview the near plane follows the distance (distance/50, 0.1 to 1 m) and far is 4x the distance (`DepthRange.tsx`). A logarithmic depth buffer was rejected: it ignores polygon offset (which this relies on) and turns off early depth testing, which hurts the software and integrated GPUs she may use.
- **Geometry that removes the tie rather than winning it:** each doorway gets a strip of floor (the floor stops at wall faces, which left a gap); a closed loop drawn inside a room is a hole in the outer floor and ceiling; a rug on a bigger rug is lifted 10 mm per rug under it; the heatmap sits at 14 mm.
- **"Use this floor in every room" is a copy, not a scheme.** Buttons on the Floor tab: "…in every room on this floor" and "…in the whole flat" (the option showing for each floor). They copy the floor finish, pattern and direction of the chosen room (the default finish written out, pattern and direction dropped for a floor that is not wood), leave walls, ceilings and woodwork alone, are one undo step and the toast has Undo. The scheme buttons only re-apply a saved snapshot by room name; their wording and the panel note now say so. Schemes can be renamed.
- **A wood floor keeps its laying pattern and direction** when Ask bar or a photo scheme changes it to another wood floor; only a floor that is not wood drops them.
- **Item colour has two pickers:** *Colour* (`finish`, painted and wooden parts) and *Fabric colour* (`tint`, upholstery, cushions, rugs), shown when the piece has such parts. A photo scheme's fabric colour can now be seen and removed.
- **Unclosed loops are flagged only when it is nearly certain** (`geometry/openEnds.ts`): a free end of a full-height wall at least 30 cm long, within 25 cm (face to face) of a wall of the same set, where joining them would enclose at least 1 m² that has no floor yet. Half-height walls, doorway-wide gaps, spurs in a closed room and separate sets of walls are never flagged. The plan shows an amber ring and a dashed line (Design and Survey); the details panel shows one line and a "Show me the loose end" button.

## Real products in the catalogue (Studio MORPHY wall bed)
- `bed-murphy-studio-h` is a real product she asked for: Wallbed King Studio MORPHY, sideways fold, 135 x 190, black. Its sizes (2000 wide, 1385 tall, 400 deep closed, 1500 out open) and price (£1,299) are the maker's stated figures, read from the product page's own data, not guesses. That is why this one catalogue item carries a `price` and a `source` link, unlike the generic pieces, which still have no built-in prices.
- It deliberately has no exact "wall bed" alias, so the generic Murphy bed stays the first hit for that search.
## Floor textures and ground contrast (2026-12-09)
- **Why:** a plain light-grey floor (painted concrete) was a flat colour in 3D, close to the pale background, so it read as "no floor".
- **Every floor except timber has a colour map and a height (bump) map**, made in code from seeded noise (`src/view3d/floorFinishData.ts`): painted concrete (soft clouds, trowel sweeps, grain), carpet (pile and clumps), tile (grout and a tone per tile), cork (granules), sisal (basket weave), rubber (studs), pattern tile (grout bump). No image files, so nothing to ship or license, and a 512 px square per finish keeps it light on an iPad.
- **Real size first:** grey tile is 600 x 600 and white tile 300 x 300 (one picture is 1.2 m, 2 x 2 or 4 x 4 tiles); grout is about 7 mm. Wall tile keeps its old drawing.
- **One drawing for 3D and swatches:** `drawFinish` calls the same generator; the thumbnail is the 512 px picture shrunk to 96 px.
- **Ground:** the overview background went from warm `#ece8e1` to a cooler mid-light `#c8d0d7`, and the contact shadow got a tight, darker halo, so white and oatmeal floors and white walls stand apart from it. A separate shadow where floors meet walls was left out: the ambient occlusion setting already darkens those corners.
- **Test:** `floorFinishData.test.ts` fails if a non-wood floor is a flat colour (no bump map, or no variation in colour or height).

## Phone viewer (2026-12-13)
- **Why:** on a phone the planner was unusable (cramped top bar, 3D squeezed to a strip beside the panel). A phone is for looking, not editing.
- **Rule:** one definition in `src/ui/phoneMode.ts`: up to 640 px wide, or a touch screen turned sideways (under 500 px high, under 940 wide). iPads and desktops are untouched. `App` swaps to `PhoneApp` (`src/ui/phone/`), which mounts no editing UI at all (no modes, undo, Ask bar, Checks, Budget, inspector, tour). It keeps only Settings, Unlock and Measure on site, because measuring on site is a real phone job.
- **Viewer:** full-screen 3D (100dvh, safe-area insets, edge to edge). Top: flat name and one floor picker. Bottom dock: Overview / Walk, room chips (jump to the room's "From the doorway" view), and a "Views" sheet (three views, save photos, "To edit, open this on an iPad or laptop."). The sheet is closed by default.
- **Walk stays** on phone: it already had a thumb joystick and look pad; the sticks sit above the dock. Fast quality is always chosen on a phone (`classifyDevice`).
- **Left out:** a read-only 2D plan toggle. The room chips and Views cover the same need.

## Warren sofa bed replaces the caravan couch (Dec 2026)
- Added `sofa-bed-warren` (Rowen & Wren Warren loose cover sofa bed, natural linen) to the Sit list with the maker's stated sizes: 180 × 96 × 82 cm, seat 52 cm, 225 cm long opened as a bed, mattress 132 × 182 cm, £3,848.
- It has "As a sofa" / "As a bed" states; opened, the back stays against the wall and the mattress runs 225 cm out.
- The old caravan couch was a piece she made herself, stored in her plan (`catalogueOverrides`) in her browser, not in the code. It's removed there with the × next to it in Furniture (this also removes placed copies).

## Layout ideas (2026-12-19)

- Ideas are ordinary layouts, built from the floor's *current* main layout by pure generators (`src/model/variants/`). They find walls by position; if a wall is missing (the plan changed) that step is skipped and a plan note says so.
- Only structure (chimney breasts and the like) is carried over; furniture is re-placed per idea so each one reads as a proposal, not a copy with bits moved.
- Each idea carries plan notes: the idea, hedged caveats (structural opening, building control, party wall), rough £ ranges. These are prompts for a chat with a builder, not advice.
- Wall beds: the Warren sofa bed and the wall beds need their whole deploy zone clear (the `murphy-deploy` rule is an error), so no coffee tables or chairs in front of them.
- The rules engine treats sliding, pocket and bifold doors as non-swinging (door-swing ignores them). Remaining warnings (tight small bathrooms, structural-opening notes, eaves cupboards) are expected and left visible.
- Adding is idempotent by layout name ("Idea · …"), is one undo step, and never changes the active layout. The first-run seed does not include them.
- Ground floor skipped: the hall is about 0.8 m wide and the stair fills it. No change to `types.ts`.
- `bed-murphy-desk` (wall bed with fold-out desk) is a description-based guess at size, not a real product.
- **Design review (2026-12-19).** Concepts are written first (`docs/variants/concepts.md`) and the generators match them. Each idea is a scheme: per-room floor, wall, ceiling and woodwork plus tinted soft furnishings, so it reads as a designed proposal. A toilet needs 650 mm of pan and 600 mm clear in front, so the cupboard (0.99 m deep) only takes one if the partition moves 300 mm or the front is the open bathroom; that is why the closet idea moved the wall and was renamed (old and new both appear for anyone who added the old one). Kitchen and living ideas place furniture to real clearances (about 1.1 m cooking aisle, 75 cm from island to table, sofa within 2 m of the TV, hall door swing and sofa-bed zone kept clear). Remaining rule warnings in 2.8 m kitchens and 2 m bathrooms are left visible. Pictures: plan, eye level inside the key room (orbit camera placed at 1.55 m), and an overview with the other floors on their main layouts.
## Door styles and glass walls (Dec 2026)
- **Data:** `Opening.style` (hinged, sliding, pocket, bifold; missing = hinged) and `Opening.glazed` for doors, `Wall.infill` (`glassBlock`, `glazedScreen`; missing = solid) for walls. All optional, so old plans load unchanged. The panel says "How it opens" (Hinged, Sliding, Pocket, Folding), "Glass door", and "Wall type" (Solid, Glass bricks, Glass screen).
- **One layout for 2D and 3D:** `doorLayout` gives each leaf in the wall's own frame (along, across). Sliding leaves stand just off the wall face on a top track (two leaves above 1400 mm wide, on two tracks), shown about half open. A pocket leaf is mostly inside the wall with a short edge showing. A folding door stacks its panels at the hinge-side jamb. Hinged doors still use the old swing code.
- **Rules:** a sliding or pocket door has no swing area, so furniture may stand in front of it. A folding door keeps a 250 mm strip at its folded side clear. (The swing area also feeds Furnish this room.)
- **Glass bricks:** one translucent slab over the whole thickness, in the glass depth layer, no shadow (light passes), a procedural 190 mm block texture (`glassData.ts`) with an alpha map so the joints are solid and the glass about half clear. It carries no wall paint or skirting.
- **Glazed screen:** a pane and steel bars per cell (bays about 600 mm wide, panes about 700 mm high to a transom at 2100 mm, a fanlight above). Cells inside an opening are left out, so doors and windows in a screen wall work; the glass above a door stays. Steel uses the door depth layer, glass the glass layer, so the order in `depthOrder.ts` is unchanged.
- **Glass door leaf:** black steel frame, a clear pane with a slight blue-green tint, glazing bars (`leafParts`). Not simplified in the Fast tier yet: the extra geometry is a few boxes per door.
- **Known gaps:** glass walls cannot be picked by clicking the glass in 3D (select them in the plan); a sliding leaf next to a wall end is nudged to stay on the wall; no sound or heat figures for glass walls.

## Loft measured, header fit, owners' kit (2026-12-20)
- **Loft from the floor plan.** The loft is drawn from the agent's floor plan, scaled against the labelled second floor, and every figure is marked "Estimated from the agent's floor plan. Measure." Party walls stay on the floors' lines (inside 4.52 m, the plan said about 4.40 m) so the stair lines up over the bedroom 1 cupboard. Room 3.10 m deep (y 1580 to 4680), highest ceiling 2.05 m (owner: 2.0 to 2.1 m), roof knee wall guessed at 1.0 m, two chimney breasts 40 cm deep on the left wall (back one 80 cm wide, front one 60 cm wide), a 1.4 × 2.4 m stair box in the right-hand front corner with a door in its left partition near the back, and a roof window (about 1.35 × 0.85 m) as a marker only (no roof-window piece exists). The rest of the house depth is eaves and roof void and is not drawn. The loft's use is unchanged.
- **Seed updates for saved plans (new).** Nothing updated saved plans before. `Project.seedRevision` records what a plan has taken (`SEED_REVISION` in `seed.ts`). `refreshSeed` (`seedRefresh.ts`, run in `loadForBoot`, never in the public build) does two things for the owners' plan only. If the saved loft is exactly the old starting loft (compared by content, ids ignored, against `seedLoftV1.ts`), it is replaced by the measured one with the same id. If she has changed it at all, or made layouts of it, her loft is untouched and the measured one is added as an extra layout "Loft · estimated from the floor plan" (`addLevelAsOption` in `schemes.ts`; the showing layout does not change). Either way the revision is stamped, so a deleted extra layout does not come back. A toast says which happened. The refreshed plan is saved at the next edit.
- **Header.** A floor tab used to carry its full layout name and could push "More floors" under the Ask bar. Tabs now shorten the layout name with an ellipsis first, then the floor name, and the tab's tooltip shows the full name. The phone header's floor button got the same tooltip. `e2e/header-fit.spec.ts` checks the bar's pieces never overlap or leave the window at 1440, 1280, 1180, 1024 and 820 wide and on a phone.
- **Owners' kit (category "Sound and screens").** KEF Q1 speaker, speaker stand, Cambridge Audio SX-120, LG C9 55" (on its stand, and wall-mounted), Marantz Model M1, turntable, Hisense M2 Pro, and a 100" 16:9 screen. Sizes are the ones the owners gave, so each carries a "check it against yours" note and is placed as estimated. The sofa-to-TV rule now measures to the LG C9 pieces too. The projector and the screen both show a 2.66 m front clearance: 100" is 2214 mm wide times a 1.2 : 1 throw. Nothing checks that the two face each other; the picture shows the distance.
- **Studio MORPHY upright (vertical) wall bed.** Read from the maker's page: 135 × 190, black, frame 1450 wide, 1935 tall, 400 out closed, 2050 out when down, bed base 204 mm off the floor, £1299. Same folded and deployed states as the sideways one. Choosing vertical or horizontal is left to the layout work: the upright one needs 2.05 m in front but only 1.45 m of wall.
- The layout-idea tests for the loft (`variants.test.ts`) were written against the old loft outline; the ideas are being reworked elsewhere, so those cases fail until that lands.
- **Owner's measurements (seed revision 3).** First floor ceiling 2.6 m and reception chimney breast y 4520 to 5800 (alcoves about 1.10 m, owner unsure); half-landing utility cupboard 1.10 m wide (left wall and its door now at x 3370; its 2.20 m ceiling is a marker only, there is no per-room ceiling height); second floor landing wall at x 2770 (door kept, stairs still fit), bedroom 2 breast y 1000 to 2350 (32 cm deep, confirmed), bedroom 1 breast y 4380 to 6020 (alcoves about 0.93 m, owner unsure). Markers say "measured by owner" where they measured and keep "Measure" where they were unsure. Bath taps and shower are at the bottom-right of the bathroom near (4400, -1400): noted in a seed comment; the bathroom itself is unchanged. The seed builders take `measured` (false gives the older floor) so saved floors can be compared against the old shape. A saved floor she has not touched is replaced in place (the floor-plan picture underneath is kept); a floor she has edited, or has layouts of, gets an extra layout "<Floor> · measured" instead.

## Layout ideas: architect pass (2026-12-20)

- **Four layouts replace the thirteen** ("too messy, start with less"): first floor *Open plan, glass-brick corner* and *Arched opening, lighter works*; half-landing *Guest WC, shower room, laundry*; second floor *Wall bed, wardrobes, stair storage*. No loft idea. Names start "Architect · ". The reasoning, costs and fire strategy are in `docs/variants/architect-brief.md` (which replaces `concepts.md`).
- **Menu action replaces.** "Add Claude's layout ideas" first removes every layout whose name starts "Idea · " (any earlier run), sends a floor that showed one back to its main layout, re-points stairs, then adds the new set, all as one undo step. Layouts she made or renamed are not touched; the last layout of a floor is never removed. Toast: "Replaced N older ideas with M layout ideas." (or "Added M…").
- **Stair wall stays, as fire-rated glass blocks.** The second floor is over 4.5 m up, so the stair is the escape route and stays a protected enclosure. Taking the wall out is not assumed: the partition goes (load-bearing, steel beam), but the kitchen / stair-hall wall keeps its line, with EI30 glass blocks from y 1450 to the partition line and round the stub; the kitchen door is closed so the reception door is the one FD30S door. Fallback: water mist or sprinklers. Building Control must confirm everything here; the plan states what.
- **Kitchen:** one run on the back wall, sink kept under the window (waste stays), hob moved to the back wall, tall column for the fridge. A one-wall run was chosen because every L-shaped try tripped the kitchen aisle rule at the corner.
- **Guest WC:** back wall of the utility cupboard moves 300 mm north so the pan has 600 mm in front; the landing door stays, widened to 700 mm as a folding pair (a hinged leaf swept the pan; the rules engine flagged it as an error). Laundry in the bathroom where the old WC stood (waste there), not in the WC. Shower stays in the bottom-right corner where the bath taps are.
- **Wall bed vertical**, on the guest room's right-hand wall: its down strip leaves the window end for a desk and the door end free; horizontal cuts the narrow room across. Drawn as `bed-murphy-studio-v` (1.45 m wide, 2.05 m out); falls back to a stand-in only if the catalogue lacks it.
- **Wardrobes in the 32 cm alcoves** stand 450 mm deep (rail turned front-to-back); Bedroom 1 gets 600 mm ones.
- **Follows the plan.** The builders read the cupboard wall, the guest room wall and the breast ranges from the level, so they fit the owners' measurements (cupboard 1.10 m, landing wall x 2770, breasts y 1000–2350 and 4380–6020) once the seed has them.
- **Reusable bases.** `firstFloorBase(main, 'open' | 'arch')`, `halfLandingBase`, `secondFloorBase` return the builder before `finish()` so the interior pass adds furniture on top.
- **Warnings left:** *structural-opening* (widened WC door; stair cupboard door; arched opening) is true and explained in the brief; the rest are tips.

## Layout ideas: interior pass (2026-12-20)

Seven layouts now: first floor *Interior · Japandi minimal*, *Interior · Dining in the living room*, *Interior · Dining in the kitchen* (all on the architect's open plan, which is no longer a layout of its own, but `firstFloorBase(main, 'open')` is still the base) and *Architect · Arched opening, lighter works* (kept as the fallback, now dressed); half-landing *Interior · Shower room and guest WC, finished*; second floor *Interior · Guest study, bedroom 1, stair storage*; loft *Interior · Loft TV snug*. The half-landing and second floor are the architect's walls, door and fixtures, finished in place. The reasoning, the AV distances and the weak points are in `docs/variants/interior-brief.md`.

- **Screen on the chimney breast, projector hung from the ceiling.** The M2 Pro throws 1.2 : 1, so a 100 inch picture needs 2.66 m. Behind the sofa (4.1 m from the breast) it would be a 150 inch picture; so the lens is 2.66 m from the screen, about 0.5 m in front of the sofa's front edge, hung 2.25 m up. TV in the attic, projector in the living room stay as the owners asked; no compelling reason to swap.
- **One music wall for every first-floor scheme.** The west wall: a 2 x 1 USM (Marantz, turntable, the left KEF) and a 1 x 1 USM (the right KEF) in the two alcoves, the sub in the front corner, 0.78 m plinths put the tweeters at 0.99 m. The speakers are 2.09 m apart and the sofa 3.4 m away: a 34 degree triangle, not the 60 degree equilateral, because the Warren must unfold into the room.
- **The Warren sofa bed fixes the living end.** It unfolds 2.25 m, so the rule "Room to fold down" (an error) keeps 1.4 m in front of it clear: no coffee table, and the dining group in scheme 2 stops 1.4 m short of it. The reception door's swing (0.75 m from y 3790) pushes the sofa to y 4650, 0.34 m south of the speakers' midline.
- **`PlacedItem.params.lift` (mm)** raises a piece off the floor: `itemParts` adds it to every part, so 3D, heights and the floor-obstacle test follow. Used for the KEFs, Marantz and turntable on the USM, the screen, the ceiling projector and the TV on its unit. `Builder.usm(side, face, along, cols, rows)` places a whole USM unit (750 x 750 x 370 per module, 30 mm feet).
- **New finishes:** wall *Beige stacked tile* (`wall-tile-beige-stacked`), floors *Even pale oak* and *Even pine boards* (`Finish.even`: one tone per board, so a picture is not noisy). Towel rail, walk-in shower and vanity use the brass material. The 100 inch screen's frame is 6 mm thinner than its picture (they were coplanar and flickered).
- **Not modelled, in the brief only:** the fluted vanity front, the tiled niche, the panelling of the stair cupboard leaves, the screen's ceiling case, the projector bracket.
- **Warnings left on purpose:** *dining table to USM 600 mm* (scheme 2: the bench side), *dining table to wall 435 mm* (scheme 3: the bench fills it), *sofa to TV 1.66 m* (loft: the stair door's swing), plus the architect's *structural opening* reminders and tips. No error-level finding on any layout (checked in `variants.test.ts`).
- **Pictures** are eye level (1.45 to 1.65 m) from `e2e/layout-ideas.spec.ts`; the bedroom 1 storage picture, which was mostly walls, is retaken from the far corner. `index.json` now has `concept`, `palette`, `items` and `takes` per layout.

## Arched openings (2026-12-20)

The owners like wide arched openings between rooms, so any opening can now have a curved head.

- **Model.** `Opening.head?: 'square' | 'arch' | 'segmental'` (missing = square). `height` stays the **crown** (top of the curve); the springing is `sill + height − rise`. Old files are unchanged.
- **Rise** (`src/geometry/openingHead.ts`, `headRise`). Round arch: half the width (a semicircle), or half an ellipse when that would drop the springing below 2.0 m. Shallow arch: an eighth of the width, same cap. Where the cap leaves almost nothing (a door, or a window head under 2.2 m) the cap is dropped and the curve may use up to 40% of the opening's height, so an arched 800 mm door still gets a real curve. Under 40 mm of rise the head stays square.
- **3D** (`wallProfile.ts`, `sceneBuild.ts`). The hole in each wall slab follows the curve, so the soffit and reveals come from the extrusion itself. Arched doors: the leaf stops at the springing, a fanlight of glass fills the curve, the architrave follows it (legs plus a curved band). Arched windows: glass, frame and one transom follow the curve. Cased openings have no surround, so none is added. An opening clipped by a wall end, or squashed by a sloped ceiling in the loft, falls back to square.
- **2D plan.** A dashed line along the middle of the wall across the opening, with a short tick at the crown (the usual way of showing a head above the cut).
- **Panel.** "Top shape": Square / Arch / Shallow arch, with a line saying where the curve starts.
- **Used in** *Architect · Arched opening, lighter works*: the 1.7 m opening is now 2.35 m to the crown with a round arch (springing at 2.0 m). **Not used in the open plan:** the partition is removed there, so there is no opening to arch; the beam is not drawn, and the brief's "shallow plaster arch under the beam" stays a note.
- Pictures: `docs/render/arch-*.png`, from `e2e/arch.spec.ts`.

## Loft: the real roof and the media room (2026-12-20)

- **Roof shape from the owner's photo.** Dual pitch, ridge along x (gable to gable, the party walls), slopes falling to the front and the back. Knee walls 0.5 m (was a guessed 1.0 m), 47 degrees (was a guessed 35), ridge 2.05 m: the slopes meet after 1.445 m of the 1.55 m half-depth, leaving a 0.21 m flat ridge, as in the photo. Standing height (1.9 m or more) is a strip **0.49 m deep** (y 2885 to 3375). The room stays 4.4 x 3.1 m with the two chimney breasts and the stair box. The roof window is a pin on the back slope (not drawn) and the electric panel heater from the photo is a pin on the back knee wall (not an item: a radiator item would put the loft in the Budget panel and break that test). `LOFT_KNEE` and `LOFT_PITCH` in `seed.ts` are the one place the roof is set; `loftHeightAt` in `variants/loft.ts` follows them.
- **Saved plans.** `SEED_REVISION` is 4. `seedLoftV2.ts` keeps the revision 2 and 3 loft (1.0 m, 35 degrees); `seedRefresh` replaces a loft that is still exactly revision 1 or 2/3 in place, and an edited loft stays with a new layout "Loft · roof shape from photo" beside it. `LOFT_ESTIMATE_LAYOUT` is gone (renamed `LOFT_ROOF_LAYOUT`). `repairProject` now drops a damaged `Room.slopes` instead of letting the 3D build crash (a random-damage test hit it once the seed changed).
- **New pieces.** `sofa-togo-2` "Togo 2-seater (Ligne Roset)" (about 1740 x 1020 x 700, seat 400, stepped slabs for the rolls, size typical/approximate); `stand-pedestal-bendy-low` and `tv-lg-c9-pedestal` (Pedestal Bendy Low, charcoal: 800 x 500 x 760 from the maker, sizeConfidence 'stated' with the product URL; the LG hangs on its rails, lower edge 0.40 m, centre 0.77 m). `tv-lg-c9-pedestal` joins the "Sofa to TV" rule's list.
- **Media room replaces the TV snug.** TV on the gable between the breasts, Togo facing it along the ridge, back to the stair box, rug, pouf, floor lamp in the full-height strip, one 2 x 1 USM 0.33 m off the back knee wall (a 0.75 m box against a 0.5 m knee wall would hit the roof). Chosen over TV-on-the-stair-wall because the panel (1.23 m) would touch the front slope past the door, and over seating across the room because the Togo's long side belongs under the ridge.
- **Viewing distance, honestly.** About 1.6 m eye to screen, under the 2.0 to 2.5 m asked for. The stair door's 0.75 m swing stops the Togo at x 2250; a sliding door would still leave the Togo blocking the doorway, so only a rearranged stair box gets 2.2 m. The two warnings left on the plan (*Togo to TV 1.49 m* and a walkway of 740 mm against 750 mm) say this.
- **Pictures.** `IDEAS_FLOOR=loft` in the environment makes `e2e/layout-ideas.spec.ts` take the pictures of that floor only (and leaves `index.json` alone, which was patched by hand for the loft).

## Layout ideas: interior polish (2026-12-20)

- **Clay, not orange.** The living-end walls of *Dining in the living room* are #b98170, sampled by eye from the Ridge Road photographs (their terracotta reads as a muted clay pink once lit); the palette entry "Terracotta" (#b5593f) is untouched. The kilim, chair and rug accents were softened to match.
- **Wall bed with its desk on the front.** The guest room uses `bed-murphy-desk` (oak, panelled, desk down at 750 mm, 1650 w x 800 d with the desk down, 2150 out when the bed is down) instead of the owners' black Studio MORPHY, which reads as a black slab and has no desk. The MORPHY stays in the catalogue and swaps in on the same wall (compared in the interior brief). The desk chair parks at the window because the chair would otherwise sit in the bed's footprint (the rule would, rightly, fail).
- **Details as geometry, cheaply.** The vanity gets 19 fluted slats; the shower niche is a wall item (`shower-niche`, a brass-framed inlay and a ledge) because the planner cannot cut a wall recess. The stair cupboard's bifold (drawn at 68 degrees, so it read as an open doorway) is replaced by a cased opening 1.8 m high plus `understairs-doors`, a closed pair of panelled leaves; the raked panel top is a stepped line because parts are axis-aligned boxes.
- **Open wardrobe (owners' later request).** A rail and shelf (`hanging-rail`, short-hang clothes so nothing hangs below 0.9 m and the piece is not a floor obstacle) over a fluted `drawer-bench`, on bedroom 1's east wall south of the stair cupboard, in the cupboard's warm white. It adds to the alcove wardrobes. The north wall has the bedroom door and the ground in front of the cupboard doors must stay clear, so it starts 570 mm south of them.
- **Carpet in both bedrooms** (`floor-carpet-oatmeal`, already a finish): cheaper than boards, and the lease asks for it. Rugs are dropped from those rooms.
- **Alcove joinery (owners' later request).** `alcove-unit-books`, `alcove-unit-coffee`, `alcove-unit-drinks` (cupboards 450 deep, top 900, shelves 300 deep, 2.6 m high, books/cups/bottles drawn on the shelves), `espresso-gaggia-e24` and `grinder-eureka-mignon` (approximate sizes, same note as the AV kit). They replace the USM plinths in both living-end alcoves of the three first-floor schemes (the arched fallback keeps its USM). The speakers moved to the outer ends of the cupboard tops (3.25 m apart, about 46 degrees from the sofa, tweeters at 1.1 m, 50 mm of air behind); the screen's lower edge rose from 1.12 to 1.26 m to clear them. The kitchen-end breast has only one free alcove (the kitchen run fills the north one), so the coffee bar is the south alcove and the drinks bar is built on the breast's face. The USM became a 1 x 1 console against the front wall (under the screen it clashed with the dining benches in scheme 2). The Japandi table moved 0.3 m east for the drinks bar; one extra distance warning (round table to the glass wall, 485 mm) is accepted.
- **Half-landing, owner's review.** Bathroom door: sliding (drawn as one sliding leaf with reeded glass, a marker says it is a telescopic two-leaf door) at the west end of the landing wall, parking east, because the wall inside is only 1.05 m and a hinged or single sliding leaf cannot fit. Layout: XL vanity (1.2 x 0.5) on the left wall from the window corner, laundry (washer-dryer facing west in a flush cupboard) in the top-right corner on the shower's wet wall, towel rail on the window wall, old basin and tall cupboard removed. Guest WC: pan unchanged (north wall, facing south), plus a small hand basin (`basin-cloakroom`, 400 x 220) on the east wall; the alternative of a short pan on the east wall is in the brief.
- **Eighth layout: Bedroom 1, bed on the chimney wall.** `secondFloorFinished(main, 'king')`: same guest room; bedroom 1 gets a king (1.6 x 2.15 with frame) with its head on the breast, a single USM in each alcove as bedsides (the alcove wardrobes go), an open rail over a fluted drawer bench on the east wall (1.3 m, stopping short of the front-right window), and `curtain-linen-track` (ceiling-mounted, so not a floor obstacle) drawn open. The chest of drawers is dropped to keep a 1.2 m walkway south of the bed. Thoughts and trade-offs are in the interior brief.
- The loft was rebuilt in a separate pass (see above); this pass did not touch it.


## First floor: the reception door as a hidden flush fire door

The reception door moves to the east end of the stair-hall wall (x 3830 to 4580, 2400 high, hinged on the east side) in every first-floor plan, so the wall reads as one clean plane from the glass corner. It stays an FD30S self-closing fire door because it protects the escape stair; a fire-rated slider was considered and not proposed (about £3-5k+, Building Control to accept). "Concealed frame" and "painted to match" are in the marker only, because the model draws a leaf in the room's woodwork colour; a reeded vision panel is not drawn either.

## First floor: the kitchen is kept as today (2026-12-20)

The owner asked for the existing kitchen layout to stay in every first-floor idea: an L, the sink under the window on the back wall, the hob and the fridge-freezer on the right-hand (east) wall, the fridge next to the kitchen door. It saves plumbing, gas and electrics and costs less. The fridge does not fit on the west wall (chimney breast).

- `kitchenRun` (`src/model/variants/first.ts`): north run = base, sink (x 600 to 1500, unchanged), dishwasher, corner unit; east run on the inner face x 2810 = 300 of worktop, hob (y 900 to 1500), 450 of worktop, fridge-freezer (y 1950 to 2550, just north of the door, which is at y 2550 to 3300).
- Glass blocks now start where the east run ends: `FIRST.glassWall.y0` 1450 to 2550, so nothing sits behind the hob or the fridge. The kitchen door is still closed in the open plan and its opening is glass; the arch fallback keeps the door.
- `FIRST.nook` shrinks to y 2550 to 3320. Tables moved south of the fridge: the Japandi round table (1750, 3150), the dining-in-kitchen table (centre 1700, 3050) and both benches (a shorter bench at the glass wall).
- Warnings left on purpose: hob to fridge is 1.05 m (the fridge must stay by the door) and 300 mm of worktop at the corner side of the hob. No error-level findings. A test checks the hob and the fridge sit against x 2810 and the sink is on the north wall in all four ideas.

## Copy and paste furniture between layouts and floors

- One app-level clipboard in the store (`clipboard`, `src/model/clipboard.ts`). It is not saved and not part of undo, so it survives switching layouts but not a reload.
- Items only (no walls, doors or rooms). Pieces keep params, finish, tint, lift, rotation, locked and price; ids are fresh on every paste. A group is kept (new group id) only when all its members were copied.
- Paste goes into the current layout or floor at the same plan position when the copied pieces' middle is inside one of that floor's rooms (or inside its wall bounding box when no room is closed yet); otherwise the middle of the view. A wall-hung piece keeps its wall only if it did not move and the wall exists there. One undo step "Paste N pieces"; the pasted pieces are selected.
- The toast names the source when it was another layout: "from Idea · Interior · Japandi minimal", or "First floor · Layout B" across floors.
- Selection bar: "Copy" is now the clipboard copy and the old duplicate button is "Duplicate". Touch has a "Paste N pieces" button on the plan while something is copied; the context menu has Paste on empty floor and on a room.
- Shortcuts follow `useShortcuts` (App.tsx): ignored while typing, and Ctrl/⌘ C leaves a selection of page text alone.

## Renaming layouts

- "Rename" is always in the layout pill menu, also for a floor with one layout (renaming gives it a layout name; the floor then shows it in its tab). Double-click or double-tap the name in the pill also renames.
- The box saves on Enter (the iPad "Done" key sends Enter, `enterKeyHint="done"`), on blur, and when the menu closes under a tap; Esc cancels. Names are trimmed, up to 60 characters; an empty name keeps the old one.

## Drawing comments for Claude

- Markup lives on the layout (`Level.markup`: `strokes` and numbered `notes`), so it is saved with the plan, undoable (one step per stroke, comment or edit) and carried by "Try an alternative". It is separate from the engineer's `Level.notes` (those are for the print pack). Copy/paste of furniture does not carry it.
- Strokes are stored in plan mm (so they stay put when panning or zooming), with the pen width in mm at the zoom she drew at. Pins keep a fixed size on screen. Comment numbers are max + 1 per layout and are not renumbered when one is deleted, so "comment 3" keeps meaning the same thing in a chat.
- Markup mode puts a clear sheet over the plan (`MarkupOverlay`) that takes every pointer, rather than adding cases to the normal plan handlers. That is what keeps walls and furniture safe. It has its own pan and pinch, the same maths as the plan. A pencil (`pointerType 'pen'`) always draws; after a pencil has been seen, a single finger pans, and a touch while the pencil is down is ignored as a palm. Mode state (`useMarkup`) is not saved; only "Show markup" is remembered per browser.
- "Send to Claude" never sends anything. The picture is `renderLevelImage` with `markup: true`, fitted to the floor (and the marks); the text is `buildMarkupText` (room by room detection, nearest piece or door within 600 mm). iPad and iPhone use `navigator.share({ files })` from a button tap (the share sheet needs a fresh tap, so the dialog opens first); other browsers copy the picture and text to the clipboard or download the picture. No email address is involved.
- M toggles Markup. In Markup, other plan keys (Delete, R, W, V) do nothing; Esc closes a box, then leaves the mode.
