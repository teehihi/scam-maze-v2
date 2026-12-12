import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene } from "../simulation/scene-kit";
import type { WorldStreamer } from "./WorldStreamer";

export const ROUTE_PROP_URL = `${import.meta.env.BASE_URL}assets/saigon/local-props/`;

type RoutePropKind = "cargo-bike" | "cyclo-hy3d" | "lunch-table" | "tea-urn" | "wheelie-bin"
  | "plastic-table" | "com-tam-board" | "utility-pole" | "fruit-shoulder-baskets" | "soda-crates"
  | "hydrant-barrier" | "sugarcane-cart" | "market-trolley-loaded"
  | "market-trolley-empty";

export interface RoutePropSlot {
  id: string;
  kind: RoutePropKind;
  x: number;
  y: number;
  z: number;
  /** Heading of the prop after normalization; glTF +Z is the usual front. */
  yaw: number;
  maxWidth: number;
  maxDepth: number;
  maxHeight: number;
  /** Keep metre-authored small props from growing just to fill a bay. */
  maxScale?: number;
  /** Explicitly opt out for every piece of ground and façade dressing, not focal details. */
  castShadow?: boolean;
  /** Source axis correction before placement yaw. */
  modelYaw?: number;
}

// Exact recovered Studio prop. Native +X faces the pedestrian approach (-Z);
// the original bay remains empty until all three PBR maps and geometry load.
export const ROUTE_MARKET_CYCLO: RoutePropSlot = {
  id: "binh-tay-parked-cyclo", kind: "cyclo-hy3d",
  x: -17.87, y: .182, z: -118.75, yaw: Math.PI / 2,
  maxWidth: .93, maxDepth: 2.46, maxHeight: 1.57,
};

export const ROUTE_MARKET_CARGO_BIKE: RoutePropSlot = {
  id: "binh-tay-market-delivery-bike", kind: "cargo-bike",
  // The old scooter anchor crossed the storefront plane. Set the delivery bike
  // parallel to the bay but outside its shutter/trim, without blocking the portal.
  x: -18.98, y: 0.182, z: -139.48, yaw: .38,
  maxWidth: .92, maxDepth: 1.82, maxHeight: 1.29,
};

/** The model is centered on the retained anchor and sits on the actual top of its paving.
 * Fit a uniform scale to the rotated bounding box so clearance remains true in world axes. */
export function fitRouteProp(scene: T.Group, slot: RoutePropSlot): T.Group | undefined {
  const origin = new T.Group(), layout = new T.Group(), root = new T.Group();
  origin.add(scene);
  const native = new T.Box3().setFromObject(origin, true);
  if (native.isEmpty()) return undefined;
  const originalSize = native.getSize(new T.Vector3());
  if (!originalSize.toArray().every(n => Number.isFinite(n) && n > .01)) return undefined;
  const center = native.getCenter(new T.Vector3());
  origin.position.set(-center.x, -native.min.y, -center.z);
  layout.add(origin);
  // The HY3D motorbike runs along X, unlike the modeled furniture.
  layout.rotation.y = slot.yaw + (slot.modelYaw ?? (slot.kind === "cargo-bike" ? -Math.PI / 2 : 0));
  const b = new T.Box3().setFromObject(layout, true), size = b.getSize(new T.Vector3());
  const k = Math.min(slot.maxScale ?? Infinity, slot.maxWidth / size.x, slot.maxDepth / size.z, slot.maxHeight / size.y);
  if (!Number.isFinite(k) || k <= 0) return undefined;
  scene.traverse(node => {
    if (node instanceof T.Mesh) {
      node.receiveShadow = true;
      node.castShadow = slot.castShadow ?? true;
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        if (mat instanceof T.MeshStandardMaterial) mat.roughness = Math.max(mat.roughness, .36);
        // The sugarcane cabinet retains its thin safety glass without a full-screen transmission pass.
        if (mat instanceof T.MeshPhysicalMaterial && mat.transmission > 0) {
          mat.transmission = 0;
          mat.opacity = .24;
          mat.transparent = true;
          mat.depthWrite = false;
          mat.side = T.FrontSide;
          mat.needsUpdate = true;
        }
      }
    }
  });
  root.name = `saigon-route-prop:${slot.id}`;
  root.position.set(slot.x - (b.min.x + b.max.x) * k / 2, slot.y - b.min.y * k,
    slot.z - (b.min.z + b.max.z) * k / 2);
  root.scale.setScalar(k);
  root.add(layout);
  return root;
}

/** Existing visuals and colliders stay in use if the streamed model is unavailable.
 * The previous mesh is hidden only after a validated replacement is attached. */
export function registerRoutePropSwap(parent: T.Group, streamer: WorldStreamer, slot: RoutePropSlot,
  onMounted: () => void): void {
  const detail = new T.Group();
  detail.name = `saigon-route-prop-chunk:${slot.id}`;
  detail.visible = false;
  parent.add(detail);
  streamer.register({
    id: `route-prop:${slot.id}`, name: "", district: "", cx: slot.x, cz: slot.z,
    near: detail, nearDist: 65, lodDist: 0,
    hydrate: async signal => {
      if (signal.aborted || detail.children.length) return;
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const { scene } = await loader.loadAsync(`${ROUTE_PROP_URL}${slot.kind}.glb`);
      if (signal.aborted) { disposeScene(scene); return; }
      const model = fitRouteProp(scene, slot);
      if (!model) { disposeScene(scene); throw new Error(`Invalid route prop: ${slot.kind}`); }
      detail.add(model);
      onMounted();
    },
  });
}
