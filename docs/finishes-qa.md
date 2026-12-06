# Finishes and 3D flicker: QA findings (2026-12-06)

What was checked, what was broken, what was fixed. Tests named in brackets.

## 1. "Apply to all floors" seemed to reset instead of apply

**Root cause.** There was no "copy this floor to every room" action. The only "All floors" button
(Finishes panel, Colour schemes) re-applies a *saved scheme*, which is a snapshot of every room's finishes
by room name. So after she changed a floor and pressed "All floors", the old snapshot was put back over her
change: it looked like a reset. The button also skipped rooms whose name was not in the scheme, and a field
the scheme left out was cleared.

**Fix.**
- New buttons on the Floor tab (Furnish & finish room details and the 3D Finishes panel, same component):
  **"Use this floor in every room on this floor"** and **"Use this floor in the whole flat"**. They copy the
  chosen room's floor finish, laying pattern and direction (`src/model/floorCopy.ts`, `view3d/FloorCopy.tsx`).
  Walls, ceilings and woodwork are not touched. One undo step, plus an Undo button in the toast that says how
  many rooms changed. The default finish of a room (for example the bathroom's tiles) is written out
  explicitly, so the copy never depends on room names. A non-wood floor drops the pattern and direction.
- The scheme buttons say what they do ("Use these finishes on this floor, in rooms with the same names"), the
  panel note says a scheme is a snapshot that replaces later changes, and the toast says how many rooms matched.
- Colour schemes can now be **renamed** (they could only be saved, applied and deleted).
  [`floorCopy.test.ts`, `e2e/finishes-qa.spec.ts`]

## 2. Other finish bugs found and fixed

| Area | Problem | Fix |
| --- | --- | --- |
| Ask bar "change the floor to walnut" | Switching from one wood floor to another wiped her pattern and direction | Only a non-wood floor drops them (`commandApply.ts`) [`commands.test.ts`] |
| Colours from a photo | Same wipe on wood-to-wood | Same rule in `applyMood` |
| Item colour | A sofa, rug or armchair had no colour control at all (the picker needed painted or wooden parts), and a fabric colour set by a photo could not be seen or removed | Items with upholstery or rug parts get a **Fabric colour** picker (`tint`), "As made" clears it; painted parts keep **Colour** (`finish`) [`e2e/finishes-qa.spec.ts`] |
| Doorways | A room's floor stops at its wall faces, so every doorway had a see-through 100 mm gap | A strip of floor in each doorway, in the finish of the room on the wall's left (`flatGeometry.thresholdFloors`) [`sceneBuild.test.ts`] |

Checked and found working: floor finish, pattern and angle (3D, budget, look-book); wall paint per room and
per face; ceiling colour; woodwork (skirting, door leaves, frames); schemes save, apply, delete and undo;
Colours from a photo (preview is one undo step, Keep and Cancel, Before/After are undo/redo); item tint in 2D
and 3D agree (`partColor` and `partMaterialKey` use the same rule); layouts A and B keep their own finishes
(`cloneLevel` copies them, edits go to the layout she is on); everything goes through `editLevel`/`commit`, so
every change undoes and is saved; reload keeps finishes; look-book and print pack read the same room fields.

Known gaps left as they were: schemes do not include single-face wall paint (documented in the panel);
"Apply to all floors" for schemes matches by room name only; 2D plan does not draw floor colours.

## 3. Flicker (z-fighting) in 3D

Method: `src/view3d/coplanar.ts` finds triangles that share a plane, face the same way and overlap, from
different materials with the same depth offset. `scripts/flicker-probe.mjs` renders in Playwright Chromium
(software WebGL, scale factor 1), nudges the camera 4 mm and diffs the two pictures. The seed flat and a
stress room (free-standing cubicle with its own floor, door, window, three stacked rugs, pieces against walls)
are in `coplanar.test.ts`.

**Found.**
1. **Walls overlapping at corners and joints.** Walls are extended by half a thickness so corners close, so
   two walls overlap where they meet and some of their faces and tops are the same plane. When the two sides
   have different paints (tile white and wall white on the half-landing) they fought. Fixed: each wall colour
   has its own depth layer.
2. **Window and door frames, glass, door leaves and stairs** shared planes (frame top and glass top, frame and
   leaf, frame and the first stair step). Fixed with an explicit layer order (`depthOrder.ts`).
3. **The old polygon offset made things worse.** It used a slope factor, which pulls a grazing surface a long
   way forward: parts of the stair showed through the wall in front of them. Now units only, in steps of 4 so
   interpolation noise cannot undo them.
4. **Near and far planes** were 0.05 and 300 (depth precision about 6000:1). Now 0.1 and 120 in walk and
   stills, and in the overview the near plane follows the distance (distance/50, at most 1 m) and far is
   4x the distance (`DepthRange.tsx`): about 20 times more precision at the usual 15 m. A logarithmic depth
   buffer was rejected: it ignores polygon offset, which would undo the fixes above, and disables early depth
   testing.
5. **Rugs** stacked on rugs (all 10 mm thick, tops in one plane): each rug is lifted 10 mm per bigger rug under
   it (`rugStack.ts`).
6. **Free-standing closed loops** (a cubicle drawn inside a room) left their floor and ceiling coplanar with the
   surrounding room's: the outer floor now has a hole for it.
7. **Sun-hours heatmap** (12 mm above the floor, no offset) fought with rugs (10 mm) at distance: now 14 mm with
   its own layer above every piece. The selected-wall highlight has the top layer too.

Checked and fine: floors against ceilings of the floor below (floor thickness 250 mm, and opposite faces anyway),
skirting against walls (back face opposite, culled), floor patterns (same mesh, UV only), ceilings against
slopes (meet along an edge), the soft ground (30 mm below, no depth write), furniture flush against walls (a
piece wins, opposite faces otherwise).

Not reproduced: the seed flat did not shimmer in software WebGL before or after (diff under 0.1 % of pixels in
every view), so the proof of the fixes is the audit test (it listed 10 overlapping pairs on the seed before) and
the stress pictures `docs/render/qa-stress-*.png`. Real GPUs with 16-bit depth are where it was seen.

## 4. Open wall loops

A loose wall end that is within 25 cm of another wall of the same set, would close a loop of at least 1 m² in
a place that has no floor, and belongs to a full-height wall of at least 30 cm, gets an amber ring and a dashed
line on the plan (Design and Survey) and the line "These walls don't meet yet, so this room has no floor. Drag
the loose end onto the corner." in the floor's details and the wall's details (`geometry/openEnds.ts`).
Not flagged: doorway-wide gaps, half-height walls, spurs in a room that already has a floor, separate sets of
walls. Zero hits on every floor of the seed. [`openEnds.test.ts`, `e2e/finishes-qa.spec.ts`]
