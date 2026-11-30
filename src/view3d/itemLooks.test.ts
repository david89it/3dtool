import { describe, expect, it } from 'vitest';
import { allCatalogue } from '../catalogue/catalogue';
import { CATEGORY_LOOK, ITEM_LOOK, lookToken, partMaterialKey } from './itemLooks';
import { hasToken } from './materials';

const cats = allCatalogue({ catalogueOverrides: [] } as never);
const byId = (id: string) => cats.find((c) => c.id === id)!;

describe('furniture looks', () => {
  it('every material named in the tables exists', () => {
    for (const swaps of [...Object.values(CATEGORY_LOOK), ...Object.values(ITEM_LOOK)]) for (const t of Object.values(swaps!)) expect(hasToken(t), t).toBe(true);
    for (const id of Object.keys(ITEM_LOOK)) expect(cats.some((c) => c.id === id), `unknown item ${id}`).toBe(true);
  });

  it('every part of every catalogue item resolves to a real material', () => {
    for (const c of cats) for (const p of c.geometry) expect(hasToken(lookToken(c.id, c.category, p.colorToken)), `${c.id}:${p.colorToken}`).toBe(true);
  });

  it('sofas are warm upholstery, not the generic grey fabric', () => {
    expect(partMaterialKey(byId('sofa-3'), undefined, 'fabric')).toBe('token:oatmeal');
    expect(partMaterialKey(byId('sofa-corner'), undefined, 'fabric')).toBe('token:stonegrey');
    expect(partMaterialKey(byId('armchair'), undefined, 'fabric')).toBe('token:clay');
  });

  it('tables are oak with brushed metal, beds have oak frames and linen', () => {
    expect(partMaterialKey(byId('table-dining'), undefined, 'wood')).toBe('token:oak');
    expect(partMaterialKey(byId('table-round'), undefined, 'metal')).toBe('token:brushed');
    expect(partMaterialKey(byId('bed-double'), undefined, 'wood')).toBe('token:oak');
    expect(partMaterialKey(byId('bed-double'), undefined, 'linen')).toBe('token:linen');
    expect(partMaterialKey(byId('bed-double'), undefined, 'white')).toBe('token:linen'); // pillows
  });

  it('ceramic stays glazed ceramic', () => {
    expect(partMaterialKey(byId('basin'), undefined, 'ceramic')).toBe('token:ceramic');
    expect(partMaterialKey(byId('wc'), undefined, 'ceramic')).toBe('token:ceramic');
  });

  it('a colour she chose wins over the default', () => {
    expect(partMaterialKey(byId('sideboard'), '#445566', 'wood')).toBe('tint:wood|#445566');
    expect(partMaterialKey({ ...byId('sofa-3'), tint: '#8b5a3c' }, undefined, 'fabric')).toBe('tint:fabric|#8b5a3c');
    // Her finish beats a described item's tint, as before.
    expect(partMaterialKey({ ...byId('sideboard'), tint: '#111111' }, '#445566', 'wood')).toBe('tint:wood|#445566');
  });

  it('leaves unlisted materials alone', () => {
    expect(partMaterialKey(byId('rug'), undefined, 'rug')).toBe('token:rug');
    expect(partMaterialKey(byId('kitchen-island'), undefined, 'worktop')).toBe('token:worktop');
  });
});
