import { point, side, type Point } from './geometry';
import type { Fitting, Room } from './fit';
import type { Space } from './programme';

// L5-14 is the fictional tenant opposite the atrium escalator. Keep the
// published lease line. In shop coordinates +u runs left as you face in.
export const waveUnit = 'L5-14';
export const waveEntry = 2.52;
export const waveSoffit = 3.36;
// Shared scalloped boundary between the tiled threshold and timber floor.
export const waveSeam = (u: number) => 0.85 + 0.365 * Math.sin(0.87 * u - 0.41) + 0.074 * Math.sin(u * 2);
export const podRadius = 1.475;
export const counterWidth = 15.54;
export const barInset = 3.019;
const bell = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
// Shallow recesses for the bench and the branched menu stand; the panels
// turn back close to each vestibule cheek. No object crosses the promenade.
export function windowDepth(u: number) {
  return (
    0.235 +
    1.13 * bell(u - 4.61, 2.13) +
    0.56 * bell(u + 6.23, 2.52) +
    0.22 * bell(u - 9.55, 1.91) +
    0.19 * bell(u + 2.39, 0.96)
  );
}
export function windowPath(s: Space, k: number) {
  const end = s.width / 2 - 0.118,
    start = s.entry / 2;
  const n = Math.ceil((end - start) / 0.273);
  return Array.from({ length: n + 1 }, (_, j): Point => {
    const u = k * (start + ((end - start) * j) / n);
    return [u, windowDepth(u)];
  });
}

export const sideCurve = (v: number) => 0.328 + 0.166 * Math.sin(v * 1.23 + 0.32) + 0.037 * Math.cos(v * 1.54);
export const barShape = [-0.27, 0.639, 0.072, 0.872] as const;
export const barCurve = (x: number) =>
  barShape[0] * Math.sin(x * barShape[1]) + barShape[2] * Math.cos(barShape[3] * x);

type Place = (kind: Fitting, u: number, v: number, width: number, depth: number, turn?: number) => void;
export function wavePlan(room: Room, item: Place) {
  const { s, walls } = room,
    { width: w, depth: d, front: b } = s;
  for (const sign of [-1, 1]) {
    const path = windowPath(s, sign).map(([u, v]) => point(b, u, v));
    for (let j = 1; j < path.length; j++) walls.push({ kind: 'window', b: side(path[j - 1], path[j]), depth: 0.078 });
    // Fabric screens, tables and chairs are one fixed furniture group.
    for (const at of [2.865, 6.041])
      for (const row of [3.152, 6.49]) {
        item('pod', sign * at, row, 3.022, 3.022);
        room.items[room.items.length - 1].round = true;
      }
    // The local +v of either banquette faces the decorated side wall.
    item('banquette', sign * (w / 2 - 1.416), 6.507, 10.876, 2.513, -sign * Math.PI * 0.5);
  }
  item('cabinet', 4.726, 0.399, 3.255, 0.714);
  item('seat', -6.216, 0.321, 3.102, 0.493);
  item('counter', 0, d - barInset, counterWidth, 2.348);
  item('kitchen', 0, d - 0.622, counterWidth + 0.812, 0.875);
}
