# Flat Planner v2: the design-first rebuild

The source is docs/ux-frontier-assessment.md, with screenshots in docs/ux-frontier/. The owner agreed to all of it except the "live design coach", which is skipped.

## Goal
She (a designer and a non-coder, on MacBook and iPad) should be blown away. The app must feel like a premium, calm, design-first tool, comparable to Figma, Linear or Apple apps, not a dev tool. All existing capability stays, but survey/engineering detail is progressively disclosed.

## Target information architecture
- **One slim top bar:** project name · floor tabs · "Ask or search…" bar (the command palette, plus natural-language AI commands when a Claude key is set) · Undo/Redo · Share · Menu (everything else: File, Versions, Settings, Units, Help, Report).
- **Three modes:** Plan (walls, doors, rooms) · Furnish & finish (furniture, floor/wall finishes, colour schemes) · 3D (overview, walk, photo).
- **Overlays, not modes:** Checks (rules; a badge count, opened as a panel or popover) · Budget · Layouts (the existing pill).
- **Design / Survey switch:** Design is the default. It hides ≈ measurement chips, "?" pins, the trace ghost text and the plan-image/scale/rotate controls. Survey shows them all.
- **Finishes** live in the room's details panel (Furnish & finish), and are also reachable in 3D.
- **Item details:** look and size first; Cost/Shop/Link folded into a collapsed "Buying" section.
- **Hidden or automatic:** Fast/Beautiful becomes automatic (device-based), with an override in Menu > Settings. Daylight/Sun hours is collapsed. "Start again from the agent's plan" moves to Advanced. The Claude-key note is shown only in onboarding/Settings.
- **The Claude key is a core experience:** first-run onboarding offers a "Connect Claude" step. AI entry points are visible and feel first-class, and say "Connect Claude to use this" when there is no key.

## Build waves (at most 2 agents at a time)
1. **A, Shell and IA:** the top bar, the three modes, the overlays, the Design/Survey switch, finishes in the room details, the item-panel order, the budget headline fix, and design tokens with a visual polish (type scale, spacing, colour, radius, motion).
1. **B, 3D delight:**
   - walk mode starts inside a room at eye height;
   - a smart camera (3 good stills per room);
   - furniture colours/materials instead of grey;
   - a softer ground and shadow;
   - automatic quality;
   - a better 3D default camera;
   - Claude-key onboarding plumbing (a shared `useClaude()` status hook).
2. **C, AI magic:**
   - "Furnish this room": a sentence goes to Claude, which returns a ghost layout to accept or reject;
   - moodboard → finishes: drop a photo, Claude proposes a colour scheme, with a before/after;
   - natural-language commands in the Ask bar.
2. **D, Onboarding and starters:**
   - room starter layouts (living, bedroom, dining, office);
   - a learn-by-doing first-run tour;
   - a look-book share (a PNG/PDF of the photos plus the plan);
   - a final consistency pass.
