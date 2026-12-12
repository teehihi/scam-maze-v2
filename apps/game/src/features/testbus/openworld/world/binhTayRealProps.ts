import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT } from "../simulation/boarding";
import { disposeScene } from "../simulation/scene-kit";
import { bindBinhTayTrading, isBinhTayTradingBay } from "./binhTayTrading";
import { BINH_TAY, BINH_TAY_WEST_SHUTTERS } from "./binhTaySite";
import { fitRouteProp, ROUTE_PROP_URL, type RoutePropSlot } from "./saigonRouteProps";

const assets = `${import.meta.env.BASE_URL}assets/saigon/binh-tay/fixtures/`;
const finish = [0x8e907c, 0x929183, 0x858d80] as const;
export function binhTayRealShutterSlots() {
  const ends = ([BINH_TAY.z0, BINH_TAY.z1] as const).flatMap((edge, side) =>
    [-34.8, -29.1, -23.3].map((x, i) => ({
      x, y: CURB_HEIGHT + .011, z: edge + (side ? -.37 : .37),
      yaw: side ? Math.PI : 0, color: finish[(side + i) % finish.length], width: 2.48, height: 2.58,
    })),
  );
  return ends.concat(BINH_TAY_WEST_SHUTTERS.map((z, i) => ({
    x: BINH_TAY.x0 + .435, y: CURB_HEIGHT + .011, z,
    yaw: Math.PI / 2, color: finish[i % finish.length], width: 3.15, height: 2.72,
  })));
}

export function installBinhTayShutters(hall: T.Group, scene: T.Group): boolean {
  const fallback = hall.getObjectByName("BinhTay-shutter-fallback");
  const westFallback = hall.getObjectByName("BinhTay-service-shutter-fallback");
  scene.updateMatrixWorld(true);
  const meshes: T.Mesh[] = [];
  scene.traverse(o => { if (o instanceof T.Mesh) meshes.push(o); });
  if (!fallback || meshes.length !== 1 || Array.isArray(meshes[0].material)) return false;
  const mesh = meshes[0], bound = new T.Box3().setFromObject(scene);
  const size = bound.getSize(new T.Vector3()), center = bound.getCenter(new T.Vector3());
  if (size.x < .1 || size.y < .1 || size.z < .01) return false;
  const slots = binhTayRealShutterSlots();
  const stops = new T.InstancedMesh(mesh.geometry, mesh.material, slots.length);
  const pose = new T.Object3D(), matrix = new T.Matrix4();
  const modelMatrix = new T.Matrix4()
    .makeTranslation(-center.x, -bound.min.y, -bound.min.z).multiply(mesh.matrixWorld);
  const setShutter = (i: number, slot: typeof slots[number], open: number) => {
    const scale = 1 - open * .93;
    pose.position.set(slot.x, slot.y + slot.height * (1 - scale), slot.z);
    pose.rotation.y = slot.yaw;
    // Keep the original slat profile but nest the guides in the existing wall bays.
    pose.scale.set(slot.width / size.x, slot.height * scale / size.y, .12 / size.z);
    pose.updateMatrix();
    stops.setMatrixAt(i, matrix.copy(pose.matrix).multiply(modelMatrix));
    stops.instanceMatrix.needsUpdate = true;
  };
  for (const [i, slot] of slots.entries()) {
    setShutter(i, slot, 0);
    stops.setColorAt(i, new T.Color(slot.color));
  }
  stops.computeBoundingSphere(); // Closed extents are conservative during the roll.
  for (const [i, slot] of slots.entries()) {
    const bay = i - 6;
    if (!isBinhTayTradingBay(bay)) continue;
    const blind = hall.getObjectByName(`BinhTay-trading-blind-${bay}`);
    if (blind) blind.visible = false;
    bindBinhTayTrading(hall, bay, open => setShutter(i, slot, open));
  }
  stops.receiveShadow = true;
  stops.name = "BinhTay-real-shutters";
  const jambs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ roughness: .92 }), slots.length * 3);
  const putFrame = (index: number, slot: typeof slots[number], u: number, height: number,
    w: number, h: number, color: number) => {
    const c = Math.cos(slot.yaw), s = Math.sin(slot.yaw);
    pose.position.set(slot.x + u * c + .088 * s, slot.y + height, slot.z - u * s + .088 * c);
    pose.rotation.set(0, slot.yaw, 0);
    pose.scale.set(w, h, .16);
    pose.updateMatrix();
    jambs.setMatrixAt(index, pose.matrix);
    jambs.setColorAt(index, new T.Color(color));
  };
  for (const [i, slot] of slots.entries()) {
    const lintel = slot.height + .16;
    putFrame(i*3, slot, -slot.width/2-.08, lintel/2, .16, lintel, 0xb6a98b);
    putFrame(i*3+1, slot, slot.width/2+.08, lintel/2, .16, lintel, 0xc6b99c);
    putFrame(i*3+2, slot, 0, lintel, slot.width+.32, .165, 0xbbae91);
  }
  jambs.receiveShadow = true;
  jambs.computeBoundingSphere();
  jambs.name = "BinhTay-end-bay-jambs";
  hall.add(stops, jambs);
  fallback.visible = false;
  if (westFallback) westFallback.visible = false;
  return true;
}

export function installBinhTayTrolley(hall: T.Group, scene: T.Group): boolean {
  const frame = hall.getObjectByName("BinhTay-service-cart");
  const stock = hall.getObjectByName("BinhTay-service-stock");
  if (!frame || !stock) return false;
  const bound = new T.Box3().setFromObject(scene), c = bound.getCenter(new T.Vector3());
  const size = bound.getSize(new T.Vector3());
  if (size.x < .1 || size.y < .1 || size.z < .1) return false;
  const pivot = new T.Group();
  pivot.name = "BinhTay-real-trolley";
  pivot.position.set(-34.88, CURB_HEIGHT + .011, -108.71);
  pivot.rotation.y = Math.PI;
  pivot.scale.set(1.58 / size.x, 1.10 / size.y, .71 / size.z);
  scene.position.sub(new T.Vector3(c.x, bound.min.y, c.z));
  scene.traverse(o => {
    if (o instanceof T.Mesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });
  pivot.add(scene);
  hall.add(pivot);
  stock.position.y = -.068;
  frame.visible = false;
  return true;
}

export const BINH_TAY_LOADED_TROLLEY: RoutePropSlot = {
  id: "binh-tay-service-loaded-trolley", kind: "market-trolley-loaded",
  x: -34.88, y: CURB_HEIGHT + .011, z: -108.71, yaw: Math.PI / 2,
  maxWidth: .84, maxDepth: .67, maxHeight: 1.30, maxScale: 1.02, castShadow: false,
};

/** Same service pocket and collision; the GLB already carries crates, so avoid doubly stacking stock. */
export function installBinhTayLoadedTrolley(hall: T.Group, scene: T.Group): boolean {
  const frame = hall.getObjectByName("BinhTay-service-cart"), stock = hall.getObjectByName("BinhTay-service-stock");
  if (!frame || !stock) return false;
  const fitted = fitRouteProp(scene, BINH_TAY_LOADED_TROLLEY);
  if (!fitted) return false;
  fitted.name = "BinhTay-real-trolley";
  hall.add(fitted);
  frame.visible = false;
  stock.visible = false;
  return true;
}

export async function mountBinhTayRealProps(hall: T.Group, signal?: AbortSignal, useLoadedTrolley = false): Promise<void> {
  if (signal?.aborted || hall.userData.realProps) return;
  hall.userData.realProps = true;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const jobs = [
    [assets + "market-roller-shutter.glb", "BinhTay-real-shutters", installBinhTayShutters],
    [useLoadedTrolley ? ROUTE_PROP_URL + "market-trolley-loaded.glb" : assets + "market-platform-trolley.glb",
      "BinhTay-real-trolley", useLoadedTrolley ? installBinhTayLoadedTrolley : installBinhTayTrolley],
  ] as const;
  try {
    await Promise.allSettled(jobs.map(async ([file, name, mount]) => {
      if (hall.getObjectByName(name)) return;
      const model = await loader.loadAsync(file).catch(() => null);
      if (model) {
        if (!signal?.aborted && mount(hall, model.scene)) return;
        disposeScene(model.scene);
      }
      if (mount !== installBinhTayLoadedTrolley || signal?.aborted) return;
      // The previous real cart is a second fallback if the newer GLB is unavailable or damaged.
      const { scene } = await loader.loadAsync(assets + "market-platform-trolley.glb");
      if (signal?.aborted || !installBinhTayTrolley(hall, scene)) disposeScene(scene);
    }));
  } finally {
    delete hall.userData.realProps;
  }
}
