import { describe, expect, it } from 'vitest';
import { DEFAULT_GUIDANCE, NO_SIZES_GUIDANCE, PINTEREST_MESSAGE, detectInput, guidance, mentionsSize, sourceNote, stageLabel, storedSource } from './pieceInput';
import { fitSize } from './pieceImage';

describe('detectInput', () => {
  it('knows a shop page from a picture link', () => {
    expect(detectInput('https://www.ikea.com/gb/en/p/kivik-12345/', false)).toMatchObject({ kind: 'page', url: 'https://www.ikea.com/gb/en/p/kivik-12345/' });
    expect(detectInput('https://cdn.example.com/chair.JPG?w=800', false).kind).toBe('image');
    expect(detectInput('https://cdn.shopify.com/s/files/1/0/chair', false).kind).toBe('image');
  });
  it('takes a link out of her words', () => {
    const r = detectInput('this one, but 80 cm wide https://shop.com/p/chair', false);
    expect(r).toMatchObject({ kind: 'page', text: 'this one, but 80 cm wide', url: 'https://shop.com/p/chair' });
  });
  it('adds https:// to a bare address', () => {
    expect(detectInput('www.shop.com/p/chair', false)).toMatchObject({ kind: 'page', url: 'https://www.shop.com/p/chair' });
  });
  it('treats plain words as a description and nothing as empty', () => {
    expect(detectInput('tan leather lounge chair', false)).toEqual({ kind: 'description', text: 'tan leather lounge chair' });
    expect(detectInput('   ', false).kind).toBe('empty');
  });
  it('a photo, with or without words', () => {
    expect(detectInput('', true)).toEqual({ kind: 'photo', text: '' });
    expect(detectInput('this chair, but 80 cm wide', true)).toEqual({ kind: 'photo', text: 'this chair, but 80 cm wide' });
  });
  it('keeps a shop page next to a photo, but not a Pinterest page', () => {
    expect(detectInput('https://shop.com/p/chair', true)).toMatchObject({ kind: 'photo', url: 'https://shop.com/p/chair' });
    expect(detectInput('https://www.pinterest.co.uk/pin/123/', true).url).toBeUndefined();
  });
  it('spots Pinterest pages, but a pinimg picture is just a picture', () => {
    expect(detectInput('https://www.pinterest.com/pin/123/', false).kind).toBe('pinterest');
    expect(detectInput('https://pin.it/abc', false).kind).toBe('pinterest');
    expect(detectInput('https://i.pinimg.com/736x/ab/cd.jpg', false).kind).toBe('image');
  });
});

describe('guidance', () => {
  it('adapts to what she has given', () => {
    expect(guidance(detectInput('', false))).toBe(DEFAULT_GUIDANCE);
    expect(guidance(detectInput('', true))).toBe(NO_SIZES_GUIDANCE);
    expect(guidance(detectInput('https://www.pinterest.com/pin/1/', false))).toBe(PINTEREST_MESSAGE);
    expect(guidance(detectInput('https://shop.com/p/chair', false))).toMatch(/read the exact sizes/);
    expect(guidance(detectInput('chair 80 cm wide', true))).toMatch(/your sizes/);
  });
  it('is always one short line', () => {
    for (const t of ['', 'chair', 'https://x.com/a.jpg', 'https://shop.com/p/1']) expect(guidance(detectInput(t, false)).length).toBeLessThan(100);
  });
  it('mentionsSize', () => {
    for (const t of ['80 cm', '80x40', '1.2 m wide', '600mm', '30 × 40']) expect(mentionsSize(t), t).toBe(true);
    for (const t of ['tan chair', 'two seater', '']) expect(mentionsSize(t), t).toBe(false);
  });
});

describe('labels', () => {
  it('stage and source wording', () => {
    expect(stageLabel('page')).toBe('Reading the page…');
    expect(sourceNote('guess', 'photo')).toBe('Estimated from the photo');
    expect(sourceNote('stated', 'page')).toBe('Sizes from the shop page');
    expect(sourceNote('typical', 'description')).toMatch(/Typical/);
  });
  it('what is stored about the origin', () => {
    expect(storedSource('page', '', 'https://s.com/p')).toEqual({ url: 'https://s.com/p', kind: 'link' });
    expect(storedSource('photo', 'x')).toEqual({ text: 'x', kind: 'photo' });
    expect(storedSource('description', 'x')).toEqual({ text: 'x' });
  });
});

describe('fitSize', () => {
  it('shrinks the long edge to 1568 and keeps the shape', () => {
    expect(fitSize(4032, 3024)).toEqual({ w: 1568, h: 1176 });
    expect(fitSize(3024, 4032)).toEqual({ w: 1176, h: 1568 });
  });
  it('never enlarges', () => {
    expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 });
    expect(fitSize(1568, 1000)).toEqual({ w: 1568, h: 1000 });
  });
  it('survives a sliver and zero', () => {
    expect(fitSize(10000, 1)).toEqual({ w: 1568, h: 1 });
    expect(fitSize(0, 0)).toEqual({ w: 1, h: 1 });
  });
});
