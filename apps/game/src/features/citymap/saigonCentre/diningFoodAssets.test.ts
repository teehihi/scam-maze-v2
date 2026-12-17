import { expect, it } from 'vitest';
import food from './art/gogi-food-mesh.json';

it('keeps reusable paired recipes metric, UV-bounded and above the place setting', () => {
  const recipes=Object.entries(food);
  expect(recipes).toHaveLength(16);
  for(const [name,groups] of recipes){
    expect(name).toMatch(/^(beef|pork|roll|greens|kimchi|garlic|chili|sauce)[AB]$/);
    for(const m of Object.values(groups)){
      const vertices=m.p.length/3;
      expect(m.p.length).toBe(m.n.length);
      expect(m.uv.length).toBe(vertices*2);
      expect(m.i.length%3).toBe(0);
      expect(m.i.every(i=>Number.isInteger(i)&&i>=0&&i<vertices)).toBe(true);
      expect(m.p.every((v,i)=>Number.isFinite(v)&&(i%3===1?v>=.004&&v<.08:Math.abs(v)<.18))).toBe(true);
      expect(m.uv.every(v=>v>=0&&v<=1)).toBe(true);
    }
  }
});
