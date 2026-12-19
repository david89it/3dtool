// Shared three.js materials. Created once and reused by every mesh, so
// switching floors or editing a wall never piles up GPU objects.

import * as THREE from 'three';
import { drawFinish, findFinish, FLOOR_FINISHES, findSurface, surfaceColor, type Finish } from './finishes';
import type { FloorPattern, Room } from '../model/types';
import { effectiveAngle, effectivePattern } from '../model/floorPatterns';
import { PATTERN_ROTATION, PATTERN_TILE_M } from './floorTextures';
import { FLOOR_BUMP, hasFloorBump, paintFloorBump } from './floorFinishData';
import { proceduralTexture, type TextureKind } from './proceduralTextures';
import { DEPTH, tokenDepth, wallDepth } from './depthOrder';
import { GLASS_BLOCK_MM, paintGlassBlock, paintGlassBlockAlpha } from './glassData';

interface Token {
  color: string;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  emissive?: string;
  /** Generated surface texture (grain, weave, speckle) and how strongly it bumps. */
  tex?: TextureKind;
  bump?: number;
  /** A clear glossy layer on top, for glazed ceramic and varnish. */
  clearcoat?: number;
}

const TOKENS: Record<string, Token> = {
  wood: { color: '#b58a58', roughness: 0.55, tex: 'wood', bump: 0.25, clearcoat: 0.25 },
  fabric: { color: '#b4ada1', roughness: 1, tex: 'fabric', bump: 1.2 },
  linen: { color: '#f1eee7', roughness: 1, tex: 'fabric', bump: 0.8 },
  white: { color: '#f2f2ef', roughness: 0.7 },
  metal: { color: '#c3c6cb', roughness: 0.28, metalness: 0.95 },
  dark: { color: '#3a3d42', roughness: 0.6 },
  stone: { color: '#a39d92', roughness: 0.75, tex: 'stone', bump: 0.5 },
  glass: { color: '#d6e8f2', roughness: 0.02, opacity: 0.16, clearcoat: 1 },
  green: { color: '#5b8a4b', roughness: 0.9 },
  ceramic: { color: '#fafafa', roughness: 0.15, clearcoat: 1 },
  worktop: { color: '#e8e5de', roughness: 0.3, tex: 'stone', bump: 0.15, clearcoat: 0.6 },
  cabinet: { color: '#e5e2da', roughness: 0.45, clearcoat: 0.3 },
  mirror: { color: '#e8eef2', roughness: 0.02, metalness: 1 },
  screen: { color: '#0e1014', roughness: 0.12, clearcoat: 1 },
  shade: { color: '#f3eadb', roughness: 0.9, emissive: '#3a3226' },
  rug: { color: '#9a8e7e', roughness: 1, tex: 'fabric', bump: 1.6 },
  plaster: { color: '#efede8', roughness: 0.95, tex: 'plaster', bump: 0.3 },
  water: { color: '#9fcbe3', roughness: 0.05, opacity: 0.6, clearcoat: 1 },
  art: { color: '#c46a4a', roughness: 0.8 },
  custom: { color: '#9fb3c8', roughness: 0.7 },
  door: { color: '#f6f5f1', roughness: 0.55 },
  // Black steel glazing frames (glazed doors and screens), and the glass of a glazed door: clear with a slight green-blue tint.
  steel: { color: '#1d1f22', roughness: 0.42, metalness: 0.55 },
  doorGlass: { color: '#cfe4ea', roughness: 0.03, opacity: 0.22, clearcoat: 1 },
  frame: { color: '#f4f4f1', roughness: 0.5 },
  stair: { color: '#c9b08a', roughness: 0.6, tex: 'wood', bump: 0.25 },
  masonry: { color: '#e9e6df', roughness: 0.95, tex: 'plaster', bump: 0.4 },
  joinery: { color: '#e7e1d6', roughness: 0.45, clearcoat: 0.2 },
  hinoki: { color: '#dcc092', roughness: 0.6, tex: 'wood', bump: 0.25 },
  // Defaults for furniture (see itemLooks.ts): a pale oak, a darker walnut, upholstery in
  // warm neutrals, and metal that is brushed or brass rather than mirror-bright.
  oak: { color: '#cfa972', roughness: 0.5, tex: 'wood', bump: 0.25, clearcoat: 0.2 },
  walnut: { color: '#80583a', roughness: 0.5, tex: 'wood', bump: 0.25, clearcoat: 0.25 },
  oatmeal: { color: '#cdc1aa', roughness: 1, tex: 'fabric', bump: 1.2 },
  stonegrey: { color: '#aba59b', roughness: 1, tex: 'fabric', bump: 1.2 },
  sage: { color: '#97a68c', roughness: 1, tex: 'fabric', bump: 1.2 },
  clay: { color: '#b98462', roughness: 1, tex: 'fabric', bump: 1 },
  charcoal: { color: '#585d63', roughness: 1, tex: 'fabric', bump: 1 },
  brushed: { color: '#c2c4c8', roughness: 0.42, metalness: 0.9 },
  brass: { color: '#c6a661', roughness: 0.32, metalness: 0.95 },
  blackmetal: { color: '#2d3034', roughness: 0.45, metalness: 0.7 },
};

/** Is there a material for this token? (For tests and the look table.) */
export const hasToken = (token: string): boolean => token in TOKENS;

const tokenCache = new Map<string, THREE.Material>();

/** One physically based material from a token, optionally repainted in `hex`. */
function buildMaterial(t: Token, hex: string | undefined, units: number): THREE.MeshStandardMaterial {
  const glassy = t.opacity !== undefined;
  const params = {
    color: hex ?? t.color,
    roughness: hex ? Math.min(0.6, t.roughness ?? 0.6) : (t.roughness ?? 0.8),
    metalness: hex ? 0 : (t.metalness ?? 0),
    transparent: glassy,
    opacity: t.opacity ?? 1,
    emissive: t.emissive ?? '#000000',
    depthWrite: !glassy,
    // Layers win depth ties in a fixed order (see depthOrder.ts): a piece over the wall it sits flush
    // with, woodwork over walls, glass under its frame. Units only, no slope factor, so a surface seen
    // at a grazing angle is never pulled through the wall in front of it.
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: units,
  };
  const m = t.clearcoat ? new THREE.MeshPhysicalMaterial({ ...params, clearcoat: t.clearcoat, clearcoatRoughness: 0.08 }) : new THREE.MeshStandardMaterial(params);
  const tex = t.tex ? proceduralTexture(t.tex) : null;
  if (tex) {
    m.map = tex;
    m.bumpMap = tex;
    m.bumpScale = t.bump ?? 0.5;
  }
  return m;
}

export function tokenMaterial(token: string): THREE.Material {
  const hit = tokenCache.get(token);
  if (hit) return hit;
  const m = buildMaterial(TOKENS[token] ?? { color: '#999999', roughness: 0.8 }, undefined, tokenDepth(token));
  tokenCache.set(token, m);
  return m;
}

const tintCache = new Map<string, THREE.Material>();

/** A token's material repainted in a piece's chosen finish colour. */
export function tintedMaterial(token: string, hex: string): THREE.Material {
  const key = `${token}|${hex}`;
  const hit = tintCache.get(key);
  if (hit) return hit;
  const m = buildMaterial(TOKENS[token] ?? { color: hex, roughness: 0.6 }, hex, DEPTH.piece);
  tintCache.set(key, m);
  return m;
}

const finishCache = new Map<string, THREE.MeshStandardMaterial>();
const woodCache = new Map<string, THREE.MeshStandardMaterial>();
const ceilingCache = new Map<string, THREE.MeshStandardMaterial>();

/** How a texture is laid: metres per copy and the turn. Wood floors take both from their pattern. */
function laying(f: Finish, pattern?: FloorPattern, angleDeg = 0): { tileM: number; rotation: number } {
  if (!pattern) return { tileM: f.tileM, rotation: f.rotation ?? 0 };
  return { tileM: PATTERN_TILE_M[pattern], rotation: PATTERN_ROTATION[pattern] + (angleDeg * Math.PI) / 180 };
}

/** One generated picture laid at its real size: UVs are metres, so one copy covers `tileM`. */
function finishTexture(f: Finish, pattern?: FloorPattern, angleDeg = 0, bump = false): THREE.Texture | null {
  if (f.kind === 'paint' || typeof document === 'undefined') return null;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  if (bump) {
    if (!paintFloorBump(ctx, f, size)) return null;
  } else drawFinish(ctx, f, size, pattern);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const { tileM, rotation } = laying(f, pattern, angleDeg);
  tex.repeat.set(1 / tileM, 1 / tileM);
  if (rotation) {
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
  }
  tex.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Floors that are not timber get a height map, so carpet, weave, studs and grout catch the light. */
function addBump(m: THREE.MeshStandardMaterial, f: Finish): void {
  if (!f.id.startsWith('floor-') || !hasFloorBump(f)) return;
  const bump = finishTexture(f, undefined, 0, true);
  if (!bump) return;
  m.bumpMap = bump;
  m.bumpScale = FLOOR_BUMP[f.kind] ?? 1;
}

export function finishMaterial(id: string, fallback: string): THREE.MeshStandardMaterial {
  const key = id || fallback;
  const hit = finishCache.get(key);
  if (hit) return hit;
  // Paint ids and hex colours are shared too: one material per colour.
  const f = findSurface(key) ?? findSurface(fallback)!;
  const map = finishTexture(f);
  const m = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : f.color,
    map,
    roughness: f.roughness,
  });
  addBump(m, f);
  finishCache.set(key, m);
  return m;
}

const wallCache = new Map<string, THREE.MeshStandardMaterial>();

/**
 * Paint or finish on a wall. Each colour gets its own depth layer, so two walls of different colours
 * that overlap at a corner (their tops are the same height) never fight; the first eight colours in
 * use have distinct layers.
 */
export function wallMaterial(id: string, fallback: string): THREE.MeshStandardMaterial {
  const key = id || fallback;
  const hit = wallCache.get(key);
  if (hit) return hit;
  const base = finishMaterial(key, fallback);
  const m = base.clone();
  m.map = base.map;
  m.polygonOffset = true;
  m.polygonOffsetFactor = 0;
  m.polygonOffsetUnits = wallDepth(key);
  wallCache.set(key, m);
  return m;
}

const floorCache = new Map<string, THREE.MeshStandardMaterial>();

/** A wood floor laid in a pattern and direction: one material per finish, pattern and direction. */
export function floorMaterial(id: string, fallback: string, pattern: FloorPattern, angleDeg: number): THREE.MeshStandardMaterial {
  const key = `${id || fallback}|${pattern}|${angleDeg}`;
  const hit = floorCache.get(key);
  if (hit) return hit;
  const f = findSurface(id) ?? findSurface(fallback)!;
  const map = finishTexture(f, pattern, angleDeg);
  const m = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : f.color, map, roughness: f.roughness });
  floorCache.set(key, m);
  return m;
}

/** The floor's material: wood is laid in the room's pattern and direction, everything else as chosen. */
export function floorSurface(room: Pick<Room, 'floorPattern' | 'floorAngle'> | undefined, finishId: string): THREE.Material {
  const kind = findFinish(finishId, FLOOR_FINISHES)?.kind;
  const pattern = effectivePattern(room, kind);
  return pattern ? floorMaterial(finishId, 'floor-pale-oak', pattern, effectiveAngle(room)) : finishMaterial(finishId, 'floor-pale-oak');
}

/** Ceilings: plain white, seen only from below. */
export const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 1, side: THREE.FrontSide });

/** Ceiling in a room's own paint (a paint id or hex), shared by colour. White or unknown gives the plain ceiling. */
export function ceilingMaterialFor(id: string | undefined): THREE.Material {
  const hex = surfaceColor(id);
  if (!id || !hex || id === 'paint-chalk-white') return ceilingMaterial;
  const hit = ceilingCache.get(hex);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 1, side: THREE.FrontSide });
  ceilingCache.set(hex, m);
  return m;
}

/** Painted woodwork (skirting, door leaves and frames, window frames): one material per colour. */
export function woodworkMaterial(hex: string): THREE.Material {
  const hit = woodCache.get(hex);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: DEPTH.woodwork });
  woodCache.set(hex, m);
  return m;
}

const blockCache: { m?: THREE.Material } = {};

/**
 * Glass bricks: a 190 mm grid, mostly clear with solid joints, slightly frosted. It lets light through
 * (the mesh casts no shadow), and sits in the glass layer of the depth order.
 */
export function glassBlockMaterial(): THREE.Material {
  if (blockCache.m) return blockCache.m;
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.38,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: DEPTH.glass,
    side: THREE.DoubleSide,
  });
  if (typeof document !== 'undefined') {
    const n = 128;
    const make = (paint: (c: CanvasRenderingContext2D, n: number) => void, srgb: boolean) => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      paint(ctx, n);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1000 / GLASS_BLOCK_MM, 1000 / GLASS_BLOCK_MM);
      t.anisotropy = 4;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    m.map = make(paintGlassBlock, true);
    m.alphaMap = make(paintGlassBlockAlpha, false);
    m.bumpMap = m.alphaMap;
    m.bumpScale = 1.2;
  }
  blockCache.m = m;
  return m;
}
