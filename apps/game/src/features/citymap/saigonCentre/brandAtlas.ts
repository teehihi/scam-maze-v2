/** Stable slots on the separate artwork page; no legacy UV is moved. */
export const brandAtlasWidth = 2048, brandAtlasHeight = 1024;
const side = 8, width = 126, height = 42, cols = 15, rows = 20;
export const brandAtlasCapacity = cols * rows;
export function brandAtlasCell(slot: number): readonly [number, number, number, number] {
  if (!Number.isInteger(slot) || slot < 0 || slot >= brandAtlasCapacity) {
    throw new RangeError('Invalid Saigon Centre brand artwork slot: ' + slot);
  }
  return [side + slot % cols * (width + side), side + Math.floor(slot / cols) * (height + side), width, height];
}
