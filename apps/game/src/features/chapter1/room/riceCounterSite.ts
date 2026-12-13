/** Fixed Bình Tây curbside diner. Only rendering is proximity-gated. */
export const riceCounterSite = {
  id: 'mission03-rice-counter', kind: 'lunch-table', x: -18.61, y: .182, z: -132.5,
  yaw: Math.PI / 2, maxScale: .92, maxWidth: 1.44, maxDepth: 1.74, maxHeight: 1.01,
} as const;

export function nearRiceCounter(position: {x:number; z:number}, metres=28): boolean {
  return Math.hypot(position.x - riceCounterSite.x, position.z - riceCounterSite.z) < metres;
}
