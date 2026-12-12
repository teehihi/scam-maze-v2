import type { HouseType } from "../map-editor/houses";
import { MORNING_ROLLOUT_LOTS } from "./morningHouseRollout";

export const ROUTE_HOUSE_MODELS = [
  "old", "modern", "corner", "glass", "breeze", "loggia", "limestone-office",
  "hy3d-breeze-row", "hy3d-glazed-row", "hy3d-ochre-corner", "hy3d-cholon-apartment",
] as const satisfies readonly HouseType[];

export const ROUTE_MORNING_MODELS = [
  "morning/cholon-apartment", "morning/cholon-grocery", "morning/cholon-business", "morning/rounded-retail",
  ...MORNING_ROLLOUT_LOTS.map(lot => lot.asset),
] as const;

export type RouteHouseModel = (typeof ROUTE_HOUSE_MODELS)[number] | (typeof ROUTE_MORNING_MODELS)[number];
type Facing = "n" | "s" | "e" | "w";
type Lot = {
  id: string; asset: RouteHouseModel; x: number; z: number;
  width: number; depth: number; height: number; facing: Facing; street: string;
  on?: "street" | "hem" | "court";
  /** Near silhouette when the original rendered roof is below the parcel's nominal height. */
  visualHeight?: number;
};

// Anonymous procedural lots only. Positions are fingerprints, never placements.
// In the compressed city, Nguyễn Trãi is the approach west of Bình Tây.
export const ROUTE_GENERATED_HOUSES: readonly Lot[] = [
  { id: "bd-801", asset: "morning/cholon-business", x: -85.00395, z: -152.71118, width: 4.58192, depth: 12.80000, height: 9.75, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-802", asset: "morning/cholon-grocery", x: -85.18109, z: -148.22757, width: 4.38529, depth: 12.80000, height: 7.4, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-804", asset: "hy3d-breeze-row", x: -85.42442, z: -139.83306, width: 4.13372, depth: 12.80000, height: 13, facing: "w", street: "Nguyễn Trãi", visualHeight: 10.35 },
  { id: "bd-806", asset: "morning/cholon-business", x: -85.09749, z: -131.05541, width: 4.54452, depth: 12.80000, height: 13, facing: "w", street: "Nguyễn Trãi", visualHeight: 9.75 },
  { id: "bd-810", asset: "hy3d-glazed-row", x: -85.34787, z: -113.99215, width: 3.90167, depth: 12.80000, height: 13.9, facing: "w", street: "Nguyễn Trãi", visualHeight: 10.3 },
  { id: "bd-814", asset: "hy3d-breeze-row", x: -85.13885, z: -85.58607, width: 3.77340, depth: 12.80000, height: 9.75, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-816", asset: "old", x: -85.39210, z: -77.46689, width: 3.96173, depth: 12.80000, height: 7.4, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-818", asset: "morning/cholon-grocery", x: -85.41890, z: -68.38727, width: 4.90437, depth: 12.80000, height: 6.5, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-821", asset: "loggia", x: -85.06121, z: -54.96635, width: 3.62252, depth: 12.80000, height: 13, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-822", asset: "breeze", x: -85.34786, z: -51.03741, width: 4.23535, depth: 12.80000, height: 9.75, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-823", asset: "morning/cholon-business", x: -85.28016, z: -46.52230, width: 4.79487, depth: 12.80000, height: 9.75, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-825", asset: "hy3d-breeze-row", x: -85.17517, z: -37.80220, width: 3.61819, depth: 12.80000, height: 13, facing: "w", street: "Nguyễn Trãi" },
  { id: "bd-1603", asset: "loggia", x: -70.86976, z: -190.59666, width: 4.21232, depth: 12.80000, height: 13, facing: "s", street: "Trần Hưng Đạo" },
  { id: "bd-1607", asset: "old", x: -46.59623, z: -190.52466, width: 4.67977, depth: 12.80000, height: 9.75, facing: "s", street: "Trần Hưng Đạo" },
  { id: "bd-1805", asset: "hy3d-breeze-row", x: -71.84042, z: -17.15511, width: 3.97643, depth: 12.80000, height: 10.65, facing: "n", street: "Tôn Thất Tùng" },
  { id: "bd-1808", asset: "hy3d-glazed-row", x: -59.20888, z: -16.94402, width: 4.11520, depth: 12.80000, height: 13, facing: "n", street: "Tôn Thất Tùng" },
  { id: "bd-1107", asset: "hy3d-glazed-row", x: 134.68065, z: -30.05072, width: 4.61788, depth: 12.80000, height: 13, facing: "w", street: "Bùi Thị Xuân" },
  { id: "bd-1108", asset: "loggia", x: 134.88205, z: -25.56121, width: 4.36115, depth: 12.80000, height: 13.9, facing: "w", street: "Bùi Thị Xuân" },
  { id: "bd-1109", asset: "hy3d-breeze-row", x: 134.65676, z: -21.28597, width: 4.18935, depth: 12.80000, height: 13, facing: "w", street: "Bùi Thị Xuân" },
  { id: "bd-1686", asset: "limestone-office", x: 234.41784, z: -145.20197, width: 7.47386, depth: 12.80000, height: 24.7, facing: "s", street: "Lê Thánh Tôn" },
  { id: "bd-1813", asset: "limestone-office", x: 169.29267, z: -2.75429, width: 8.42716, depth: 12.80000, height: 27.2, facing: "s", street: "Calmette" },
  { id: "bd-1816", asset: "limestone-office", x: 204.67532, z: -2.92652, width: 8.42445, depth: 12.80000, height: 28.1, facing: "s", street: "Calmette", visualHeight: 21.25 },
  ...MORNING_ROLLOUT_LOTS,
];

// These are the native anonymous shops facing Ba Tháng Hai, not the alley
// across their back walls. The game mounts at the validated JSON's effective
// position and never writes the plot or changes its original collision.
export const ROUTE_AUTHORED_HOUSES: readonly Lot[] = [
  { id: "base:building:2465", asset: "corner", x: 19.8, z: -57.5, width: 6.6, depth: 11, height: 11.8, facing: "n", street: "Đường 3/2" },
  { id: "base:building:2466", asset: "morning/rounded-retail", x: 26.7, z: -57.5, width: 7.2, depth: 11, height: 14.5, facing: "n", street: "Đường 3/2" },
  { id: "base:building:2467", asset: "modern", x: 33.8, z: -57.5, width: 7, depth: 11, height: 10.6, facing: "n", street: "Đường 3/2" },
  { id: "base:building:2468", asset: "morning/cholon-apartment", x: 40.9, z: -57.5, width: 7.2, depth: 11, height: 13.4, facing: "n", street: "Đường 3/2" },
];
