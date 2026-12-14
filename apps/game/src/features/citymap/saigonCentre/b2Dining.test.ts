import { expect, it } from 'vitest';
import { b2FoodItem } from './b2Dining';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
it('limits food assemblies to the B2 leases', () => {
  for (const d of LEVELS) {
    const items = floorPlan(d)
      .rooms.flatMap((r) => r.items)
      .filter((i) => b2FoodItem(d, i));
    if (d.label !== 'B2') expect(items).toHaveLength(0);
    else expect([...new Set(items.map((i) => i.kind))].sort()).toEqual(['booth', 'counter', 'kitchen', 'table']);
  }
});
it('keeps the B2 lift to pastry counter and seating aisle open and all fixtures solid', () => {
  const m = createCentreMotion(furnishingAt),
    d = LEVELS[0],
    rooms = floorPlan(d).rooms;
  try {
    const path = [
      [-26.85, 11.85],
      [-22.53, 11.85],
      [-22.53, -0.58],
      [-15.34, -0.58],
      [-15.34, -2.73],
      [-13.34, -0.38],
      [-13.34, 4.76],
    ];
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i];
      for (let j = 0; j <= 100; j++) {
        const a = x + ((u - x) * j) / 100,
          b = z + ((v - z) * j) / 100;
        expect(m.canStand(d, a, b, d.y, 0.31), a + ', ' + b).toBe(true);
      }
    }
    for (const name of ['BƠ', 'LA MIE', 'BẾN']) {
      const room = rooms.find((r) => r.s.name === name)!;
      const items = room.items.filter((i) => b2FoodItem(d, i));
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        const { x, z } = item.b;
        expect(insideBlock(item, x, z)).toBe(true);
        expect(m.canStand(d, x, z, d.y)).toBe(false);
      }
    }
  } finally {
    m.dispose();
  }
});
