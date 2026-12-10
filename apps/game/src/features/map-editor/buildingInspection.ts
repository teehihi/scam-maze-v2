import type { Feature } from './types';

export interface InspectionFrame {
  x: number; y: number; z: number;
  radius: number; azimuth: number; elevation: number; distance: number;
}
export type BuildingInspectionStatus = {
  id: string | null;
  result: 'none' | 'loading' | 'model' | 'unlinked' | 'unavailable';
};

/** Fit the whole building, even on an unusually narrow mobile canvas. */
export function buildingInspectionFrame(feature: Feature | undefined, aspect: number, fov = 58): InspectionFrame | null {
  if (feature?.kind !== 'building' || !feature.points.length) return null;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of feature.points) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  const h = Math.max(.8, Number.isFinite(feature.height) ? feature.height! : 5);
  const radius = Math.hypot(x1 - x0, h, z1 - z0) / 2;
  const limit = Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1, Math.max(.15, aspect || 1)));
  return {
    x: (x0 + x1) * .5, y: .025 + .5 * h, z: (z0 + z1) * .5,
    radius, distance: radius * 1.16 / Math.sin(limit),
    azimuth: Math.PI - (feature.houseAngle ?? 0) * Math.PI / 180 + .48, elevation: .76,
  };
}

/** Button steps orbit around the same target; they never rotate the building. */
export function stepBuildingOrbit(frame: InspectionFrame, direction: 'left' | 'right'): InspectionFrame {
  const turn = Math.PI * 2;
  const azimuth = frame.azimuth + (direction === 'left' ? 1 : -1) * Math.PI / 4;
  return { ...frame, azimuth: ((azimuth % turn) + turn) % turn };
}

export function buildingOrbitPoint(frame: InspectionFrame): [number, number, number] {
  const plan = Math.cos(frame.elevation) * frame.distance;
  return [frame.x + Math.sin(frame.azimuth) * plan,
    frame.y + Math.sin(frame.elevation) * frame.distance, frame.z + Math.cos(frame.azimuth) * plan];
}

export function preferredInspectionModels(features: readonly Feature[], selectedId: string | null,
  x: number, z: number, limit = 30): Feature[] {
  const candidates = features.filter(f => f.kind === 'building' && f.houseType && f.points.length);
  const distance = (f: Feature) => Math.hypot(f.points[0][0] - x, f.points[0][1] - z);
  return candidates.sort((a,b) => a.id === b.id ? 0 : a.id === selectedId ? -1 : b.id === selectedId ? 1 : distance(a) - distance(b))
    .slice(0, Math.max(0, limit));
}
