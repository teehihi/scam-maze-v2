/** Curbside A6 pocket. The 25 cm outward correction clears the native
 * parked cyclo solid, without moving it or narrowing the market entrances. */
export const riceCounterSite = {
  id: 'mission03-rice-counter', kind: 'lunch-table', x: -16.60, y: .182, z: -118.65,
  yaw: Math.PI / 2, maxScale: .92, maxWidth: 1.44, maxDepth: 1.74, maxHeight: 1.01,
} as const;

export function nearRiceCounter(position: {x:number; z:number}, metres=28): boolean {
  return Math.hypot(position.x - riceCounterSite.x, position.z - riceCounterSite.z) < metres;
}
