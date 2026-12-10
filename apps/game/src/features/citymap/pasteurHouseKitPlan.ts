/** Accepted in-game swaps, in stable generated-ID / west-east world metres.
 * The private map editor reads this same manifest; this is not a user draft. */
export type PasteurHouseAsset = "old" | "modern" | "corner" | "glass" | "garden";

export type PasteurHouseKitLot = {
  id: string;
  asset: PasteurHouseAsset;
  /** Degrees, 0 faces -Z; 90 +X; 180 +Z; 270 -X. */
  editorAngle: 0 | 90 | 180 | 270;
  x: number;
  z: number;
  /** Fitted dimension across the front and front to back, not the model's raw bounds. */
  width: number;
  depth: number;
  height: number;
};

export const PASTEUR_HOUSE_KIT: readonly PasteurHouseKitLot[] = [
  { id: "bd-951", asset: "modern", editorAngle: 270, x: 20.98223, z: 124.62021, width: 4.65587, depth: 10.76447, height: 10.65 },
  { id: "bd-952", asset: "old", editorAngle: 270, x: 19.97250, z: 129.39806, width: 4.89983, depth: 12.80000, height: 6.5 },
  { id: "bd-955", asset: "modern", editorAngle: 270, x: 20.03687, z: 141.78848, width: 4.46177, depth: 12.80000, height: 9.75 },
  { id: "bd-1899", asset: "modern", editorAngle: 180, x: 85.25943, z: 95.15140, width: 5.15604, depth: 12.80000, height: 13.4 },
  { id: "bd-3027", asset: "old", editorAngle: 90, x: -48.50306, z: 137.58532, width: 3.88006, depth: 12.80000, height: 6.6 },
  { id: "bd-3029", asset: "old", editorAngle: 90, x: -48.26938, z: 145.99304, width: 4.32153, depth: 12.80000, height: 6.6 },
  { id: "bd-3097", asset: "old", editorAngle: 270, x: 55.89558, z: 137.85892, width: 3.74641, depth: 12.80000, height: 6.6 },
  { id: "bd-3100", asset: "old", editorAngle: 270, x: 56.24340, z: 148.98227, width: 4.14549, depth: 12.80000, height: 7.5 },
  { id: "bd-4094", asset: "corner", editorAngle: 270, x: 68.95863, z: 136.72587, width: 8.65174, depth: 9.21655, height: 9.9 },
  { id: "bd-4095", asset: "garden", editorAngle: 270, x: 68.95863, z: 145.37761, width: 8.65174, depth: 9.21655, height: 9.9 },
];
