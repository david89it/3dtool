import type { Level } from '../types';

/** Which floor of the house an idea is for. */
export type FloorKind = 'ground' | 'first' | 'half' | 'second' | 'loft';

export interface Built {
  level: Level;
  /** Steps that could not be done because that part of the floor has been changed. */
  skipped: string[];
}

/** One layout idea: a whole new arrangement of a floor, built from that floor's main layout. */
export interface IdeaDef {
  floor: FloorKind;
  /** Short, lower-case, used in file names. */
  slug: string;
  /** What she sees in the layout pill after "Idea · ". At most 40 characters. */
  name: string;
  /** One plain sentence. */
  summary: string;
  build: (main: Level) => Built;
}
