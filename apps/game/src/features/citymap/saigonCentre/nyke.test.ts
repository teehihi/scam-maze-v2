import { expect,it } from 'vitest';
import { furnish } from './fit';
import { LEVELS } from './plan';
import { programme } from './programme';

it('keeps the entry and fixtures of CHỈ when merchandising it for NYKE', () => {
  const l3 = LEVELS.find(d => d.label === 'L3')!;
  const shop = programme(l3).find(s => s.id === 'L3-40')!;
  expect(shop.name).toBe('NYKE');
  expect(shop.use).toBe('sport');
  const before = furnish({ ...shop, name: 'CHỈ', use: 'denim' });
  const after = furnish(shop);
  expect(after.walls).toEqual(before.walls);
  const physical = (room: typeof after) => room.items.map(({kind,b,depth,number}) => ({kind,b,depth,number}));
  expect(physical(after)).toEqual(physical(before));
  expect(programme(l3).find(s => s.id === 'L3-28')?.name).toBe('SÓNG');
});
