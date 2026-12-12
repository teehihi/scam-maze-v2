import * as T from "three";
import { CURB_HEIGHT, rect, type Solid } from "../simulation/boarding";
import { registerRoutePropSwap, type RoutePropSlot } from "./saigonRouteProps";
import type { WorldStreamer } from "./WorldStreamer";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import type { DraftCityPlan } from "../../../citymap/draftCityPlan";
import { subtractPavement } from "../../../map-editor/sidewalkCuts";
import type { Point } from "../../../map-editor/types";

const sidewalkY = CURB_HEIGHT + .004;
const marketY = CURB_HEIGHT + .022;

export const ROUTE_PLASTIC_TABLE: RoutePropSlot = {
  id: "three-february-plastic-tea-table", kind: "plastic-table",
  x: 82, y: sidewalkY, z: -66.6, yaw: Math.PI,
  maxWidth: 1.50, maxDepth: 1.17, maxHeight: .78, maxScale: 1,
};
// Light services bundle suspended above the back-of-sidewalk utility-cabinet
// footprint. Its upper wires do not become a wall-width player obstacle.
export const ROUTE_UTILITY_POLE: RoutePropSlot = {
  id: "three-february-utility-pole", kind: "utility-pole",
  x: 13.5, y: sidewalkY, z: -66.5, yaw: 0,
  maxWidth: 4.53, maxDepth: .72, maxHeight: 5.4, maxScale: 1, castShadow: false,
};

interface DressingSlot extends RoutePropSlot {
  /** Tiny PBR proxy until the actual matched asset streams in. */
  placeholder: readonly [height: number, color: number];
}

export const THREE_FEBRUARY_SHOP_PROPS: readonly DressingSlot[] = [
  { id: "three-february-com-tam-board", kind: "com-tam-board",
    x: 37.88, y: sidewalkY, z: -66.53, yaw: Math.PI,
    maxWidth: .66, maxDepth: .62, maxHeight: .98, maxScale: 1, castShadow: false,
    placeholder: [.63, 0x6d5944] },
  { id: "three-february-soda-crates", kind: "soda-crates",
    x: 42.42, y: sidewalkY, z: -66.42, yaw: Math.PI,
    maxWidth: 1.10, maxDepth: .52, maxHeight: .82, maxScale: 1, castShadow: false,
    placeholder: [.65, 0x927347] },
  { id: "three-february-fire-service", kind: "hydrant-barrier",
    x: 17.18, y: sidewalkY, z: -66.46, yaw: Math.PI,
    maxWidth: 1.92, maxDepth: .72, maxHeight: .76, maxScale: 1, castShadow: false,
    placeholder: [.50, 0x957362] },
];

export const BINH_TAY_APPROACH_PROPS: readonly DressingSlot[] = [
  { id: "binh-tay-sugarcane-cart", kind: "sugarcane-cart",
    x: -17.72, y: marketY, z: -148.82, yaw: Math.PI / 2,
    maxWidth: 1.58, maxDepth: 2.05, maxHeight: 2.28, maxScale: 1,
    placeholder: [.92, 0x9b9b87] },
  { id: "binh-tay-fruit-baskets", kind: "fruit-shoulder-baskets",
    x: -18.10, y: marketY, z: -142.32, yaw: Math.PI / 2,
    maxWidth: .75, maxDepth: 2.07, maxHeight: 1.44, maxScale: 1, castShadow: false,
    placeholder: [.31, 0x887253] },
  { id: "binh-tay-return-trolley", kind: "market-trolley-empty",
    x: -18.14, y: marketY, z: -123.82, yaw: 0,
    maxWidth: .63, maxDepth: .84, maxHeight: 1.28, maxScale: 1, castShadow: false,
    placeholder: [.36, 0x535752] },
  { id: "binh-tay-parked-cyclo", kind: "cyclo",
    x: -17.87, y: marketY, z: -118.75, yaw: Math.PI / 2,
    maxWidth: 1.18, maxDepth: 2.46, maxHeight: 1.57, maxScale: 1, castShadow: false,
    placeholder: [.68, 0x555a53] },
  { id: "binh-tay-second-delivery-bike", kind: "wave-cargo",
    x: -17.83, y: marketY, z: -116.10, yaw: -Math.PI / 2,
    maxWidth: .73, maxDepth: 2.11, maxHeight: 1.44, maxScale: 1, castShadow: false,
    placeholder: [.63, 0x72534f] },
];

export function routePropFootprint(slot: RoutePropSlot): Solid {
  return rect(slot.x, slot.z, slot.maxWidth, slot.maxDepth);
}

const overlaps = (a: Solid, b: Solid, margin: number) =>
  a.x0 - margin < b.x1 && b.x0 < a.x1 + margin && a.z0 - margin < b.z1 && b.z0 < a.z1 + margin;

/** Test the whole footprint against the authoritative sidewalk, including curved road-mouth cuts. */
export function fitsApprovedSidewalk(slot: RoutePropSlot, plan = activeSaigonMap()): boolean {
  if (!plan) return true; // Diagnostic base map uses its native sidewalk envelopes.
  const { x0, x1, z0, z1 } = routePropFootprint(slot);
  const footprint: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  let remaining = [footprint];
  for (const {kind,points} of plan.pavement) {
    if (kind === "asphalt") {
      const clipped = subtractPavement(footprint, points);
      if (clipped.length !== 1 || clipped[0] !== footprint) return false;
    } else if (remaining.length) {
      remaining = remaining.flatMap(poly => subtractPavement(poly, points));
    }
  }
  return remaining.length === 0;
}

/** Mount only true free pockets. Colliders never extend into an old road or reserved crossing;
 * the proxy remains visible through transport failures, so there is no invisible obstacle. */
export function registerNeighborhoodProps(
  parent: T.Group, streamer: WorldStreamer, solids: Solid[], slots: readonly DressingSlot[],
  protectedSolids: readonly Solid[] = [], plan: DraftCityPlan | undefined = activeSaigonMap(),
): readonly string[] {
  const mounted: string[] = [];
  for (const slot of slots) {
    const b = routePropFootprint(slot);
    if (!fitsApprovedSidewalk(slot, plan) || solids.some(s => overlaps(b, s, .075))
      || protectedSolids.some(s => overlaps(b, s, .075))) continue;
    const fallback = new T.Mesh(new T.BoxGeometry(slot.maxWidth * .88, slot.placeholder[0], slot.maxDepth * .86),
      new T.MeshStandardMaterial({color: slot.placeholder[1], roughness: .86}));
    fallback.name = `saigon-route-prop-proxy:${slot.id}`;
    fallback.position.set(slot.x, slot.y + slot.placeholder[0] / 2, slot.z);
    fallback.receiveShadow = true;
    fallback.userData.binhTayMutable = true; // the native district batch must not swallow the proxy
    parent.add(fallback);
    solids.push(b);
    registerRoutePropSwap(parent, streamer, slot, () => {
      fallback.removeFromParent();
      fallback.geometry.dispose();
      fallback.material.dispose();
    });
    mounted.push(slot.id);
  }
  return mounted;
}
