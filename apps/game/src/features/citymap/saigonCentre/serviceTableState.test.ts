import { expect, it } from 'vitest';
import { serviceTableState, tableSettingPose } from './serviceTableState';

it('replays the same table state and produces the five authored service states', () => {
  const tables = Array.from({ length: 40 }, (_, i) => serviceTableState(i + 8));
  expect(new Set(tables)).toEqual(new Set(['reset', 'setting', 'served', 'dining', 'finished']));
  expect(tables).toEqual(Array.from({ length: 40 }, (_, i) => serviceTableState(i + 8)));
  expect(serviceTableState(13, true)).toBe('served');
});

it('gives finished settings more variation while staying within the safe plate band', () => {
  for (let n = 0; n < 25; n++) {
    for (let corner = 0; corner < 4; corner++) {
      const clean = tableSettingPose(n, corner, 'setting');
      const used = tableSettingPose(n, corner, 'finished');
      expect(Math.abs(used.x)).toBeLessThanOrEqual(.026);
      expect(Math.abs(used.z)).toBeLessThanOrEqual(.026);
      expect(Math.abs(used.yaw)).toBeLessThanOrEqual(.14);
      expect(Math.abs(used.x)).toBeGreaterThanOrEqual(Math.abs(clean.x));
      expect(tableSettingPose(n, corner, 'finished')).toEqual(used);
    }
  }
});
