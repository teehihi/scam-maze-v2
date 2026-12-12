// Each group is a wholesale lot, not one item in each evenly spaced slot.
// Coordinates describe seller-side shelves only; they never alter the footpath.
const arrangements = [
  [[.05, .32, 4], [.40, .24, 3], [.79, .15, 2]],
  [[.07, .17, 2], [.31, .43, 6], [.82, .13, 2]],
  [[.06, .47, 6], [.62, .28, 4]],
  [[.11, .26, 3], [.48, .46, 6]],
] as const;

export function planBinhTayShelfLots(width: number, seed: number, row: number) {
  const slots = arrangements[(seed * 3 + row) % arrangements.length];
  return slots.flatMap(([start, span, count], lot) => {
    const pitch = span * width / count;
    return Array.from({length:count}, (_, column) => ({
      offset: (start - .5) * width + pitch * (column + .5 + .075 * Math.sin(seed + column * 3.9)),
      length: Math.min(.49, pitch * (.85 + .08 * Math.sin(row + column))),
      lot,
      column,
    }));
  });
}
