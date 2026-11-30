// Select in Plan: a door, window or opening is picked and dragged along its wall by the opening
// tool; anything else (walls, corners, rooms, notes, pins) is the wall select tool's job. A press
// is handled by one of them from its start to its end.

import { openingSelectTool, pressIsOnOpening } from './openingTools';
import { selectTool } from './selectTool';
import type { ToolHandler } from './types';

let active: ToolHandler = selectTool;
let pressed = false;

export const planSelectTool: ToolHandler = {
  reset() {
    pressed = false;
    active = selectTool;
    selectTool.reset?.();
    openingSelectTool.reset?.();
  },
  down(ctx, p) {
    pressed = true;
    active = pressIsOnOpening(ctx, p) ? openingSelectTool : selectTool;
    active.down(ctx, p);
  },
  move(ctx, p) {
    if (pressed) return active.move(ctx, p);
    // Hovering: highlight whatever a press would pick.
    (pressIsOnOpening(ctx, p) ? openingSelectTool : selectTool).move(ctx, p);
  },
  up(ctx, p) {
    pressed = false;
    active.up(ctx, p);
    active = selectTool;
  },
  dbl(ctx, p) {
    if (!pressIsOnOpening(ctx, p)) selectTool.dbl?.(ctx, p);
  },
  escape(ctx) {
    pressed = false;
    active.escape?.(ctx);
    active = selectTool;
  },
};
