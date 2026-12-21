// Data model from the brief, section 2. Implemented exactly; every extension
// is marked EXTENSION with the reason.

export type Id = string;
export type Vec2 = { x: number; y: number }; // mm, plan space, y down

export interface Project {
  version: 1;
  name: string;
  levels: Level[];
  catalogueOverrides: CatalogueItem[]; // user-created items
  // EXTENSION: her own values for the layout rules (brief §5: "every value is
  // editable in settings"), keyed by rule id then param name, in mm (or a
  // plain factor where the rule says so). Saved with the project so undo
  // and file export include them. Missing = UK default from the registry.
  ruleOverrides?: Record<string, Partial<Record<string, number>>>;
  // EXTENSION (phase 6, compare mode): which option of each floor is shown,
  // keyed by Level.scheme.group. Missing means the first option.
  activeSchemes?: Record<Id, Id>;
  // EXTENSION (seed updates): which version of the starting plan this project last took
  // updates from (see src/model/seedRefresh.ts). Missing = a plan saved before updates existed.
  // Only the owners' own plan has it; a plan started empty never does.
  seedRevision?: number;
  // EXTENSION (materials and paint): saved colour schemes ("finish schemes", not
  // the floor "options" above). Each keeps a room's floor, wall, ceiling and
  // woodwork finish, keyed by ROOM NAME so a scheme saved on one option can be
  // applied to any other option or floor with the same room names.
  schemes?: FinishScheme[];
  // EXTENSION (costs): her own prices for the budget and shopping list. A missing price
  // stays unset (no built-in guesses); missing quantity settings use defaults from src/model/costs.ts.
  costSettings?: Partial<CostSettings>;
  // EXTENSION (report a problem): the email address problem reports go to. Set ONLY by the
  // encrypted seed (scripts/encrypt-seed.mjs, from the REPORT_EMAIL secret), so it never appears
  // in the public code. Settings -> "Problem reports go to" overrides it per browser.
  reportTo?: string;
  // EXTENSION (moodboards): inspiration photos she used to get a colour scheme from Claude, each
  // kept as a small compressed thumbnail with the palette Claude proposed. Not used for rendering.
  moodboards?: Moodboard[];
}

// EXTENSION: see Project.moodboards. `thumb` is a small JPEG data URL (about 160 px wide).
export interface Moodboard {
  id: Id;
  name: string;
  thumb: string;
  palette: { name: string; hex: string }[];
  at: number; // when it was used (ms since 1970)
}

// EXTENSION: see Project.costSettings. Money is in pounds.
export interface CostSettings {
  paintPerLitre?: number; // £ per litre of paint; unset until she types one
  coverage: number; // m² one litre covers, for one coat
  coats: number; // coats on walls and ceilings
  flooringWastagePct: number; // extra flooring to buy for cuts, in %
  contingencyPct: number; // spare money on top of the total, in %
  floorPerM2: Record<string, number>; // £ per m² for each floor finish id
}

// EXTENSION: see PlacedItem.status.
export type ItemStatus = 'idea' | 'shortlisted' | 'bought';

// EXTENSION: see Project.schemes. A missing field means "the default", so
// applying the scheme clears that override in the target room.
export interface FinishScheme {
  id: Id;
  name: string;
  rooms: Record<string, RoomFinishes>;
}

/** How wooden boards are laid. */
export type FloorPattern = 'straight' | 'wide' | 'herringbone' | 'chevron' | 'parquet';
/** Direction the boards run, in degrees from along the room's x axis. */
export type FloorAngle = 0 | 45 | 90;

export interface RoomFinishes {
  floor?: string;
  // EXTENSION (floor patterns): kept with the floor, so a colour scheme brings the laying back too.
  pattern?: FloorPattern;
  angle?: FloorAngle;
  walls?: string;
  ceiling?: string;
  woodwork?: string;
}

export interface Level {
  id: Id;
  name: string; // "First floor", "Second floor", "Loft"
  elevation: number; // mm, floor level relative to the entrance
  ceilingHeight: number; // mm, default per room can override
  underlay?: Underlay;
  nodes: WallNode[];
  walls: Wall[];
  rooms: Room[]; // derived from the wall graph, user can name
  items: PlacedItem[];
  stairs: Stair[];
  // EXTENSION: "measure me" pins (brief §6 asks for a visible marker on every
  // unknown: chimney breast depth, radiator positions, the loft note...).
  // Free-floating pins are the simplest way to show them without inventing
  // fields on every object.
  markers?: Marker[];
  // EXTENSION: true while elevation/ceilingHeight are seed guesses (§6).
  // Cleared as soon as she types a value.
  estimated?: boolean;
  // EXTENSION (phase 6, compare mode, shown to her as "layouts"): set when
  // this floor has several layouts. `group` is the id of the original floor;
  // `name` is "Layout A"... (older plans: "Option A"). A layout is a whole copy
  // of the floor: walls, openings, items, notes, finishes. The first one in
  // project order is the floor's main layout.
  scheme?: { group: Id; name: string };
  // EXTENSION (scan import): line drawing from a DXF export (a LiDAR scan
  // app's floor plan, or a surveyor's CAD file), in plan mm. Drawn faintly
  // under the walls; wall drawing snaps to its line ends. Walls are not
  // built from it automatically: CAD lines are not a wall graph.
  vectorUnderlay?: VectorUnderlay;
  // EXTENSION (engineer and landlord pack): notes pinned to the plan, so the
  // owners can brief the structural engineer ("is this a chimney breast?",
  // a measured length, an arrow to a wall). Drawn at a constant screen size
  // over the plan and listed in the print pack.
  notes?: PlanNote[];
  // EXTENSION (multi-select and groups): named sets of furniture ("Dining
  // set") that select, move, turn, duplicate and delete as one. An item is in
  // at most one group; a group has at least two members (a smaller one is
  // dissolved by src/model/groups.ts `pruneGroups`, which every edit runs).
  groups?: ItemGroup[];
  // EXTENSION (drawing comments for Claude): freehand marks and numbered
  // comments she draws on top of this layout, then sends to Claude as a
  // picture plus text. Kept per layout, so a copy of a layout carries them.
  markup?: Markup;
}

// EXTENSION: see Level.markup.
export interface Markup {
  strokes: Stroke[];
  notes: MarkupNote[];
}

// EXTENSION: see Level.markup. `points` are x,y pairs in plan mm, so a mark
// stays put when she pans or zooms. `width` is the pen width in mm.
export interface Stroke {
  id: Id;
  points: number[];
  color: string;
  width: number;
}

// EXTENSION: see Level.markup. A numbered pin with a comment. `n` counts
// 1, 2, 3 within the layout; `done` greys it out.
export interface MarkupNote {
  id: Id;
  n: number;
  at: Vec2;
  text: string;
  color: string;
  createdAt: number;
  done?: boolean;
}

// EXTENSION: see Level.groups.
export interface ItemGroup {
  id: Id;
  name: string;
  itemIds: Id[];
}

// EXTENSION: see Level.notes. `pos` is the note's anchor (a text note's pin,
// the start of a measure or arrow), `to` is the far end of a measure or an
// arrow. A measure shows its own length, so `text` is an optional comment.
export interface PlanNote {
  id: Id;
  kind: 'note' | 'measure' | 'arrow';
  pos: Vec2;
  to?: Vec2;
  text?: string;
  color?: string; // hex; each kind has its own default colour
}

// EXTENSION: see Level.vectorUnderlay.
export interface VectorUnderlay {
  name: string;
  /** Line segments [x1, y1, x2, y2] in plan mm. */
  segments: [number, number, number, number][];
}

// EXTENSION: see Level.markers.
export interface Marker {
  id: Id;
  pos: Vec2;
  text: string;
}

export interface Underlay {
  imageDataUrl: string;
  scaleMmPerPx: number; // from two-point calibration
  offset: Vec2;
  rotationDeg: number;
  opacity: number; // 0..1
  locked: boolean;
}

export interface WallNode {
  id: Id;
  pos: Vec2;
}

export type WallKind = 'external' | 'internal' | 'party';
export type Structural = 'unknown' | 'loadBearing' | 'nonLoadBearing';

export interface Wall {
  id: Id;
  a: Id;
  b: Id; // node ids; walls form a graph, shared nodes move together
  thickness: number; // mm; default 100 internal, 330 external solid brick
  height?: number; // falls back to level ceiling height
  kind: WallKind;
  structural: Structural; // user-set, never inferred as safe
  openings: Opening[];
  // EXTENSION: true while position/length/thickness come from the agent's
  // not-to-scale plan. Shown as "≈" on the dimension label until she edits
  // or confirms it.
  estimated?: boolean;
  // EXTENSION (materials and paint): paint or finish for each face of the
  // wall, overriding the room's wall finish on that face only (a feature
  // wall). A value is a finish id (src/view3d/finishes.ts), a paint id
  // (src/model/palette.ts) or a hex colour. L and R are the left and right
  // of the wall as drawn from node a to node b.
  faces?: { L?: string; R?: string };
  // EXTENSION (variant layouts): what the wall is made of when it is not
  // plain plaster: 'glassBlock' is a glass-brick wall, 'glazedScreen' a
  // slim steel-framed glass partition (Crittall style). Missing means solid.
  infill?: WallInfill;
}

export type WallInfill = 'glassBlock' | 'glazedScreen';
export type DoorStyle = 'hinged' | 'sliding' | 'pocket' | 'bifold';

/** EXTENSION (arched openings): top shape. 'arch' is a round-headed arch (half an ellipse, a semicircle on a narrow opening), 'segmental' a shallow curve. */
export type HeadShape = 'square' | 'arch' | 'segmental';

export type OpeningType = 'door' | 'window' | 'bayWindow' | 'opening';

export interface Opening {
  id: Id;
  type: OpeningType; // 'opening' = cased opening, no leaf
  offset: number; // mm from node a along the wall to the opening's near edge
  width: number; // mm
  height: number; // mm
  sill: number; // mm, 0 for doors and openings
  swing?: { hinge: 'start' | 'end'; side: 'left' | 'right'; angle: number }; // doors only
  // EXTENSION: same meaning as Wall.estimated.
  estimated?: boolean;
  // EXTENSION: true for openings already in the flat (from the seed). The
  // structural badge (brief §3 phase 2) is about openings she cuts, so it
  // needs to tell new from existing. Moving or enlarging one clears it.
  existing?: boolean;
  // EXTENSION: she chose to allow piers under 100 mm in a structural wall
  // (brief: "with an override and a warning").
  nibOverride?: boolean;
  // EXTENSION (fire escape check): she marked this door as the front door of
  // the flat, so the "way out" rule knows where the escape route ends. When no
  // opening is marked the rule guesses (see src/rules/escape.ts).
  isEntrance?: boolean;
  // EXTENSION (variant layouts): how a door opens. Missing means 'hinged'
  // (uses swing). 'sliding' slides along the wall face, 'pocket' slides into
  // the wall, 'bifold' folds to one side. Doors only.
  style?: DoorStyle;
  // EXTENSION (variant layouts): the door leaf is glass (steel or timber framed).
  glazed?: boolean;
  // EXTENSION (arched openings): the shape of the top. Missing means square. `height` stays the
  // crown (the top of the curve); the curve starts below it (see src/geometry/openingHead.ts).
  head?: HeadShape;
}

export interface Room {
  id: Id;
  name: string;
  boundary: Id[];
  ceilingHeight?: number;
  floorFinish?: string; // swatch id from src/view3d/finishes.ts
  // EXTENSION: brief phase 5 asks for a finish per room for floor AND walls;
  // the model only had floorFinish. Swatch id from src/view3d/finishes.ts.
  wallFinish?: string;
  // EXTENSION (materials and paint): ceiling paint (paint id or hex); white
  // when missing.
  ceilingFinish?: string;
  // EXTENSION: colour (paint id or hex) for the skirting, door leaves and
  // frames and window frames in this room; the standard white when missing.
  woodworkColor?: string;
  // EXTENSION (floor patterns): how a wood floor is laid, and the direction it runs. Only
  // wood floors use them (src/model/floorPatterns.ts). Missing = the pattern the chosen
  // floor finish has by itself (straight boards, or herringbone for the herringbone floor),
  // so projects saved before this field existed look the same.
  floorPattern?: FloorPattern;
  floorAngle?: FloorAngle;
  // EXTENSION (sloped ceilings, loft): up to two roof slopes. Each rises from one of
  // the room's walls (the low side) at its pitch, starting at the knee-wall height
  // there, until it meets the flat ceiling (`ceilingHeight`). See src/geometry/roof.ts.
  slopes?: RoomSlope[];
}

// EXTENSION: see Room.slopes. `wallId` is the wall the roof comes down to; `kneeHeight`
// is how tall the wall is where the slope starts (mm); `pitchDeg` is the angle of the
// roof above level. `estimated` lists the values still guessed ('knee', 'pitch'): each
// shows "≈" until she types a value for it.
export interface RoomSlope {
  id: Id;
  wallId: Id;
  kneeHeight: number;
  pitchDeg: number;
  estimated?: ('knee' | 'pitch')[];
}

export interface PlacedItem {
  id: Id;
  catalogueId: string;
  pos: Vec2; // centre
  rotationDeg: number; // snaps to 90 by default, free with a modifier
  dims: { w: number; d: number; h: number }; // copied from catalogue, editable
  state?: string; // e.g. Murphy bed 'folded' | 'deployed'
  mountedTo?: { wallId: Id; offset: number }; // wall-hung items
  // EXTENSION: "lock" (brief phase 3): a locked item can't be moved, resized
  // or rotated by drag or by a rule fix until unlocked.
  locked?: boolean;
  // EXTENSION: numbers for parametric items (catalogue `builder`), e.g. the
  // opening a bookcase surround frames: { gapW, gapH } in mm; the USM grid { cols, rows }; and
  // `lift`, how far (mm) the whole piece is raised off the floor (a speaker on a unit, a ceiling projector).
  params?: Record<string, number>;
  // EXTENSION: painted finish colour (hex) chosen for this piece; applies to
  // its painted/timber parts (tokens joinery, cabinet, wood, white).
  finish?: string;
  // EXTENSION (AI furnishing, moodboards): a colour (hex) for this piece's main body materials
  // (fabric, rug, upholstery), the per-piece version of CatalogueItem.tint. `finish` still wins.
  tint?: string;
  // EXTENSION (costs): what it costs and where to get it, for the budget and
  // shopping list. `price` is £ for one; `status` is missing while it is an idea.
  price?: number;
  supplier?: string;
  link?: string;
  status?: ItemStatus;
  // EXTENSION (chimney breasts, measure me): true while the size is a guess from the
  // plan or photos. Shown as an amber note in the item panel until she confirms it.
  estimated?: boolean;
}

// Convention (not specified in the brief, recorded in DECISIONS.md):
// pos is the centre; `length` runs along the stair's local x axis and the
// arrow (direction of travel, up or down) points towards local +x before
// rotation. rotationDeg is clockwise on screen, like everything else.
export interface Stair {
  id: Id;
  pos: Vec2;
  rotationDeg: number;
  width: number;
  length: number;
  toLevelId: Id;
  direction: 'up' | 'down';
}

export interface CatalogueItem {
  id: string;
  name: string;
  aliases: string[];
  category:
    | 'sleep'
    | 'sit'
    | 'table'
    | 'storage'
    | 'kitchen'
    | 'bath'
    | 'utility'
    | 'lighting'
    | 'decor'
    | 'av'
    | 'structure';
  defaultDims: { w: number; d: number; h: number };
  resizable: { w?: [number, number]; d?: [number, number]; h?: [number, number] };
  mount: 'floor' | 'wall' | 'ceiling';
  geometry: PrimitivePart[];
  states?: Record<string, { dims: { w: number; d: number; h: number }; geometry: PrimitivePart[] }>;
  clearance: Clearance[];
  rules?: RuleRef[];
  // EXTENSION: name of a parametric shape builder (src/catalogue/builders.ts)
  // for items whose parts must not simply stretch when resized, such as a
  // bookcase surround whose middle gap must stay the size of the opening.
  builder?: string;
  // EXTENSION: the piece comes in a left- and a right-handed version (a corner sofa's chaise). The text is the
  // button that swaps it; a placed piece sets `params.mirror = 1` for the other hand (parts flipped across its width).
  handed?: string;
  // EXTENSION: a colour (hex) for the item's main body materials (fabric, wood,
  // joinery, cabinet, rug...), set for items made from a description such as
  // "tan leather". A piece's own `finish` still wins. See colors.ts `overrideColor`.
  tint?: string;
  // EXTENSION: where an item made from a description or an image link came
  // from, so the item panel can show the link and say how sure the size is.
  // EXTENSION: kind 'link' is a shop product page whose stated sizes were read
  // by Claude (sizeConfidence 'stated'); `url` is then the page address.
  source?: { kind: 'description' | 'image' | 'link' | 'photo'; text?: string; url?: string; sizeConfidence: string };
  // EXTENSION (costs): a default price in £ for her own items, copied onto a
  // piece when she places it.
  price?: number;
  // EXTENSION (round pieces): drawn as a circle on the plan and sized by one
  // diameter. Missing = worked out from the shape (a full-size cylinder).
  round?: boolean;
  // EXTENSION (measure me): a note shown in the item panel for items whose real size
  // has to be taken on site (a chimney breast).
  measureNote?: string;
}

export interface PrimitivePart {
  shape: 'box' | 'cylinder';
  pos: [number, number, number];
  size: [number, number, number];
  colorToken: string;
}

export interface Clearance {
  side: 'front' | 'back' | 'left' | 'right' | 'all';
  min: number;
  ideal: number;
  reason: string;
  dynamic?: 'doorSwing' | 'drawerPull' | 'deploy';
}

export type RuleRef = string;
