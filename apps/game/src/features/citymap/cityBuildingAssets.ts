import * as THREE from "three";
import { fleetTextureLOD } from "../testbus/openworld/simulation/streetFleetTexture";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene } from "../testbus/openworld/simulation/scene-kit";
import type { StageCityAsset } from "./cityAssetReveal";
import type { CityBuildingAssetId, CityBuildingAssetSlot } from "./cityBuildingAssetPlan";
import type { PasteurHouseAsset } from "./pasteurHouseKitPlan";
import { HOUSES } from "../map-editor/houses";
import type { RouteHouseModel } from "./mainRouteHousePlan";

export const CITY_BUILDING_LOD_SWITCH = { near: 58, far: 72 } as const;
const LOAD_DISTANCE = 95;
const VISIBILITY_DISTANCE = 165;
const SHADOW_NEAR = 32, SHADOW_FAR = 42;
const MIN_PROPORTION_RATIO = .63;
const PASTEUR_NEAR = 57, PASTEUR_FAR = 69;
const MORNING_NEAR = 38, MORNING_FAR = 48, MORNING_LOAD_DISTANCE = 60;
const isMorningAsset = (id: CityBuildingAssetId) => id.startsWith("route-morning/");

// Vite hashes the already-approved editor GLBs into the game build. A single
// canonical model, no bundled duplicate assets or network calls at boot.
const pasteurUrls: Record<PasteurHouseAsset, () => string> = {
  old: () => new URL("../../../map-editor-assets/houses/old.glb", import.meta.url).href,
  modern: () => new URL("../../../map-editor-assets/houses/modern.glb", import.meta.url).href,
  corner: () => new URL("../../../map-editor-assets/houses/corner.glb", import.meta.url).href,
  glass: () => new URL("../../../map-editor-assets/houses/glass.glb", import.meta.url).href,
  garden: () => new URL("../../../map-editor-assets/houses/garden.glb", import.meta.url).href,
};
const isPasteurAsset = (id: CityBuildingAssetId): id is `pasteur-${PasteurHouseAsset}` => id.startsWith("pasteur-");
const pasteurAssetUrl = (id: `pasteur-${PasteurHouseAsset}`) => pasteurUrls[id.slice(8) as PasteurHouseAsset]();
const routeUrls = import.meta.glob<string>("../../../map-editor-assets/houses/**/*.glb", { eager: true, query: "?url", import: "default" });
function routeModel(id: CityBuildingAssetId): RouteHouseModel | undefined {
  return id.startsWith("route-") ? id.slice(6) as RouteHouseModel : undefined;
}
const usesEditorAsset = (id: CityBuildingAssetId) => isPasteurAsset(id) || !!routeModel(id);


export type BuildingAssetState = "waiting" | "loading" | "staged" | "mounted" | "fallback";

const assetUrl = (id: CityBuildingAssetId, far: boolean) =>
  `${import.meta.env.BASE_URL}assets/saigon/buildings/${id}${far ? "-lod" : ""}.glb`;

function measurePair(detail: THREE.Object3D, lod?: THREE.Object3D, nominalHeight?: number) {
  // Both authored levels share an origin. Fit from LOD0; never independently recenter LOD1.
  const outer = new THREE.Box3().setFromObject(detail, true);
  if (outer.isEmpty()) return null;
  const coarse = lod ? new THREE.Box3().setFromObject(lod, true) : outer;
  if (coarse.isEmpty()) return null;
  const size = outer.getSize(new THREE.Vector3());
  const coarseCenter = coarse.getCenter(new THREE.Vector3()), center = outer.getCenter(new THREE.Vector3());
  if (![size.x, size.y, size.z].every(s => Number.isFinite(s) && s > (nominalHeight ? .01 : 1)) ||
    ![coarseCenter.x, coarseCenter.y, coarseCenter.z].every(Number.isFinite)) return null;
  if (lod && (Math.abs(outer.min.y) > .06 || Math.abs(center.x) > .12 || Math.abs(center.z) > .12 ||
    !outer.clone().expandByScalar(.03).containsBox(coarse) ||
    Math.hypot(center.x - coarseCenter.x, center.z - coarseCenter.z) > .45 ||
    coarse.max.y < outer.max.y - .50)) return null;
  return { size, modelUnitScale: nominalHeight ? nominalHeight / size.y : 1, origin: new THREE.Vector3(center.x, outer.min.y, center.z) };
}

const nominalHeightFor = (id: CityBuildingAssetId) => {
  const model = routeModel(id);
  // HY3D exports are normalised to less than one GLB unit; the editor
  // catalogue retains their actual target scale. Authored GLBs use metres.
  return model && model in HOUSES && model.startsWith("hy3d-")
    ? HOUSES[model as keyof typeof HOUSES].h : undefined;
};

type AssetFit = NonNullable<ReturnType<typeof measurePair>>;

function placePair(detail: THREE.Object3D, lod: THREE.Object3D | undefined, fit: AssetFit, slot: CityBuildingAssetSlot) {
  const scale = [slot.width / fit.size.x, slot.maxHeight / fit.size.y, slot.depth / fit.size.z];
  const adjusted = scale.map(value => value / fit.modelUnitScale);
  const min = Math.min(...adjusted), max = Math.max(...adjusted);
  // The editor kit's known shophouse plots are notably deep but narrow.
  // Depth adaptation is capped; width/height proportions still cannot warp.
  if (usesEditorAsset(slot.asset)) {
    if (!Number.isFinite(max) || min < .72 || max > 1.58 || min / max < .55 ||
        Math.min(scale[0], scale[1]) / Math.max(scale[0], scale[1]) < .70) return null;
  } else if (!Number.isFinite(max) || min < .63 || max > 1.35 || min / max < MIN_PROPORTION_RATIO) return null;

  const group = new THREE.Group();
  group.name = `saigon-building-asset:${slot.asset}`;
  group.userData.parcel = slot.building.id;
  group.position.set((slot.building.x0 + slot.building.x1) / 2, slot.baseY ?? -.018, (slot.building.z0 + slot.building.z1) / 2);
  group.rotation.y = slot.yaw;
  const casters: THREE.Mesh[] = [];
  for (const [model, name] of [[detail, "near"], [lod, "far"]] as const) {
    if (!model) continue;
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.scale.set(scale[0] * .998, scale[1], scale[2] * .998);
    model.position.sub(fit.origin);
    pivot.add(model);
    model.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.receiveShadow = true;
      o.castShadow = false;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (name === "near" && materials.some(m => !m.transparent)) casters.push(o);
    });
    group.add(pivot);
  }
  return { group, casters };
}

export function fitCityBuildingAsset(detail: THREE.Object3D, lod: THREE.Object3D | undefined, slot: CityBuildingAssetSlot): THREE.Group | null {
  const fit = measurePair(detail, lod, nominalHeightFor(slot.asset));
  return fit ? placePair(detail, lod, fit, slot)?.group ?? null : null;
}

type PreparedPair = { detail: THREE.Object3D; lod?: THREE.Object3D; fit: AssetFit };
type CacheRecord =
  | { state: "loading" | "staged" | "failed" }
  | { state: "ready"; pair: PreparedPair };
type Instance = {
  slot: CityBuildingAssetSlot;
  object: ReturnType<typeof placePair>;
  far: boolean;
  shadow: boolean;
  rejected: boolean;
};

export function mountCityBuildingAssets(
  root: THREE.Object3D,
  slots: readonly CityBuildingAssetSlot[],
  legacy: ReadonlyMap<string, THREE.Group | readonly THREE.Group[]>,
  stage: StageCityAsset,
  load?: (url: string) => Promise<THREE.Object3D>,
  onAdded?: (bounds: CityBuildingAssetSlot["building"]) => void,
  software = false,
) {
  const loader = load ? undefined : new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (software) loader?.register(fleetTextureLOD);
  const read = load ?? ((url: string) => loader!.loadAsync(url).then(gltf => gltf.scene));
  const cache = new Map<CityBuildingAssetId, CacheRecord>();
  // The city owns the hidden templates and instances, disposing their shared materials/buffers once.
  const templates = new THREE.Group();
  templates.name = "saigon-building-shared-templates";
  templates.visible = false;
  let disposed = false, preparing = false;
  const entries: Instance[] = slots.map(slot => ({ slot, object: null, far: true, shadow: false, rejected: !slot.addition && !legacy.has(slot.building.id) }));
  let cx = Infinity, cz = Infinity;
  let pairRequests = 0, stageCount = 0, instances = 0;
  const distance = (e: Instance) => {
    const b = e.slot.building;
    return Math.hypot(Math.max(0, b.x0 - cx, cx - b.x1), Math.max(0, b.z0 - cz, cz - b.z1));
  };

  function setPresentation(e: Instance, meters: number) {
    if (!e.object) return;
    const pasteur = usesEditorAsset(e.slot.asset);
    // Source pack uses separate material meshes. Revert to the low-cost original
    // before distant row details become unreadable, with the same hysteresis.
    const morning = isMorningAsset(e.slot.asset);
    const reach = e.object.group.visible ? (morning ? MORNING_FAR : PASTEUR_FAR)
      : (morning ? MORNING_NEAR : PASTEUR_NEAR);
    const closeEnough = meters < (pasteur ? reach
      : (e.object.group.visible ? VISIBILITY_DISTANCE + 8 : VISIBILITY_DISTANCE));
    if (closeEnough !== e.object.group.visible) {
      e.object.group.visible = closeEnough;
      showLegacy(e.slot.building.id, !closeEnough);
    }
    if (!closeEnough) return;
    const far = !pasteur && meters > (e.far ? CITY_BUILDING_LOD_SWITCH.near : CITY_BUILDING_LOD_SWITCH.far);
    if (far !== e.far || e.object.group.children[0].visible === far) {
      e.far = far;
      e.object.group.children[0].visible = !far;
      if (e.object.group.children[1]) e.object.group.children[1].visible = far;
    }
    const shadow = !far && meters <= (e.shadow ? SHADOW_FAR : SHADOW_NEAR);
    if (shadow !== e.shadow) {
      e.shadow = shadow;
      for (const caster of e.object.casters) caster.castShadow = shadow;
    }
  }

  function showLegacy(id: string, visible: boolean) {
    const source = legacy.get(id);
    if (source instanceof THREE.Group) source.visible = visible;
    else source?.forEach(g => { g.visible = visible; });
  }

  function attach(e: Instance, pair: PreparedPair, meters: number) {
    if (e.slot.addition && meters < 1) return; // never materialize a solid on top of the player
    const group = placePair(pair.detail.clone(true), pair.lod?.clone(true), pair.fit, e.slot);
    if (!group) { e.rejected = true; return; }
    e.object = group;
    if (usesEditorAsset(e.slot.asset)) group.group.visible = false;
    setPresentation(e, meters);
    root.add(group.group);
    if (e.slot.addition) onAdded?.(e.slot.building);
    showLegacy(e.slot.building.id, !group.group.visible);
    instances++;
  }

  function start(id: CityBuildingAssetId) {
    preparing = true;
    pairRequests++;
    cache.set(id, { state: "loading" });
    const model = routeModel(id);
    const urls = model ? [routeUrls[`../../../map-editor-assets/houses/${model}.glb`]]
      : isPasteurAsset(id) ? [pasteurAssetUrl(id)] : [assetUrl(id, false), assetUrl(id, true)];
    void Promise.allSettled(urls.map(url => Promise.resolve().then(() => { if (!url) throw Error("Missing city house asset"); return read(url); }))).then(([detail, lod]) => {
      const releaseLoaded = () => {
        for (const result of [detail, lod]) if (result?.status === "fulfilled") disposeScene(result.value);
      };
      const failed = () => { preparing = false; cache.set(id, { state: "failed" }); };
      if (disposed || detail.status !== "fulfilled" || (lod !== undefined && lod.status !== "fulfilled")) {
        releaseLoaded(); failed(); return;
      }
      const far = lod?.value;
      const fit = measurePair(detail.value, far, nominalHeightFor(id));
      if (!fit) { releaseLoaded(); failed(); return; }
      const source = new THREE.Group();
      source.add(detail.value);
      if (far) source.add(far);
      source.traverse(o => { if (o instanceof THREE.Mesh) o.receiveShadow = true; });
      cache.set(id, { state: "staged" });
      stageCount++;
      stage(source, () => {
        preparing = false;
        if (disposed) { disposeScene(source); return; }
        if (!templates.parent) root.add(templates);
        templates.add(source);
        const pair = { detail: detail.value, lod: far, fit };
        cache.set(id, { state: "ready", pair });
        let closest: Instance | undefined, closestMeters = isMorningAsset(id) ? MORNING_LOAD_DISTANCE : LOAD_DISTANCE;
        for (const e of entries) {
          if (e.slot.asset !== id || e.object || e.rejected) continue;
          const meters = distance(e);
          if (meters <= closestMeters) { closest = e; closestMeters = meters; }
        }
        if (closest) attach(closest, pair, closestMeters);
      }, () => { disposeScene(source); failed(); },
        () => entries.some(e => !e.rejected && e.slot.asset === id && distance(e) < 75));
    });
  }

  return {
    update(x: number, z: number) {
      if (disposed || !Number.isFinite(x) || !Number.isFinite(z)) return;
      cx = x; cz = z;
      let pickReady: { e: Instance; pair: PreparedPair; meters: number } | undefined;
      let pickLoad: { id: CityBuildingAssetId; meters: number } | undefined;
      for (const e of entries) {
        if (e.rejected) continue;
        const meters = distance(e);
        if (e.object) { setPresentation(e, meters); continue; }
        if (meters > (isMorningAsset(e.slot.asset) ? MORNING_LOAD_DISTANCE : LOAD_DISTANCE)) continue;
        const current = cache.get(e.slot.asset);
        if (current?.state === "ready" && (!pickReady || meters < pickReady.meters)) {
          pickReady = { e, pair: current.pair, meters };
        } else if (!current && (!pickLoad || meters < pickLoad.meters)) {
          pickLoad = { id: e.slot.asset, meters };
        }
      }
      // One additional scene attach per game update and at most one asset/LOD pair in flight.
      if (pickReady) attach(pickReady.e, pickReady.pair, pickReady.meters);
      if (pickLoad && !preparing) start(pickLoad.id);
    },
    state: () => entries.map(e => {
      const state = cache.get(e.slot.asset)?.state;
      const view: BuildingAssetState = e.object ? "mounted" : e.rejected || state === "failed" ? "fallback"
        : state === "loading" || state === "staged" ? state : "waiting";
      return { asset: e.slot.asset, parcel: e.slot.building.id, street: e.slot.building.street, state: view, lod: e.object ? (e.far ? "far" : "near") : null };
    }),
    stats: () => ({ pairRequests, stageCount, instances, templatePairs: templates.children.length,
      pendingPairs: Number(preparing) }),
    stop() {
      if (disposed) return;
      disposed = true;
      for (const e of entries) if (e.object) showLegacy(e.slot.building.id, true);
    },
  };
}
