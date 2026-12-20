# Architecture

A short map of the code and the habits that keep it easy to change. Start with
`HANDOVER.md` for the product context; this file is about where things live.

## Folders

| Folder | What lives there |
| --- | --- |
| `src/model` | Types (`types.ts`), the zustand store (`store.ts`), undo history, units, schemes, costs, notes, repair of damaged plans. Storage is split by job: `savedProject.ts` (read the stored plan and settings), `autosave.ts` (write as it changes), `projectFile.ts` (save and open files); `persistence.ts` re-exports all three and decides what the app opens on. Version history: `versions.ts` (logic), `versionImages.ts`, `versionJobs.ts` (IndexedDB jobs). Seed project: `seed.ts` with small builders in `seedBuild.ts`. |
| `src/geometry` | Pure maths on plans: wall graph, joints, rooms, openings, dimensions, snapping, roof slopes. No React. |
| `src/catalogue` | Furniture as data. `data/<category>.ts` hold the items, `data/helpers.ts` the shared clearance helpers, `items.ts` joins them into `CATALOGUE`. `parts.ts` (shape helpers), `builders.ts` (parametric items), `catalogue.ts` (lookup, states, footprints). |
| `src/editor2d` | The Konva plan. Plan mode's select tool (`tools/planSelectTool.ts`) hands a press to the opening tool when it lands on a door or window and to the wall select tool otherwise. `PlanCanvas.tsx` owns the state; `canvas/` holds its hooks and pieces (`usePointerHandlers`, `useViewport`, `useCanvasApi`, `PlanStage`, `LabelEditor`, `CalibrationDialog`, `cursor`, `tools.ts` for tool lookup); `tools/` has one handler per tool; `layers/` draws one layer each. |
| `src/rules` | Layout rules. `groups/<group>.ts` hold the rules, `registry.ts` joins them, `types.ts` and `helpers.ts` are shared, `engine.ts` runs them, `fixers.ts` nudges items. |
| `src/ui` | Panels and dialogs. Big panels are folders of one component per section: `inspector/`, `itempanel/`, `budget/`, `topbar/`, `checks/`, `leftpanel/`, `settings/`. The top-level file (`Inspector.tsx`, `ItemPanel.tsx`, `BudgetPanel.tsx`, `TopBar.tsx`) only chooses and composes. `TopBar.tsx` is row 1 (name, floors, Ask bar, undo/redo, Share, Menu); `ModeBar.tsx` is row 2 (Plan / Furnish & finish / 3D, Design-Survey, Checks, Budget). Overlays (Checks, Budget) have small state files (`checksUi.ts`, `budgetUi.ts`); `viewMode.ts` is Design/Survey (per browser). Styling: `tokens.css` (type, spacing, colour, radii, elevation, motion), `styles.css` (older component rules), `controls.css` (buttons, segmented, fields, menus), `shell.css` (bars, Checks). |
| `src/print` | The engineer and landlord pack. `PrintPack.tsx` composes; `usePackState.ts` has the data hooks; `pages/` is one component per page; `pack.ts` and `compare.ts` are pure logic. |
| `src/view3d` | 3D scene, walk physics, finishes. Smart camera maths `cameraViews.ts` (walk start, room stills), `overviewFit.ts` (overview camera), `itemLooks.ts` (default furniture materials), `quality.ts` (automatic quality), `ViewsPanel`, `WalkMiniPlan`. Depth ties: `depthOrder.ts` (layer order, near/far), `coplanar.ts` (finds surfaces that would flicker, used by tests), `flatGeometry.ts` (floors, ceilings, doorway strips), `rugStack.ts`. |
| `src/advice`, `src/report`, `src/import`, `src/sitemeasure` | Optional Claude advice (`claudeStatus.ts`: the shared `useClaude()` entry point), report-a-problem, scan and DXF import, on-site measuring. |
| `src/starters`, `src/tour`, `src/lookbook` | Room starters (`recipes.ts` layouts as data, `plan.ts` deterministic rule-checked placement), the first-run tour steps (pure), and the look-book (`data.ts` pure, media hook, pages). Their UI is `ui/starters/`, `ui/Tour.tsx` and `lookbook/Lookbook.tsx`. |
| `src/ai` | The AI features. Pure halves (`roomContext`, `furnishModel`, `moodModel`, `commandModel`, `commandApply`, `space`) are unit-tested with mocked Claude answers; the callers (`furnishRoom`, `moodRequest`, `commandRun`) use `claudeClient.askClaudeJson`. Floating pieces: `AiLayer` (mounted in `App`), `FurnishBar`, `MoodBar`, `MoodDialog`, `AiGhosts` (on the plan), `FurnishRoomBox` (room panel). `register.ts` plugs the entries into the Ask bar. |
| `e2e` | One Playwright spec per feature. |

## Conventions

- **File size.** Aim for under about 300 lines per file and under about 80
  lines per function or component. Data files (catalogue) are the exception,
  but keep them one category each. When a file grows past that, split it by
  job, not by line count.
- **Small blocks.** A component renders one thing. Logic that is not about
  drawing goes in a hook (`useX.ts`) or a plain function next to it. Pure
  logic (maths, formatting, diffing) belongs in `geometry/`, `model/` or a
  `*.ts` file with a unit test, not in a component.
- **Public import paths stay stable.** When you split a file, either keep the
  old file as the entry that composes or re-exports, or update every import.
  `model/persistence.ts` and `rules/registry.ts` are examples.
- **Tests and test IDs.** Do not rename `data-testid` values or UI text in a
  refactor. `npx tsc -b && npx vitest run` after every step, the full
  Playwright run before finishing.
- **Dead code.** Search with grep (src, e2e, scripts) before removing an
  export. Prefer deleting to commenting out.

## Where new things go

- **A layout rule.** Add an entry to the right file in
  `src/rules/groups/` (or a new group file, then add it to `registry.ts`).
  List its id in the `rules` of the catalogue items it applies to. Add a
  passing and a failing case to `src/rules/rules.test.ts`. See README "How to
  add a rule".
- **A catalogue item.** Add it to the category file in
  `src/catalogue/data/`. Use `bedItem` / `kitchenItem` and the clearance
  helpers from `data/helpers.ts` where they fit. See README "How to add a
  catalogue item".
- **An inspector section.** A new component in `src/ui/inspector/` (walls,
  rooms, notes, markers, the floor panel) or `src/ui/itempanel/` (placed
  items), then render it from the parent file.
- **A page in the print pack.** A component in `src/print/pages/` that takes
  the `PackModel` (`pages/model.ts`), then add it to `PrintPack.tsx`.
- **A canvas behaviour.** A new tool goes in `src/editor2d/tools/` and in the
  table in `canvas/tools.ts`. Pointer, wheel or keyboard handling goes in a
  hook in `src/editor2d/canvas/`, not back into `PlanCanvas.tsx`.
- **A top-bar button or menu entry.** `src/ui/topbar/` (`AppMenu.tsx` for the Menu, `ShareMenu.tsx` for Share). Keep the bar to name, floors, Ask bar, undo/redo, Share and Menu.
- **A starter layout.** Add a `Variant` to `src/starters/recipes.ts` (pieces in a wall frame), and a case to `starters.test.ts`. Rooms are matched by name in `roomKindOf`.
- **A tour step.** Add a `TourStep` to `src/tour/steps.ts` with a `done` check on `TourSnap`, and a case to `steps.test.ts`.
- **Furniture someone proposes.** Set `useAiUi.furnish` (`src/ai/aiUi.ts`) with draft layouts; `AiGhosts` and `FurnishBar` draw and keep them. Do not draw your own preview.
- **A feature in the Ask or search bar.** Call `registerAskExtension` (`src/ui/askBar.ts`) once at start-up: `commands()` adds palette actions, `freeText(query)` offers to handle typed words (shown as an *Ask* row).
- **A new AI action for the Ask bar.** Add its type to `ACTION_TYPES` and the schema in `ai/commandModel.ts`, handle it in `planActions` (`ai/commandApply.ts`; check everything, push a plain reason to `skipped`) and add cases to `commands.test.ts`. Never give Claude an action that can change walls or structure.
- **Survey-only detail.** Read `useSurvey()` / `isSurvey()` (`src/ui/viewMode.ts`); Design is the default and must stay calm.
- **A design token.** `src/ui/tokens.css`; use the variables in new CSS rather than raw colours.
- **Layouts (alternatives of a floor).** Pure helpers in `src/model/layouts.ts` (on top of `schemes.ts`); the pill, compare view and their actions in `src/ui/layouts/`.
- **Layout ideas.** Pure generators in `src/model/variants/` (builder `kit.ts`, one file per floor exporting a `…Base` plan builder; the furnished schemes are in `interior.ts` (first floor, with the shared music wall) and `loft.ts`, the half-landing and second floor are finished in place in their own files, `addLayoutIdeas` in `index.ts` replaces earlier "Idea · " layouts); the action is `addIdeaLayouts` in `src/ui/layouts/layoutActions.ts`. Pictures: `docs/variants/`.
- **A saved-data change.** Types in `model/types.ts` (mark new fields
  `EXTENSION:`), repair in `model/repair.ts`, and a test.

## Still large

Files or functions still over the guide, kept because they are cohesive:
`model/costs.ts`, `model/store.ts`, `editor2d/guides.ts`,
`editor2d/layers/OverlayLayer.tsx` (each 370 to 425 lines), and a few long
JSX components (`VersionsPanel`, `ReportDialog`, `OpeningPanel`,
`SiteMeasure`, `FurnishPanel`, `topbar/FileMenu`, `usePointerHandlers`). Split
them along the same lines when you next change them.
