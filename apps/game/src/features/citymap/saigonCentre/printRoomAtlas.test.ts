import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps storefront logos from painting over other logos and legacy display art', () => {
  const source = readFileSync('src/features/citymap/saigonCentre/printRoom.ts', 'utf8');
  const numberList = (value: string) => value.split(',').map(Number);
  const logos = [...source.matchAll(/'([^']+)'\s*:\s*logo\([^,]+,\s*'[^']*',\s*\[([\d,\s]+)\]/g)];
  const manual = [...source.matchAll(/const\s+(\w+UV)\s*=\s*uv\(\s*([\d,\s]+)\)/g)];
  expect(logos.length).toBeGreaterThan(90);
  expect(manual.map((item) => item[1])).toEqual(expect.arrayContaining(['portraitUV', 'bossyScreenUV', 'garmentUV']));
  const regions = [...logos, ...manual].map((item) => ({name:item[1], rect:numberList(item[2])}));
  for (const {name, rect} of regions) {
    expect(rect, name).toHaveLength(4);
    const [x, y, w, h] = rect;
    expect(x, name).toBeGreaterThanOrEqual(0);
    expect(y, name).toBeGreaterThanOrEqual(672);
    expect(w, name).toBeGreaterThan(0);
    expect(h, name).toBeGreaterThan(0);
    expect(x+w, name).toBeLessThanOrEqual(2048);
    expect(y+h, name).toBeLessThanOrEqual(4096);
  }
  for (let i=0; i<regions.length; i++) {
    const {name, rect:[x,y,w,h]} = regions[i];
    for (const {name:other, rect:[u,v,ow,oh]} of regions.slice(i+1)) {
      const collision=x<u+ow&&u<x+w&&y<v+oh&&v<y+h;
      expect(collision, `${name} collides with ${other}`).toBe(false);
    }
  }
});
