/** Stable slots on the separate artwork page; no legacy UV is moved. */
export const brandAtlasWidth = 2048, brandAtlasHeight = 2048;
const side = 8, width = 126, height = 42, cols = 15, rows = 20;
export const brandAtlasCapacity = cols * rows;
export function brandAtlasCell(slot: number): readonly [number, number, number, number] {
  if (!Number.isInteger(slot) || slot < 0 || slot >= brandAtlasCapacity) {
    throw new RangeError('Invalid Saigon Centre brand artwork slot: ' + slot);
  }
  return [side + slot % cols * (width + side), side + Math.floor(slot / cols) * (height + side), width, height];
}

// The original 3:1 logo cells remain in their first 1024 rows. The lower
// half holds at most one portrait per public tenant, plus common mall art.
const campaignCols = 28, campaignRows = 9;
export const campaignAtlasCapacity = campaignCols * campaignRows;
export function campaignAtlasCell(slot: number): readonly [number, number, number, number] {
  if (!Number.isInteger(slot) || slot < 0 || slot >= campaignAtlasCapacity)
    throw new RangeError('Invalid Saigon Centre campaign slot: ' + slot);
  return [2 + slot % campaignCols * 73, 1028 + Math.floor(slot / campaignCols) * 112, 69, 106];
}
