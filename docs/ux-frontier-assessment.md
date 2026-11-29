# Flat Planner: is it basic, or something more? (frontier UX assessment)

Assessed 2026-11-29 by walking the live app as the designer would, at 1440x900 and 1180x820 (screenshots in `docs/ux-frontier/`, named `NN-what-WIDTH.png`; a real iPad was not tested). No app code was changed.

## 1. Verdict

**Solid engine, basic experience. Not frontier.**

The depth underneath is well beyond "basic": 84 catalogue items, 23 UK layout rules with Fix buttons, real-sun daylight, wall profiles with openings, floor patterns, layouts (alternatives), versions, an engineer/landlord print pack, a command palette, optional Claude item descriptions. Few hobby tools have that. But the experience is organised around the data model, not around her goal ("make this flat lovely and check it is sensible"):

- **It is a CAD tool with a furniture library, not a design tool.** The first screen is a measuring tool (dashed "approx" chips, orange "?" pins, a "To measure on site" list, "Plan image / Set scale") because the flat is still being surveyed. For a designer who wants to design, most of that is noise (`02-trace-no-tour-1440.png`).
- **The 2D plan is the hero and the 3D room is an afterthought.** Nothing looks like a room until she is in 3D, and 3D shows grey boxes (`18-3d-furnished-1440.png`). Rayon, Planner 5D and Apple Freeform all give feedback that looks like the end result while you work.
- **Look and feel is "tidy dev tool".** White boxes with hairline borders and pill rows. 44 px hit targets everywhere (good for iPad), but nothing sets hierarchy: five equally weighted mode buttons, about a dozen equally weighted top-bar buttons, grey helper text everywhere. No imagery, no material photographs in the lists, no motion. Next to Linear/Figma (quiet chrome, content first) or Apple apps (one primary action per screen) it is busy and flat.
- **AI is bolted on, not woven in.** Claude shows up as a truncated "Add your Claude key in Settings..." note in the Furnish panel and a hidden "Ask for advice" toggle. Nothing in the main loop asks her what she wants.

Scores: functionality 8/10, discoverability 5, flow 4, visual craft 5, delight 3.

## 2. Journey walk-through (clicks and confusion)

| Journey | Clicks / time | What happened | Shots |
|---|---|---|---|
| First open | 0 clicks, but a tour card sits on the plan | Opens in **Trace** mode with a tour step "Set the scale" about importing a floorplan image. She has bought a flat, not asked to calibrate a scan. The tour teaches the tool, not her flat. | `01-first-open-1440.png`, `01-first-open-1180.png` |
| Open our flat | 0 | The seed flat loads on "First floor" (good). Five floor tabs; she has to guess what Half-landing and Loft hold. | `02-trace-no-tour-1440.png` |
| Understand the plan | n/a | Ghost text from the floorplan image ("Kitchen 10'9" x 9'2"") doubles under the live room label and collides with it. About 25 dashed "approx" chips and 5 orange "?" pins on the first screen. The plan fills only about 40% of the canvas (large empty margin) at both widths. The right panel is "First floor: floor name, ceiling height" plus a measuring to-do list: admin, not understanding. | `01-first-open-1440.png`, `16-room-selected-1440.png` |
| Furnish a living room | Sofa: 4 clicks (Furnish, search box, result, plan). Sofa + rug + table: about 10 clicks and 3 searches. | Four rows of category pills eat the left column so only **two results** are visible at a time. No "living room" starter, no suggestions, only tiny top-down blobs as thumbnails. After placing, the floating toolbar covers the room label. Rug and table are the same beige and it is hard to see what sits on what. The "Add your Claude key in Settings..." note is cut off mid-sentence and shown to everyone. | `05-furnish-search-sofa-1440.png`, `07-rug-table-placed-1440.png`, `08-sofa-selected-1440.png` |
| Try an alternative layout | 2 clicks, found only via a small "Layout Layout A" pill | Good idea, clearly explained ("Layout B is a copy of A"). But there is no side-by-side in the main view; comparison is a dropdown in the Print pack. | `09-layout-menu-1440.png`, `23-new-layout-1440.png` |
| Floor and wall finishes | 4+ clicks and a scroll, **only in 3D** | Select a room in the plan and Details shows sloped-ceiling controls, not finishes. Finishes live under 3D, after Daylight, the date picker and Sun hours; the only clue is the tip "Click a floor to choose its finish". The picker itself (swatches, patterns) is the best piece of UI in the app. | `16-room-selected-1440.png`, `19-3d-floor-click-1440.png`, `19b-3d-finish-panel-scrolled-1440.png` |
| 3D, walk, photo | 1 click to 3D, 1 to Walk, 1 for the photo | Default camera is a high oblique over the whole flat with cut-away walls, grey furniture and a hard shadow slab running off the model. Walk drops her with a wall filling the screen; the controls are in a toast. "Save a photo (PNG)" sits in the middle of the quality panel, with no framing help and no share. "Fast / Beautiful" is a developer choice. | `18-3d-1440.png`, `18-3d-furnished-1440.png`, `20-3d-walk-1440.png` |
| Budget and rules | Budget: 1 click on a bare "£" icon. Rules: Advice mode, 1 click | The Budget dialog says "Grand total: £7,557.97" while every item price is "not set" (decorating guesses are included silently), so the headline looks wrong. Advice's left panel is a 25-line list of rule names she cannot act on; the one finding is a long paragraph on the right. Rules only show after she switches mode, not while she places things. | `11-budget-1440.png`, `10-advice-1440.png` |
| Share or print | File > Print or save as PDF (2 clicks) | The pack is built for the engineer and landlord: "What we propose to change: No new openings have been drawn yet" and a blank "Prepared for" line. No link, no picture-and-finishes page for friends or family. | `22-print-pack-1440.png`, `13-file-menu-1440.png` |

## 3. Surface area (counted from the live app)

- **Top bar:** 18 controls on one screen: project name, 5 floor tabs, Search, Undo, the undo-history arrow, Redo, Versions, Budget (£), m and ft (2 buttons), Report a problem, Help (?), Settings, File menu. At 1180 wide it is still two rows with everything visible (`04-furnish-1180.png`); the "More" fold only applies at 1100 px and below.
- **Modes:** 5 (Trace, Openings, Furnish, Advice, 3D), plus Overview/Walk inside 3D.
- **Panels:** left tool panel (changes per mode), right Details panel (changes per selection), two collapse chevrons, the Layout pill, a floating selection toolbar, a tool hint bar, the floor tabs.
- **Dialogs and overlays:** Settings (on-site tools, API key, report email, 23 rules with 60+ editable numbers), Budget (3 tabs + 2 exports), Versions, Print pack (full page), Command palette, Shortcuts, Report a problem, Measure on site (wizard), Import a scan, Custom item, Tour, Recovered backups, Copy reminder, Unlock, Tab-ownership overlay. About 15 in all.
- **File menu:** 11 entries mixing save, export, tour, support, site survey and a red destructive "Start again".
- **Command palette:** 13 actions plus rooms and furniture search; opens from an unlabelled magnifier.

**Redundant**
- Three routes to the same thing: top-bar icon, File menu entry and palette (Versions, Budget, Print, Settings, Report).
- Undo, undo-history arrow, Redo, Versions and Layouts are five overlapping "go back / try something else" concepts.
- m/ft sits permanently in the top bar for a one-time choice.
- Measure on site and Import a scan appear in the File menu, Settings and the palette.

**Buried**
- Floor and wall finishes (in 3D, below Daylight and Sun hours).
- Layout alternatives (small pill, reads "Layout Layout A").
- Layout comparison (inside Print).
- The palette's ability to find furniture (an icon with no label).
- Photo (a button in the 3D side panel).
- Describe-an-item with Claude (key in Settings, plus a note she cannot read).

**Shown when not relevant**
- Plan image, scale, rotate and see-through on every Trace visit.
- "To measure on site" on the floor details.
- Sloped ceiling on every room (only the loft needs it).
- Cost, shop and link fields above the checks on every sofa.
- "What is checked": 25 rule names permanently in the Advice left panel.
- Sun hours, date and daylight timeline always open in 3D.

**Inconsistent patterns**
- Actions live in four places: the floating toolbar (Copy, Lock, Delete), the right panel (turn, size), the left panel and the palette.
- Dimension chips come in three styles: dashed orange (estimated), blue (live), white pills.
- Vocabulary: "Turned 0" vs rotate, "Layout" vs "option" vs "scheme" vs "colour scheme", "Details" vs "Layout check".
- The right "Details" panel changes meaning entirely between Trace (floor admin), Furnish (item properties) and 3D (finishes + sun).

## 4. Top 10 gaps, ranked by impact on her delight

1. **No "make a room look good" start.** Furnishing is 84 items, four pill rows and a two-row list. Evidence: `04-furnish-empty-1440.png`, `05-furnish-search-sofa-1440.png`. Fix: a visual browser (large thumbnails, 3 columns, categories in one dropdown) and one-click room starters ("Living room for 4.5 x 4 m": sofa, rug, table, TV unit, sized to the room and window). About 1 week.
2. **Finishes exist only in 3D, below Daylight.** Evidence: `16-room-selected-1440.png`, `19-3d-floor-click-1440.png`. Fix: selecting a room anywhere shows Floor, Walls, Ceiling swatches at the top of Details; fold Daylight and Sun hours into a collapsed "Light". 1 day.
3. **3D does not look like a place.** High oblique default, grey furniture, long shadow slab. Evidence: `18-3d-furnished-1440.png`. Fix: open on an eye-height camera in the selected room's doorway looking at the window, with a Dollhouse button for the overview; use each item's chosen colour; warm light. About 1 week.
4. **Walk starts blind.** Evidence: `20-3d-walk-1440.png`. Fix: start in the selected room at the door facing the longest sightline; show a mini-plan with her position and click-to-teleport; a visible "Esc to leave". 1 day for the start point, 1 week for the mini-plan.
5. **Surveying chrome dominates a design screen.** Evidence: `02-trace-no-tour-1440.png`, `16-room-selected-1440.png`. Fix: a Design/Survey switch, default Design; ghost text, "?" pins, approx chips, plan image controls and sloped ceiling only in Survey (or loft). 1 day.
6. **First open is a tour about calibrating an image.** Evidence: `01-first-open-1440.png`. Fix: a 3-step tour that teaches by doing ("pick the reception, drop a sofa, see it in 3D"). About 1 week.
7. **Rules read like a report, not guidance.** Evidence: `10-advice-1440.png`. Fix: show issues live on the plan as small chips with Fix at the problem item; delete the 25-line rule list; make Advice a status pill, not a mode. About 1 week.
8. **Budget headline contradicts its table.** £7,557.97 over rows that say "not set". Evidence: `11-budget-1440.png`. Fix: show "Your items £0 (0 of 3 priced)" and "Decorating guess £7,558" separately. 1 day.
9. **Top bar and File menu are a junk drawer.** 18 controls, 11 menu entries, many duplicates. Evidence: `01-first-open-1440.png`, `13-file-menu-1440.png`. Fix: see sections 6 and 7. 1 day to prune, 1 week to restructure.
10. **Sharing means an engineer's PDF.** Evidence: `22-print-pack-1440.png`. Fix: a "Share" button that produces a one-page look-book (3D stills, finishes, budget) separate from the engineer pack. About 1 week.

Smaller: the hint bar and floating toolbar cover room labels (`08-sofa-selected-1440.png`); the plan fills about 40% of the canvas and is not re-fitted when switching mode; "Layout Layout A" stutters; Versions and Budget are icon-only; the Claude note in Furnish is cut off (`04-furnish-empty-1440.png`); the plan's walls are hard to target (`17-wall-selected-1440.png`).

## 5. Top 5 "wow" opportunities

1. **"Furnish this room" in one sentence.** A box above the plan: "cosy living room for two, sofa facing the window, space for a desk". Claude gets the room outline, openings and catalogue ids (the app already serialises a floor for advice in `src/advice`) and returns placements, shown as a ghost layout she accepts, tweaks or undoes. The same box answers "fit a dining table for 6" and "make this cosier".
2. **Moodboard to finishes.** Drop a photo or screenshot; Claude vision chooses the nearest floor pattern, wall paint, furniture tint and light warmth and applies them as a named colour scheme (the app already has saved schemes). Show a before/after slider.
3. **Smart camera and instant photo shoot.** One click makes three good stills per room (doorway, window, corner) at the right eye height, field of view and time of day (sun position is already computed); keep them as a shareable gallery. No orbiting needed.
4. **A live design coach.** Run the 23 rules while she drags and show a ghost fix ("move the sofa 20 cm and the door clears"), plus Claude's "why" on demand ("why can't I knock through here?"). It turns the rules from a report into a conversation using what is already built.
5. **A command bar that understands intent.** Upgrade the palette (actions only today) to natural language: "swap the rug for a smaller one", "paint the kitchen sage", "show the evening sun in the reception", "what does this cost?". It falls back to fuzzy action search without a key, and it is the home for idea 1.

## 6. What to REMOVE or hide

- The permanent **m / ft** toggle: move to Settings.
- **Report a problem, Help (?), Settings, Versions, Budget** as separate top-bar buttons: one Menu button plus the palette. Keep Undo, Redo, Search, Share, Menu.
- The **undo-history arrow**: merge into the Versions panel.
- **Plan image, scale, rotate, see-through**: collapse under Survey.
- The **"What is checked" 25-item list** in Advice: delete it; link to Settings > Rules.
- **Sloped ceiling** on rooms outside the loft.
- **Cost, shop and link fields** on every item: one collapsed "Buying" section.
- **Fast / Beautiful**: automatic, with "high quality" only on the photo action.
- **Ghost text on the floorplan image** during design.
- **Daylight, Sun hours and Date** in 3D by default: collapsed "Light".
- **"Start again from the agent's plan"** in the main File menu: move to Settings > Advanced.
- The **Claude-key note** in Furnish for anyone without a key: show one "Describe with AI" button that asks for the key when pressed.

## 7. Proposed simplified information architecture

**Top bar, one row, 8 controls:** project name | floor tabs (with room counts) | **Search/ask bar** (centre, natural language) | Undo | Redo | **Share** | **Menu** (Versions, Budget, Settings, Report, Help, Units).

**Three modes instead of five** (segmented control with icons):
1. **Plan** (Trace + Openings): walls, doors, windows, rooms. Draw/Select tools float on the canvas, not in a left column. Survey chrome behind a Design/Survey switch.
2. **Furnish and finish** (Furnish + finishes from 3D): one visual browser (Furniture / Finishes / Lights tabs) in a single right drawer that opens on demand; the plan takes the full width.
3. **3D**: a floating bottom bar with Dollhouse, Walk, Photo, Light.

**Overlays, not modes:**
- **Checks:** a status pill by the layout name ("2 tips") that expands to a card, with chips on the plan at each problem.
- **Budget:** a running total in the Furnish drawer footer; full list in a dialog.
- **Layouts:** a visible "A | B | +" switcher on the canvas with a Compare toggle (side by side or swipe).

**One selection pattern:** click selects; a floating toolbar holds the primary actions; the right drawer holds details in the same section order every time (Size, Look, Position, Buying, Checks).

## 8. Phased plan

**Quick wins (1 day)**
1. Floor and wall swatches at the top of a selected room's Details, in any mode (gap 2).
2. Design/Survey switch, default Design (gap 5).
3. Budget headline split (gap 8).
4. Categories into one dropdown so 6 or more results show (gap 1, interim).
5. Top bar: move m/ft, Report and Help into the menu; label Versions and Budget (gap 9).
6. Walk starts in the selected room at the door (gap 4, part).
7. Auto-fit the plan on mode change; keep the floating toolbar off the room label.
8. Rename "Layout Layout A" to "A"; show sloped ceiling only in the loft; fix the cut-off Claude note.

**One week**
1. Room starters and a visual furniture browser (gap 1).
2. Smart camera, coloured furniture in 3D and a Dollhouse / Walk / Photo bar (gaps 3, 4).
3. A tour that teaches by doing (gap 6).
4. Live check chips on the plan; remove the rule list (gap 7).
5. Share: a look-book PDF and image (gap 10).
6. The command bar without AI first (item names, "paint kitchen sage" parsed phrases).

**Bigger (2 to 6 weeks)**
1. Claude "Furnish this room" with ghost preview and accept (wow 1).
2. Moodboard to finishes with vision (wow 2).
3. Side-by-side layout compare on the canvas (not in Print).
4. The three-mode restructure with canvas-first layout and a single right drawer.
5. A visual design pass: a real type scale, warm neutrals with one accent, a proper icon set, soft shadows, 150 ms transitions, material photographs in the finish picker, and an iPad pass (pinch, two-finger rotate on selection).
6. The live design coach with ghost fixes (wow 4).
