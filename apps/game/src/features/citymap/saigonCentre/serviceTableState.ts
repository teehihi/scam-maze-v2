// Deterministic art direction only: no occupancy, food-service simulation or collision.
// Allow the scene author to preserve a few reference-framed tables.
export type ServiceTableState = 'reset' | 'setting' | 'served' | 'dining' | 'finished';

const serviceStates: readonly ServiceTableState[] = [
  'reset', 'setting', 'served', 'served', 'dining', 'dining', 'finished',
];

export function tableArtNoise(seed: number, channel: number) {
  let n = Math.imul((seed | 0) ^ (channel + 1), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
}
export function serviceTableState(seed: number, preserveServedTable = false): ServiceTableState {
  if (preserveServedTable) return 'served';
  return serviceStates[Math.floor(tableArtNoise(seed, 41) * serviceStates.length)]!;
}

export function tableSettingPose(seed: number, corner: number, state: ServiceTableState) {
  // Offsets in metres, limited so the plate and flatware remain within
  // their original corner and far from the inset heat source.
  const spread = state === 'finished' ? .026 : state === 'dining' ? .016 : .007;
  return {
    x: (2 * tableArtNoise(seed, 4 * corner + 1) - 1) * spread,
    z: (2 * tableArtNoise(seed, 4 * corner + 2) - 1) * spread,
    yaw: (2 * tableArtNoise(seed, 4 * corner + 3) - 1) * (state === 'finished' ? .14 : .047),
  };
}
