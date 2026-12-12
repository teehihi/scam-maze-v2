import type { HouseType } from './houses';

export type Point = [number, number];
export type Bounds = [number, number, number, number];
export type FeatureKind = 'road' | 'sidewalk' | 'building' | 'crosswalk' | 'signal' | 'water' | 'protected' | 'prop';
export type GeometryKind = 'polygon' | 'line' | 'point';

export interface Feature {
  id: string;
  kind: FeatureKind;
  geometry: GeometryKind;
  points: Point[];
  label: string;
  width?: number;
  height?: number;
  locked?: boolean;
  tint?: string;
  houseType?: HouseType;
  houseAngle?: number;
  /** Locked generated pavement belongs to an editable semantic path. */
  owner?: string;
  /** Preview a lowered strip for a vehicle entrance without modifying the base map. */
  curbCut?: boolean;
  sidewalkErase?: boolean;
  propKind?: string;
  propAngle?: number;
  propFacing?: 'auto' | 'manual';
}

export interface Snapshot {
  schema: 1;
  base: string;
  bounds: Bounds;
  features: Feature[];
}

export type FeaturePatch = Partial<Omit<Feature, 'id'>>;
export type Operation = { type: 'add'; feature: Feature }
  | { type: 'update'; id: string; patch: FeaturePatch }
  | { type: 'delete'; id: string };

export interface Conflict {
  buildingId: string;
  featureId: string;
  kind: 'road' | 'sidewalk' | 'protected' | 'water';
}
