# Flat Planner

A browser app for planning the interior of 18B Balmore Street, London N19:
trace the floorplan, edit walls, furnish, get layout advice, and walk
through in 3D. No backend: everything runs in the browser and is saved in
the browser's own storage (IndexedDB).

Status: **all six phases are built**: plan import and wall editing, doors and windows, furniture, layout advice, 3D with walk-through, and polish (tour, shortcuts, compare options, iPad). See `DECISIONS.md` for assumptions and `assets/` for the agent's plan and photos.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

The first time it opens on the Balmore Street plan. After that it reopens
wherever you left off (autosaved on every change). *File → Start again from
the agent's plan* resets it.

## Test it

```bash
npm test             # unit tests (geometry, units, calibration, seed)
npm run e2e          # Playwright smoke test of the main loop
npm run typecheck
```

## Deploy

```bash
npm run build        # static site in dist/, works from any folder or host
```

## Hosting

The public site is at **https://david89it.github.io/3dtool/**. It starts
empty: no address, no seed plan, no floorplan picture. Our own flat is
published only as an encrypted file (`seed.enc`) and opens with a password:
*File → Open our flat…*, or the button on the empty first screen.

Steps for the owner, once (the third is optional):

1. Repository **Settings → Secrets and variables → Actions → New repository
   secret**: name `SEED_PASSWORD`, value your password. Choose a long
   passphrase (four or more random words): anyone can download `seed.enc`
   and try passwords against it offline, so a short password can be guessed.
2. **Settings → Pages → Source: GitHub Actions.**

Then every push to `claude/flat-planner-brief-o4stwd` (or *Actions → Publish
site → Run workflow*) rebuilds and publishes. Without the secret the site
still publishes, just without "Open our flat". To change the password, change
the secret and run the workflow again.

3. Optional, for **Report a problem** (below): **New repository secret**
   named `REPORT_EMAIL`, value the email address reports should go to. It is
   written only inside the encrypted `seed.enc`, so the address is never in
   the public code or the site. Without it, reports can still be copied, or
   an address can be typed into Settings on each device.

Plans live in each visitor's own browser (autosaved there); nothing is sent
to a server. Use *File → Save a copy to my computer* for backups.

How it works: `VITE_PUBLIC_BUILD=1 npm run build` leaves the seed out of the
bundle; `SEED_PASSWORD=… node scripts/encrypt-seed.mjs dist` builds the full
seed project, encrypts it (AES-256-GCM, key from PBKDF2-SHA256 with 600,000
iterations) and writes `dist/seed.enc`. `npm run build` without the flag
behaves as before and opens on the seed.

## Using it: the v2 shell (read this first)

The screen was rebuilt around her goal ("make this flat lovely and check it is sensible"). Older sections below use the old names; this table maps them.

| Old | Now |
| --- | --- |
| Trace and Openings modes | **Plan**: walls, then *Doors and windows*, then notes, all in one left panel. *Select & edit* (V) picks walls, doors and windows alike |
| Furnish mode | **Furnish & finish**. Tap bare floor (or pick a room in the list) and the right panel opens on that room's **Floor, Walls, Ceiling and Woodwork** finishes, patterns and colour schemes. 3D keeps its finishes panel too |
| Advice mode | **Checks**: the button with the badge count, top right of the mode strip. It opens a panel over the plan (Esc closes it) and never changes mode |
| Budget (£ button) | **Budget** button next to Checks. Two parts: *Your spend* (only prices you typed) and *What to order* (quantities) |
| Layout pill | Unchanged |
| File menu, Versions, Settings, units, Help, Report a problem | One **Menu** (the dots, top right). **Share** (next to it) has *Look-book (PDF)*, *Print or save as PDF*, *Export this floor as a picture* and *Save a copy* |
| The search icon | The **Ask or search…** bar (Ctrl/⌘ K). Features can plug into it, see `src/ui/askBar.ts` |
| "Start again from the agent's plan" | Settings → Advanced |
| m / ft buttons | Menu → Units (also in Settings) |

**Design / Survey.** The switch beside Checks. *Design* (the default) hides the ≈ marks and dashed estimate chips, the "?" measure-me pins, the plan image with its scale and rotate controls, the "To measure on site" list and the sloped-ceiling controls (except in a loft or a room that already has a slope). *Survey* shows all of it. The choice is remembered in this browser.

**Item details** put the look (colour) and size first. Cost, shop, link and status are folded under **Buying** (it shows the price when set). Furnish has one **＋ Add your own piece** button at the top; without a Claude key it opens a plain sizes form with a quiet *Connect Claude to read links and photos* hint.

**Budget.** There are no built-in prices. The headline reads "£X from N priced items · M items without a price" and only adds what you typed (item prices, £ per litre of paint, £ per m² of each floor in use). Rows without a price say "add a price". *What to order* lists wall and ceiling m², litres of paint per room and flooring m² to buy including waste; quantities from estimated walls start with ≈. Spare money is a separate line, a percentage of what you priced.

**Start this room.** In Furnish & finish, select a room with fewer than three pieces and the right panel offers *Start this room*: two to four furnished layouts that suit its name (living room: sofa, coffee table, rug, armchair and TV unit; bedroom: bed, bedsides and wardrobe; dining room: a table for four or six, or a round one, with chairs; office: desk, chair and shelving; kitchen: a dining nook if there is space). Click one to see it as a faint preview on the plan, then *Use this* or *Cancel*. Pieces go against the longest free wall, clear of door swings, the space in front of doors, windows and what is already there. One Undo takes the whole layout back.

**First-run tour.** The first time, a small card asks you to do six things, one at a time, and moves on when you have: pick a floor, tap a room, try a starter (or add a sofa), drag or rotate a piece, change the floor finish, open 3D. The last card is optional: *Connect Claude*, so you can describe a room and have Claude furnish it. *Skip tour* (or Esc) closes it for good; Menu → Help → *Show the tour again* restarts it.

**Look-book.** Share → *Look-book (PDF)…* builds a magazine-style document: a cover with the project name and date, then a page per room with the plan, three photographs from the 3D views, the floor and wall finishes, and the furniture list. Prices and shop links appear only for pieces where you entered them. It takes a few seconds to a minute to take the pictures (a bar shows progress); then *Print or save as PDF* and choose Save as PDF.

**Touch.** Controls are 36 px with a mouse and 44 px on anything touched (`html.is-touch`, `tokens.css`).

## Using it: Claude as a design helper

Needs a Claude key (Menu, Settings, paste your key). Without one the entries below say "Connect Claude to use this" and open Settings. Everything is a suggestion first, and every change is one Undo step.

- **Furnish this room.** In **Furnish & finish**, click a room's floor. In the details panel type a sentence ("cosy reading corner and a dining table for 4") and press *Furnish this room* (or Ctrl/⌘ K, *Furnish this room...*). Claude sees the room's outline, its doors (with the floor they swing over), windows, what is already there and the catalogue. The suggestion appears faint with a dashed outline. *Keep all* adds it, *Try another* shows the next layout (the numbers jump between layouts; after the last it asks for new ones), *Cancel* (or Esc) throws it away. Pieces that would not fit, block a door or overlap something are moved a little or left out, and the bar says how many.
- **Colours from a photo.** In Furnish & finish drop or paste an inspiration photo, or choose *Colours from a photo...* in the room panel (or the Ask bar). Pick *this room* or *all of the floor*. Claude proposes wall, ceiling and woodwork colours, a floor finish and pattern from the existing lists, and fabric colours for sofas, armchairs and beds. *Before / After* flips between them; *Keep* or *Cancel*. A small thumbnail and the palette stay in the plan, and the scheme is saved under colour schemes as "Photo: ...".
- **Type a request in the Ask bar.** Ctrl/⌘ K, then words like "paint the kitchen walls sage", "make the bedroom floor herringbone oak", "add a lamp next to the sofa", "turn the desk round", "remove the rug", "show me 3D", and pick the *Ask Claude* row. A message says what was done ("Painted Kitchen walls Sage green") with *Undo*. Claude can only paint, change floors, add, move, turn and remove pieces, switch mode, select a room and start furnishing; it cannot touch walls or structure, and anything unsafe is skipped with the reason. Ordinary search works without a key.
- **Floors.** If the floor tabs do not all fit, the rest are under *More floors*; the floor you are on is always shown.

## Using it (Phase 1)

| Do this | How |
| --- | --- |
| Pan | Drag empty floor, scroll with two fingers, or hold Space and drag |
| Zoom | Pinch, Ctrl/⌘ + scroll, or the + / − buttons. **Fit** shows the whole floor |
| Import a plan | Left panel → *Import PNG, JPG or PDF…* (PDFs use page 1) |
| Set the scale | Click two points on the image, type the real distance. *Set scale (redo)* repeats it |
| Draw walls | **W**, then click corners. Snaps to 0/45/90°, existing corners, wall midpoints and walls. Alt turns snapping off. Double-click, Enter or Esc to finish |
| Edit a wall | **V**, click it: length, thickness, kind, load-bearing in the right panel |
| Move a wall | Drag it; walls joined to it follow. It slides square to itself (Alt: free) |
| Reshape | Drag a corner; drop it on another corner or wall to join them |
| Split a wall | Double-click it, or *Split in two* in the panel |
| Exact length | Click any measurement on the plan and type, e.g. `3.32`, `332cm`, `10' 11"` |
| Delete | Select and press Delete |
| Undo / redo | Buttons top right, Ctrl/⌘ Z, Ctrl/⌘ Shift Z |
| Undo history | The small **▾** next to Undo (or press and hold Undo) lists the last 30 changes, newest first, with "you are here" marked. Pick one to go back, or forward, to just after it |
| Hide a side panel | The **‹ ›** button at the top of the left (Tools) or right (Details) panel, or **[** and **]**. Collapsed, a panel is a 48 px strip and the plan grows. Kept in this browser. Under 1000 px wide both start collapsed and open over the plan |
| Menu on the plan | Right-click, or press and hold for half a second on a finger or pen. A wall offers *Split here*, *Open up this wall*, *Delete*, *Properties…*; a door or window *Swap hinge* (doors), *Delete*; a piece of furniture *Turn 90°*, *Copy*, *Duplicate*, *Lock/Unlock*, *Delete* (plus *Add to selection*, *Group*, *Ungroup*, *Rename group…* where they apply); a note *Edit*, *Delete*; a room *Rename…*, *Frame this room*, *Paste*; empty floor *Paste*, *Add a note here*, *Fit the plan*. Esc, a tap elsewhere or a choice closes it |
| Frame a room | Menu on a room, or *Frame this room* in the Room panel: the plan zooms to it, and 3D looks into it from above the next time you open it |
| Walk in here | Room panel → *Walk in here*: opens 3D in Walk, standing just inside the room's door (or in the middle if it has none) |
| Save a copy | File → *Save a copy to my computer* (`.flatplan.json`); *Open a saved plan…* loads one |
| Picture | File → *Export this floor as a picture (PNG)* |
| Save a version | The clock button next to Undo, or File → *Versions…* → *Save this version…*. Give it a name such as "Kitchen open". Named versions are kept for good |
| Go back to a version | *Versions…* → *Restore* on that row. Your current plan is saved first as "Before restoring …", so nothing is lost and you can restore that one too |
| See what changed | Each row lists what changed since the version before it ("Kitchen wall opened (2.61 m)", "3 items added, 1 moved"). *Compare with now* lists what has changed since that version |
| Automatic versions | Flat Planner saves one before it deletes a wall, opens a wall up, adds an opening to a wall that may be load-bearing, imports a file or scan, opens a saved plan, restores a version, and before your first change each day. It keeps the latest 30, plus one a day for 14 days |
| Keep history in a copy | Tick *Include versions when saving a copy* in the Versions window, then File → *Save a copy to my computer*. Opening that file offers to add its versions |

## Using it (Phase 2: Openings mode)

| Do this | How |
| --- | --- |
| Add a door, window or opening | Drag it from the left onto a wall. Or click it, then click a wall |
| Move it | Drag it along the wall, or onto another wall. It won't overlap another opening or run past a wall end |
| Exact size or position | Click the blue measurements on the plan (width, wall left at each side), or use the right panel |
| Door swing | *Hinge on the other side*, *Open into the other room* |
| Open up a wall | Select the wall → *Open up this wall* (widest opening it allows) |
| Remove | Select and press Delete, or *Remove* |

In a wall that is load-bearing or "Don't know", 10 cm of wall is kept either
side of an opening; tick *Allow less than 10 cm* on one opening to override
(it then shows a warning). New openings in those walls get a permanent amber
⚠ pin beside the opening. It cannot be hidden. Hover it to read the warning
(*Structural opening: needs engineer, steel and Building Control. Leasehold:
needs landlord's licence.*); tap it to select the wall, where the full text is
in the right panel.

## Using it: several pieces, groups and search

| Do this | How |
| --- | --- |
| Select several pieces | Furnish mode: **Shift**-click pieces to add or remove them, or hold **Shift** and drag on empty floor to draw a box (a piece is picked when its middle is inside). On a finger or pen: press and hold on empty floor, then drag; lift without dragging for the usual menu. On touch you can also press and hold a piece → *Add to selection* |
| Move them together | Drag any selected piece. They keep their positions to each other, wall snapping is off, and it is one undo step |
| Turn, duplicate, lock, delete | **R** (Shift R the other way), **Ctrl/⌘ D**, Delete, or the buttons in the right panel ("3 pieces selected"). The group turns about its middle. Locked pieces stay where they are and the panel says so |
| Line them up | Right panel → *Align* left, centre, right, top, middle, bottom. *Space evenly* across or down needs 3 or more |
| Copy and paste | Select pieces and press **Ctrl/⌘ C** (or *Copy* in the bar above them, or in the menu), switch layout or floor, then **Ctrl/⌘ V**, the menu's *Paste*, or the *Paste* button that appears on the plan (the way on an iPad). Pieces land at the same spot when it is inside the floor, otherwise in the middle of the view, and stay selected. A group stays a group. One undo step. *Duplicate* (Ctrl/⌘ D) still makes a copy beside the original. Walls, doors and rooms are not copied |
| Make a group | With 2 or more selected, type a name ("Dining set") and press *Group* (or the menu's *Group*). Click any member to select the whole group; **Alt**-click picks just one piece. A group moves, turns, copies (with its own new group) and deletes as one. *Ungroup* and *Rename group…* are in the panel and the menu |
| Delete a member | Deleting one piece takes it out of its group; a group left with fewer than 2 pieces is dissolved. Options (copies of a floor) carry their groups. *Versions* lists "Group 'Dining set' added" |
| Search | **Ctrl/⌘ K**, or the magnifier in the top bar. Type part of a name. Rooms on every floor ("Bedroom 2: Second floor": goes to that floor and frames the room), pieces on the plan ("Murphy bed: Bedroom 1": goes to it, selects it, frames it), catalogue items ("Add: Japanese soaking bath": switches to Furnish and gets it ready to place), and actions (Undo, Versions, Budget, Print, Measure on site, Import a scan, Settings, shortcuts, 3D, each mode). Up and down arrows, Enter to go, Esc to close. Recent picks come first and are remembered in this browser |

## Using it: notes and the engineer and landlord pack

| Do this | How |
| --- | --- |
| Pin a note to the plan | Trace mode → left panel *Notes* → **Note**, then click the plan and type in the right panel |
| Measure a distance | **Measure**, click two points. The length shows as you move (corners and walls snap; Alt turns snapping off) |
| Point at something | **Arrow**, click two points. Add a comment in the right panel if you like |
| Move, edit, delete a note | Click it (V). Drag it, or drag a round end of a measurement or arrow. Delete key or *Delete* in the panel. Each drag is one undo step |
| Print or save as PDF | File → *Print or save as PDF…*, wait for the plans, then *Print / Save as PDF* and choose "Save as PDF" as the printer |
| Show what changes | In the print view's header, *Compare with* lists your saved versions (named first, then automatic, newest first) and *Nothing (no comparison)*. It starts on your oldest named version (else the oldest automatic one). The cover then lists *Walls removed*, *New or widened openings* and *Openings removed*; the *Structural* page adds a *Walls removed* table; removed walls are dashed red outlines on the floor plans. The choice is kept until you reload the page |
| Price a piece | Click it in Furnish mode → right panel *Cost*: price in £, shop, link (opens in a new tab) and *Idea / Shortlisted / Bought*. Duplicating copies them. Your own pieces can carry a default price (*＋ Add your own piece* → *Enter sizes myself* → *More options*) |
| Open the budget | The **£** button in the top bar, or File → *Budget and shopping list…* |
| Furniture costs | Budget → *Furniture*: every piece by floor and room with size, status, price and link, and totals per room and floor. Type a price in the table; it is one undo step |
| Paint and flooring costs | Budget → *Decorating*: for each room the wall area (inside faces × ceiling height, minus doors and windows), litres for all coats, ceiling paint and flooring with extra for cuts. Change the paint price, coverage, coats, extra flooring and each floor's price per m² at the top |
| Totals | Budget → *Summary*: furniture by status, decorating, spare money (a %) and the grand total |
| Share the list | *Copy as a list* (pastes as tidy text; if the browser blocks copying, the text is shown selected) or *Download CSV* (opens in a spreadsheet). The print pack ends with a *Budget* page |

The pack (A4 landscape) has: a cover with a plain summary of the new openings
and *Prepared for*; one page per floor with room names, areas, every wall's
inside length, new opening widths, notes and structural pins, and a scale bar
(1 m and 5 m); a *Structural* page with a table of every new opening in a wall
that may be load-bearing (wall, thickness, opening size, wall left each side)
and *Things the engineer should confirm*; the landlord's licence page with
blanks for freeholder, lease reference and contractor; a 3D page for each
floor with walls (drawn for the pack, so you do not need to open 3D first;
floors that changed show *Before* and *After* side by side); and a list of
your notes by floor. Removing a wall that is load-bearing or "not known" is
marked as needing the structural engineer. If a 3D picture cannot be drawn a
short note replaces it and printing still works.

## Using it (Phase 5: 3D)

| Do this | How |
| --- | --- |
| Switch between plan and 3D | **Tab**, or the 3D button in the mode bar |
| Look around the floor | Drag to turn, scroll or pinch to zoom. Floors above the current one are hidden |
| Walk through | *Walk* in the right panel. Click the view to look with the mouse, then W A S D or arrow keys. Esc frees the mouse. On a tablet: left thumb to walk, drag on the right to look |
| Go up or down | Walk onto a stair; the floor tabs follow you |
| Change a floor, walls, ceiling or woodwork | Pick a room (or click its floor in the overview). The tabs *Floor / Walls / Ceiling / Woodwork* each show swatches. Walls, ceiling and woodwork use a palette of 32 paint colours in six groups, or *Any other colour* (type a hex code such as `#5a2a3a`). Floors include herringbone and chevron oak, pattern tile, sisal and studded rubber. Undo works |
| Paint just one wall | Click the wall in the overview: the Walls tab says *This wall face, facing Reception*. Pick a colour. *Back to the room colour* undoes it for that face. In the plan, select a wall, open *Side facing Reception* (or the other room) under *Paint*. Painted faces get a thin coloured line on the plan |
| Woodwork | The *Woodwork* tab colours the skirting (120 mm), door leaves and frames, and window frames of that room. *Back to white* resets it |
| Save and reuse a colour scheme | Under *Schemes* in the 3D panel, name it and press *Save these finishes as a scheme* (every room on this floor, by room name). *Apply scheme…* → *This floor* or *All floors*. It works on any option whose rooms have the same names |
| See the real sun | *Daylight* in the right panel starts on *Real sun at 18B Balmore Street*. Pick *Today*, *Midwinter 21 Dec*, *Equinox 20 Mar*, *Midsummer 21 Jun* or any date, then drag the time slider (it runs sunrise to sunset in London time, BST or GMT). *Play the day* runs sunrise to sunset in about 12 seconds; press *Pause* to stop. The light, the sun's shadows and the sky follow. Below the horizon it turns to dusk or night |
| Move the sun by hand | *Manual* gives two sliders: direction and height (below 0 is night). The bay faces south-south-east |
| Sun hours per room | *Sun hours: First floor* (or *All floors*) works out, for each room, the average hours of direct sun on its floor on 21 Dec, 20 Mar, 21 Jun and today, with a progress bar. Read the table as *Room / Midwinter / Equinox / Midsummer / Today*. It ignores neighbouring buildings and trees, so real sun will be less. Tick *Show on the floor* for a map in 3D (pale for no sun to warm yellow for the most) and pick the date |
| Evening light | Tick *Ceiling lights on* |

Numbers marked **≈** come from the agent's not-to-scale plan. Amber **?** pins
mark things to measure on site; the right panel lists them per floor.

## Using it (Phase 6: tour, shortcuts, options, iPad)

| Do this | How |
| --- | --- |
| Quick tour | Shows on the first visit (it asks you to do each step). Menu → Help → *Show the tour again* repeats it |
| Keyboard shortcuts | Press **?** or the **?** button in the top bar. Esc closes |
| Compare layouts | *Options ▾* next to the floor tabs → *Duplicate as a new option*. Switch between Option A and Option B from the same menu; rename (also by double-clicking the layout name) or delete an option there |
| 3D overview | Walls are cut away at 1.2 m so you can see in. Untick *Cut-away walls* for full height. Walk always uses full height |

Each floor shows one tab; when it has options, the tab says which one is on.
The 3D view, stairs and walking use the option that is on.

**On an iPad** (Safari): one finger drags the plan, two fingers pinch to zoom,
a tap selects. In *Draw walls*, *Set scale* and when placing things, a tap places
and a drag moves the plan instead. The Apple Pencil works like a mouse: tap to
place corners, press and drag to move walls and furniture. Long-press doesn't
pop up the copy menu. On a narrow screen (an iPad upright) the Details panel slides in when you tap something and goes when you tap empty plan; Versions, Budget, units, Report a problem, Shortcuts and Settings are under *More*. Add the page to the Home Screen for full-screen use.

`?notour` in the address skips the tour (used by the tests).

## Using it: report a problem

If something looks wrong or breaks, press the speech-bubble button in the top
bar (tooltip *Report a problem*), or File → *Report a problem…*, or Ctrl/⌘ K
and type "report". It is also on the "Something went wrong" screen.

| Do this | How |
| --- | --- |
| Say what went wrong | *What happened?* (needed) and *What did you expect?* (optional) |
| See what is added for you | Open *What gets sent*: app version, date and time, floor and mode, what is selected (in words), your last 10 changes, recent errors, browser and screen. Never the shape or sizes of your plan, and never your API key |
| Send it | *Send email* opens your own email app with the message ready. Press send there. If nothing opens, use *Copy everything* and paste it into an email |
| Add a picture | Leave *Include a picture of the plan* ticked, then *Copy picture* (paste it into the email) or *Download picture* (attach it). A picture cannot ride inside the email link |
| No address set | *Copy everything* is the main button; paste it into a message to David |

Where it goes: Settings → *Problem reports go to* (kept in this browser only)
wins; otherwise the address that came with the plan (`REPORT_EMAIL`, see
Hosting). The email link is kept under about 1800 characters so iPad and
macOS Mail open it; her words come first and the details are trimmed to fit
(device first, then the change list, then the oldest errors).

## Using it: keeping your plan safe

- **Save a copy reminder.** Your plan lives only in this browser. After 7 days without a saved copy (and a few edits), or 200
  edits since the last copy, a small note offers *Save a copy* or *Later* (asks again in 3 days). It never shows on an empty
  plan. The last-copy time and the snooze are remembered per browser.
- **One tab at a time.** If the plan is open in two tabs, only one edits. The other shows *This plan is open in another tab*.
  Press *Use this tab* there: the other tab saves, stops editing and shows the same message, and this one reloads the plan
  from storage first so nothing is lost.
- **Recovered backups.** If a saved plan ever cannot be opened, the raw data is kept. *Settings → Recovered backups* lists
  them with date and size; *Download* saves one as a JSON file, *Delete* (click twice) removes it. The section is hidden when
  there are none.

## Using it: on site and scans

| Do this | How |
| --- | --- |
| Replace estimates with real measurements | Settings → *Measure on site* (or File → *Measure on site*). Works on a phone |
| Answer a step | Type the size (`3.32`, `332 cm`, `23 cm`, `10' 11"`) and *Save*. *Skip* or *Can't measure* to move on, *Back* to return |
| Stop and carry on later | Close it; it reopens where you left off. *Undo* undoes the last measurement |
| Scan rooms with LiDAR | Settings → *Scan with an iPhone or iPad Pro (LiDAR)* for the apps and steps |
| Bring a scan in | File → *Import a scan…*: `.usdz` (RoomPlan) builds walls, doors and windows; `.dxf` goes under the plan as a drawing to trace (corners snap to its line ends); an image or PDF becomes the plan picture |
| Keep your plan while trying a scan | *Add as a new option*: the scan goes in as Option B and your plan stays as Option A |

The checklist asks about every value still marked ≈: each floor's ceiling
height and height above the front door, each wall's inside length and
thickness, each door and window's width and height (and sill for windows),
and every "measure me" pin.

## Drawing comments for Claude

Press **Markup** (pen icon, above the plan; or press **M**) to draw and write comments on the plan, then send them to Claude, the assistant you chat with in the Claude app.

- **Draw:** drag to draw a freehand line. Pick red, blue, black or green, thin or thick. Apple Pencil always draws; once a pencil is in use, a finger moves the plan. With no pencil, one finger draws and two fingers move and zoom.
- **Comment:** tap the plan, type, press Enter (or Done). You get a numbered pin. Tap a pin to edit it, mark it done (it goes grey) or delete it.
- **Eraser:** tap a line to remove it. "Clear markup on this layout" asks first.
- Esc, or **Close markup**, leaves the mode. While it is on, walls and furniture cannot be selected or moved. Your marks stay visible outside Markup (Share menu: Hide or Show markup on the plan).
- **Send to Claude** (in the markup bar, and in the Share menu) makes a picture of the whole floor with your marks, plus a message: project, floor, layout, then each open comment with its room and what it is near ("near Corner sofa"). On iPad and iPhone, "Share to the Claude app" opens the share sheet. On a Mac, use Copy picture and Copy text (or Copy both), or Download picture, and paste both into your chat with Claude. Nothing is sent by the app itself.

Marks belong to one layout, are saved with the plan, can be undone, and are copied when you try an alternative.

## Code layout

A fuller map of folders, modules and the house rules (file size, where new
rules, panels and catalogue items go) is in [`docs/architecture.md`](docs/architecture.md).

```
assets/            agent floorplan, brochure, listing photos
src/model          types, zustand store, undo history, units, seed, autosave
src/geometry       wall graph, joints, room detection, dimensions, snapping, calibration
src/editor2d       Konva canvas, layers and tools
src/sitemeasure    site-measure checklist and LiDAR scan guide
src/import         RoomPlan (USDZ) and DXF scan import
src/ui             shell (top bar, mode strip, Checks), panels, inspector; design tokens in tokens.css
src/view3d         3D scene (walls, floors, furniture), walkthrough, finishes
src/catalogue      (phase 3)
src/rules          (phase 4)
src/advice         (phase 4, optional)
src/ai             furnish a room, colours from a photo, Ask bar commands (Claude)
e2e/               Playwright smoke tests
```

## How to add a catalogue item

Items are plain data in `src/catalogue/data/<category>.ts` (collected into the
`CATALOGUE` array by `src/catalogue/items.ts`),
built from boxes and cylinders with the helpers in `src/catalogue/parts.ts`.

**Item frame** (millimetres): x runs across the width (−w/2…w/2), y is up
from the floor, z runs through the depth with the **back at −d/2** (against
the wall) and the **front at +d/2** (where you stand to use it). A part's
`pos` is its centre and `size` is `[x, y, z]`. A cylinder's size is
`[diameter, height, diameter]`. `slab(x, bottom, z, sx, sy, sz, colour)`
places a box by its bottom height. Clearance sides: `front` is +z, `back`
is −z, `left` is −x, `right` is +x.

Worked example, a 120 cm hall bench with a cushion:

```ts
{
  id: 'bench-hall',                        // unique, never change once used
  name: 'Hall bench',
  aliases: ['shoe bench', 'entryway bench', 'boot bench'],  // search words
  category: 'sit',                         // which tab it appears under
  defaultDims: { w: 1200, d: 350, h: 480 },
  resizable: { w: [800, 1600] },           // leave out an axis to fix it
  mount: 'floor',                          // 'floor' | 'wall' | 'ceiling'
  geometry: [
    slab(0, 0, 0, 1200, 430, 350, 'wood'),   // the box, sitting on the floor
    slab(0, 430, 0, 1200, 50, 350, 'fabric'), // cushion on top
  ],
  clearance: [
    { side: 'front', min: 450, ideal: 600, reason: 'Room to sit and take shoes off' },
  ],
  rules: ['door-swing', 'walkway'],        // which layout rules check it
}
```

- Sizes in `geometry` are for `defaultDims`. When she resizes an item the
  parts scale with it (`itemParts` in `src/catalogue/catalogue.ts`).
- **States** (folded or deployed, closed or extended...) go in `states`.
  Each state has its own `dims` and `geometry`. The first state is the
  default. Other states keep the **back** edge where it is, so a Murphy bed
  folds down away from the wall. Add a friendly name for a new state in
  `STATE_LABEL`.
- Dynamic clearances: `dynamic: 'doorSwing'` draws door arcs on the front:
  one leaf up to 70 cm wide, two up to 130 cm, then three. `'drawerPull'`
  draws a dashed pull-out zone of depth `min`. `'deploy'` outlines the item's
  other state.
- **Colours** are tokens (`wood`, `fabric`, `white`, `metal`, `cabinet`,
  `worktop`, `ceramic`, `glass`...). The plan colours are in
  `src/catalogue/colors.ts`.
- Run `npm test`. `src/catalogue/catalogue.test.ts` checks that ids are
  unique and every item has parts.

People can also add their own items in the app (*Furnish → Add custom
item…*). These are saved in the project's `catalogueOverrides`.

## Using it (Phase 3: Furnish mode)

| Do this | How |
| --- | --- |
| Find something | Type in the search box (it understands other words: "wall bed" finds the Murphy bed), or pick a category |
| Place it | Click it, then click the plan. Or drag it onto the plan. Near a wall it turns to back onto the wall. Alt: no snapping |
| Move | Drag it. It slides along a wall it is backed onto |
| See gaps while you move | Drag a piece: thin lines show the gap to the nearest wall or piece in front, behind, left and right of it (up to 3 m), in your units. Red: closer than the space it needs; amber: less than the comfortable space. Dashed lines show it lining up with another piece's middle or edge. It snaps to those, to round 10 mm gaps from a wall, and to the needed space. Alt: no snapping |
| Set a gap by typing | Leave the piece selected: the gaps stay on the plan. Click one (a 44 px target), type e.g. 60 cm and Enter: the piece moves that way until the gap is right. One undo step ("Move sofa 60 cm from wall"). Hidden while another tool is on |
| Resize | Drag the dots on its edges (the other edge stays put), or type sizes in the right panel |
| Typing sizes | Furniture sizes, gaps and heights: a plain number is **cm** (`120` is 120 cm); add `mm` or `m` for those. Wall lengths: `3.32` is metres, `332` is cm. A line under each box while typing says how it is read |
| Round pieces | Round tables, rugs and side tables show as a circle on the plan and have one *Diameter* instead of width and depth. *＋ Add your own piece* has *Shape: Round* in the sizes form. One of your own items can be turned round with *◯ Make it round* in the item panel |
| Modular storage | Search *usm* or *modular*. Each module is a fixed 75 × 75 cm, 37 cm deep. In the item panel, *Across* and *Stacked high* add or remove whole modules (− and +); the panel shows how many modules it is. Colour sets the panels |
| Turn | Drag the round handle (15° steps; Alt for any angle), type the angle in the item panel, use the 15° and 90° buttons, or press R (90°) or Alt R (15°); Shift turns the other way |
| Fold down, extend, open | *Position* in the right panel (Murphy bed, sofa bed, extendable table, fold-down desk, pull-out drawer) |
| Duplicate, copy, lock, remove | Ctrl/⌘ D, Ctrl/⌘ C then V, *Lock*, Delete |
| See the space things need | Select an item, or tick *Show space needed around everything* |
| Your own piece | *＋ Add your own piece* at the top of Furnish. Paste a shop link, drop or choose a photo (or a screenshot of the product page), or describe it; you can add words to a photo, like "this chair, but 80 cm wide". You see what was found, can change the sizes, then *Place it* (or *Save to Your items*). A "≈ … measure me" mark means the sizes are an estimate. Pinterest links cannot be read: use the original shop link or a screenshot. *Enter sizes myself* (or no Claude key) gives a plain form |
| Add a piece by describing it | Needs *Ask for advice* switched on in Settings with your API key. At the top of the Furnish panel, type "Vitra-style lounge chair in tan leather" or "a 2.4 m oak sideboard" (or paste a **shop link** such as an IKEA, John Lewis or Made.com product page, or a picture link, into the *Shop link or picture link* box: for a shop page Claude opens the page and takes the real sizes, colour and price from it, so no typing; if a shop blocks automatic reading you get a plain message and can paste the picture link instead). Without a saved key the box shows one line with an *Open Settings* button. Then **Add**. Check the preview: change the name or any size, then *Add to my items* (or *Try again*). It appears under *Your items* in the list, with a **?** if the size is only a guess, and the right panel shows the link ("Sizes from the shop page" when read from a shop). The shop link and price are copied onto the placed piece and into the budget. Sizes from a picture or description are estimates, so measure the real piece. Undo removes it |
| Frame an opening with shelves | Search "library" for the *Bookcase surround*, then click next to a door or opening: it centres on it, sizes its gap to the opening and runs up to the ceiling. Change the opening, tower or depth sizes in the panel; *Fit to opening* re-fits it after the opening changes |
| Paint a piece | *Colour* in the right panel: aubergine, off-black, deep green, navy, warm grey, white, natural oak, or any colour. Shows in the plan and in 3D |

## Using it (Phase 4: Advice mode)

| Do this | How |
| --- | --- |
| See problems | **Advice** in the mode bar. The number on it counts the problems on this floor (red: something blocks use, amber: uncomfortable, blue: tips) |
| See one on the plan | Click it: the plan zooms to it and outlines the furniture and walls involved |
| Fix it | **Fix** nudges (and if needed turns) only the things named, to the nearest spot that works. Undo puts them back |
| Check one item | Select it in Furnish mode: its problems are listed in its panel |
| Change the numbers | **Settings → Layout rules**. Every value is editable, saved with the plan, undoable; *Reset to UK defaults* |
| Way out in a fire | Advice mode checks that each bedroom can reach the front door without passing through the kitchen. Select the front door in Openings mode and tick **Front door of the flat** (otherwise a door to the outside of the lowest floor is used). Switch the check off under **Settings → Layout rules → Way out in a fire**. It is guidance, not a compliance check: ask Building Control |
| Wall-hung pieces | Radiators and other wall-mounted pieces stay on their wall, at the same distance along it, when you move a wall or a corner, change its thickness or split it. If you delete the wall the piece stays put and is no longer attached |
| Ask Claude (optional) | **Settings → Ask Claude for advice**: switch it on and save your own Anthropic API key (kept only in this browser, sent only to Anthropic). Then **Ask for advice** in Advice mode |

Problems are worded as measured against needed, for example *"Wardrobe to
chest of drawers: 40 cm. Needs 50 cm to open the doors."* Claude gets these
measurements as facts and is told not to contradict them.

## How to add a rule

Rules live in `src/rules/groups/<group>.ts` (bedroom, circulation, kitchen,
living, bathroom, structure); `src/rules/registry.ts` joins the groups into the
`RULES` array. A rule applies to an item when the catalogue item lists the rule's id
in its `rules` array (in `src/catalogue/data/`), so turning a rule on for
more furniture is a data change.

Each rule has an `id`, a plain-English `title`, a `severity` (`error` blocks
use, `warning` is uncomfortable, `tip`), editable `params` with `paramLabels`
for the settings screen, and `fixable`. Item rules have `applies(item, ctx)`
and `measure(item, ctx, params)`. Whole-floor rules use `scope: 'level'` and
`measureLevel(ctx, params)`.

A measurement (`measured`, `required`, optional `ideal`, plus `subject` and
`need`) is reported below `required`, and as a tip between `required` and
`ideal`; a flag (`severity` and `message`) is always reported.
`ctx.clearDepth(item, side)`, `ctx.roomOf(item)`, `ctx.geo.doors` / `windows`
and `ctx.fmt` are available.

Worked example: keep 1 m clear in front of a piano.

```ts
{
  id: 'piano-stool',
  title: 'Room for the piano stool',
  scope: 'item',
  severity: 'warning',
  fixable: true,
  params: { min: 900, ideal: 1000 },
  paramLabels: { min: 'Minimum', ideal: 'Comfortable' },
  applies: (p) => (p.cat.rules ?? []).includes('piano-stool'),
  measure: (p, ctx, { min, ideal }) => {
    const h = ctx.clearDepth(p, 'front');
    return [{ itemIds: [p.item.id], measured: h.dist, required: min, ideal,
              subject: `${p.cat.name} to ${ctx.hitName(h)}`, need: 'for the stool and the player', roomItem: p }];
  },
},
```

Then add `'piano-stool'` to the upright piano's `rules` in `src/catalogue/data/`, and add
a passing and a failing fixture to `src/rules/rules.test.ts` (build a room
with `room()` and place items with `put()` or `againstTop()`). The new number
appears in Settings automatically.

## Loft: sloped ceilings, chimney breasts, kitchen onto the stairs

**Sloped ceiling** (`Room.slopes`, `src/geometry/roof.ts`). Click a room, then use *Sloped ceiling* in
the room panel. Pick the wall the roof comes down to, then type the **wall height where the roof
starts** (the knee wall) and the **roof pitch** in degrees. A room can have two slopes (front and
back, say). The ceiling is flat at the room's ceiling height where the slopes meet it. Values added
by the app or the seed show **≈** until you type them.

- *Plan:* a dashed line marks where the ceiling is 1.5 m high, and the floor under 1.5 m is
  hatched lightly (the UK "usable floor area" rule). The room panel gives the floor area that is
  1.5 m or more.
- *3D:* the ceiling is a flat part plus one tilted plane per slope; walls under a slope are cut to
  the slope line, and a window taller than the slope is trimmed to fit under it.
- *Walk:* your eyes stay 12 cm under the roof, and you cannot walk where the ceiling is under 1.1 m.
- *Advice:* `loft-headroom` now reads the real ceiling height under each piece: it flags a tall
  piece whose footprint reaches a low edge, checks the ceiling over the head of a bed (1.3 m to
  sit up) and where you stand at a wardrobe, shelf unit or worktop (1.8 m). Both heights are in
  Settings.
- *Seed:* the Loft now has walls (copied from the floor below, estimated) and two slopes on the
  front and back walls: knee wall 90 cm, pitch 35°, flat ceiling 2.2 m. Measure markers are on
  the plan.

**Chimney breast** (catalogue item, structure). A masonry box fixed to a wall, up to the ceiling,
with width, depth and height you can type. The seed has one on each chimney breast of the first and
second floors, marked as estimated; *I have measured it* in the item panel clears the mark (typing a
size does too). The existing small solid blocks in the wall graph are unchanged.

**Kitchen onto the stairs** (rule `fire-escape`). If a kitchen (or an open-plan room with cooking in
it) opens straight onto the hall or stairs a bedroom uses to get out, Advice says so: an info note
when the opening is a door ("check it is a fire door"), a warning when it is a cased opening with
no door. Guidance only, not a compliance check.
