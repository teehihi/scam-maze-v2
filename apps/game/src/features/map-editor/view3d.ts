import { previewHeight, type CrossingPreview } from './crossingPreview';
import { crosswalkStripes } from './crosswalk';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { colorsForHouse, HOUSES, houseAsset, type HouseType } from './houses';
import type { Feature } from './types';
import type { StyledHouse } from './gameHouseLook';
import { isEditableFeature } from './editPermissions';
import { CENTRE_ID } from '../citymap/saigonCentre/map';
import { insideCentreLot } from '../citymap/saigonCentre/site';
import { buildingInspectionFrame, buildingOrbitPoint, stepBuildingOrbit, preferredInspectionModels, type BuildingInspectionStatus, type InspectionFrame } from './buildingInspection';

type Point = Feature['points'][number];
export type MapView3DCallbacks = {
  onSelect(id: string | null): void;
  onMove(id: string, dx: number, dz: number): void;
  onDrawPoint(x: number, z: number): void;
  onPlacementPreview?(x:number,z:number): Feature|null;
  onViewPoint?(x: number, z: number): void;
  onBuildingInspection?(state: BuildingInspectionStatus): void;
};

type Style = { color: string; y: number; width: number };
const STYLE: Record<Feature['kind'], Style> = {
  prop: { color: '#78bf87', y: 0.2, width: 0.65 },
  road: { color: '#3d4650', y: 0.015, width: 7 },
  sidewalk: { color: '#ac6e61', y: 0.13, width: 2 },
  building: { color: '#ae977f', y: 0.025, width: 1 },
  water: { color: '#365f77', y: 0.008, width: 8 },
  protected: { color: '#375b4c', y: 0.011, width: 1 },
  crosswalk: { color: '#f0e2be', y: 0.055, width: 2.8 },
  signal: { color: '#e1aa4e', y: 0.16, width: 0.45 },
};

const EDIT_COLOR = '#facc69';
const TILE_SIZE = 200;
const DRAW_TOOLS = new Set(['road', 'sidewalk', 'building', 'curb', 'crosswalk', 'signal', 'erase',
  'draw-road', 'draw-sidewalk', 'add-building']);
const FLY_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight']);
const STROKE_EPSILON = 1e-7;

/** Values stay in the same X/Z metre grid as the 2D drawer; the input is not mutated. */
export function strokeFootprint(points: readonly Point[], width: number): Point[] {
  const clean = points.filter((point, i) => i === 0 ||
    Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]) > STROKE_EPSILON);
  if (clean.length < 2 || !Number.isFinite(width) || width <= 0) return [];
  const normals = clean.slice(1).map(([x, z], i) => {
    const dx = x - clean[i][0];
    const dz = z - clean[i][1];
    const len = Math.hypot(dx, dz);
    return [-dz / len, dx / len] as Point;
  });
  const half = width / 2;
  const inner: Point[] = [];
  const outer: Point[] = [];
  clean.forEach(([x, z], i) => {
    const a = normals[Math.max(0, i - 1)];
    const b = normals[Math.min(normals.length - 1, i)];
    const length = Math.hypot(a[0] + b[0], a[1] + b[1]);
    // Shorten very acute mitres so a near reversal cannot spike yards into neighbouring lots.
    const mx = length > STROKE_EPSILON ? (a[0] + b[0]) / length : b[0];
    const mz = length > STROKE_EPSILON ? (a[1] + b[1]) / length : b[1];
    const offset = Math.min(half * 2, half / Math.max(0.5, mx * b[0] + mz * b[1]));
    inner.push([x + mx * offset, z + mz * offset]);
    outer.push([x - mx * offset, z - mz * offset]);
  });
  return [...inner, ...outer.reverse()];
}

function square(center: Point, width: number): Point[] {
  const [x, z] = center;
  const d = width / 2;
  return [[x - d, z - d], [x + d, z - d], [x + d, z + d], [x - d, z + d]];
}

export function footprintFor3D(feature: Feature): Point[] {
  const width = feature.width ?? STYLE[feature.kind].width;
  switch (feature.geometry) {
    case 'polygon': return feature.points;
    case 'line': return strokeFootprint(feature.points, width);
    case 'point': return feature.points[0] ? square(feature.points[0], width) : [];
  }
}

type MeshData = { positions: number[]; colors: number[]; indices: number[] };
type FaceRange = { id: string; end: number };
type Batch = { mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>; ranges: FaceRange[] };

function appendFeature(out: MeshData, feature: CrossingPreview, selected: boolean) {
  // A crosswalk remains one selectable entity but reads as a zebra crossing in 3D.
  if (feature.kind === 'crosswalk' && feature.geometry === 'line') {
    const width = feature.width ?? STYLE.crosswalk.width;
    for(const stripe of crosswalkStripes(feature.points)){
      appendFeature(out, { ...feature, geometry: 'polygon', points: strokeFootprint(stripe,width) }, selected);
    }
    return;
  }
  const footprint = footprintFor3D(feature);
  if (footprint.length < 3 || !footprint.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z))) return;
  const style = STYLE[feature.kind];
  const y = style.y;
  const height = feature.median ? .84 : feature.kind === 'building' ? (feature.height ?? 5) :
    feature.kind === 'protected' && feature.id.startsWith(CENTRE_ID) ? feature.height ?? 0 :
    feature.kind === 'signal' && feature.geometry === 'point' ? (feature.height ?? 3.2) :
    feature.kind === 'sidewalk' ? (feature.curbCut ? 0.025 : y) : 0;
  const baseY = feature.kind === 'sidewalk' ? 0 : y;
  const depth = Number.isFinite(height) ? Math.max(0, height) : 0;
  const top = baseY + depth + (selected ? 0.012 : 0);
  const palette=feature.kind==='building'?colorsForHouse(feature):null;
  const color = new T.Color(selected ? EDIT_COLOR : feature.tint || palette?.color || style.color);
  const cap = !selected&&palette&&!feature.tint?new T.Color(palette.roof):color.clone().multiplyScalar(feature.kind === 'building' ? 1.10 : 1);
  // triangulateShape handles concave lots, and may trim a duplicated closing vertex.
  const shape = footprint.map(([x, z]) => new T.Vector2(x, z));
  const triangles = T.ShapeUtils.triangulateShape(shape, []);
  if (!triangles.length) return;
  const addVertex = (x: number, y: number, z: number, value: T.Color) => {
    const next = out.positions.length / 3;
    out.positions.push(x, y, z);
    out.colors.push(value.r, value.g, value.b);
    return next;
  };
  const level=(x:number,z:number)=>previewHeight(feature,x,z,top,STYLE.road.y+.002);
  const roof: number[] = shape.map(({ x, y: z }) => addVertex(x, level(x,z), z, cap));
  for (const [i, j, k] of triangles) {
    // Facing upwards in Three (inverting the XY top-view convention to X/Z).
    const a = shape[i];
    const b = shape[j];
    const c = shape[k];
    const up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
    out.indices.push(roof[i], up > 0 ? roof[j] : roof[k], up > 0 ? roof[k] : roof[j]);
  }
  if (depth <= 0) return;
  // Side quads have their own normals: no rounded normals across walls/cap.
  const ccw = T.ShapeUtils.area(shape) > 0;
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i];
    const b = shape[(i + 1) % shape.length];
    const face = color.clone().multiplyScalar(i % 2 === 0 ? 0.89 : 0.96);
    const p = addVertex(a.x, baseY, a.y, face);
    addVertex(b.x, baseY, b.y, face);
    addVertex(b.x, level(b.x,b.y), b.y, face);
    addVertex(a.x, level(a.x,a.y), a.y, face);
    if (ccw) out.indices.push(p, p + 3, p + 1, p + 1, p + 3, p + 2);
    else out.indices.push(p, p + 1, p + 3, p + 1, p + 2, p + 3);
  }
}

function buildBatch(features: readonly Feature[], material: T.MeshLambertMaterial,
  idOf: (feature: Feature) => string, selected = false): Batch {
  const out: MeshData = { positions: [], colors: [], indices: [] };
  const ranges: FaceRange[] = [];
  for (const feature of features) {
    const first = out.indices.length;
    appendFeature(out, feature, selected);
    if (out.indices.length !== first) ranges.push({ id: idOf(feature), end: out.indices.length / 3 });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(out.positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(out.colors, 3));
  geometry.setIndex(out.indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  if (!ranges.length) mesh.visible = false;
  return { mesh, ranges };
}

function faceId(ranges: FaceRange[], face: number): string | undefined {
  let lo = 0;
  let hi = ranges.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (face < ranges[mid].end) hi = mid;
    else lo = mid + 1;
  }
  return ranges[lo]?.id;
}

type Tile = { features: Feature[]; ids: string[]; batch?: Batch };
function sameVisual(a: CrossingPreview, b: CrossingPreview) {
  if(a.ramp || b.ramp) {
    if(!a.ramp || !b.ramp || a.ramp.depth!==b.ramp.depth || a.ramp.ux!==b.ramp.ux || a.ramp.uz!==b.ramp.uz ||
       a.ramp.edge.x!==b.ramp.edge.x || a.ramp.edge.z!==b.ramp.edge.z)return false;
  }
  return a === b || (a.id === b.id && a.kind === b.kind && a.geometry === b.geometry &&
    a.width === b.width && a.height === b.height && a.tint === b.tint && a.curbCut === b.curbCut && a.houseType===b.houseType && a.houseAngle===b.houseAngle &&
    a.points.length === b.points.length &&
    a.points.every((p, i) => p[0] === b.points[i][0] && p[1] === b.points[i][1]));
}
type Drag =
  | { mode: 'look'; id: number; x: number; y: number }
  | { mode: 'draw'; id: number; x: number; y: number }
  | { mode: 'orbit'; id:number; x:number; y:number; fromX:number; fromY:number; moved:boolean; selectOnTap:boolean }
  | { mode: 'move'; id: number; x: number; y: number; featureId: string; planeY: number;
      origin: T.Vector3 | null; dx: number; dz: number; active: boolean; sensitivity: number };
const noOp = () => {};

export function createMapView3D(container: HTMLElement, callbacks: MapView3DCallbacks) {
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:absolute;z-index:2;left:16px;right:16px;top:16px;padding:12px 16px;border-radius:10px;background:#152332;color:#f5dbb2;pointer-events:none;font:14px system-ui';
  status.hidden = true;
  const newCanvas = document.createElement('canvas');
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: newCanvas, antialias: true, powerPreference: 'low-power' });
  } catch {
    status.hidden = false;
    status.textContent = 'Không mở được WebGL 2. Bạn vẫn có thể xem, sửa và lưu bản nháp trong chế độ 2D.';
    container.append(status);
    return {
      setScene: noOp, focus: noOp, setTool: noOp, clearPlacement: noOp, zoomBuildingInspection: noOp, pinchZoom: noOp, rotateBuildingInspection: noOp, setHouseIsolation: noOp,
      setBuildingInspection(id: string | null | undefined) {
        callbacks.onBuildingInspection?.({ id: id ?? null, result: id ? 'unavailable' : 'none' });
      },
      dispose: () => status.remove(),
    };
  }
  const scene = new T.Scene();
  scene.background = new T.Color('#b2c0c7');
  scene.fog = new T.Fog('#b2c0c7', 850, 3800);
  const camera = new T.PerspectiveCamera(58, 1, 0.35, 4600);
  camera.rotation.order = 'YXZ';
  const sky = new T.HemisphereLight('#f6f6ff', '#917b6a', 1.55);
  const sun = new T.DirectionalLight('#fff0d4', 1.5);
  sun.position.set(-160, 260, 110);
  const inspectionLight = new T.AmbientLight('#ffffff', 1.12);
  inspectionLight.visible = false;
  scene.add(sky, sun, inspectionLight);
  const floor = new T.Mesh(new T.PlaneGeometry(12_000, 12_000),
    new T.MeshBasicMaterial({ color: '#778479', depthWrite: false }));
  // A huge ground quad loses Z precision on 16-bit software depth buffers.
  // Draw the background first without depth writes; grass/road/buildings own the real depth.
  floor.renderOrder = -10;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.025;
  scene.add(floor);
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Bản đồ 3D. Giữ chuột phải để xoay. WASD để bay ngang, Q và E để hạ và nâng.');
  canvas.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;cursor:grab';
  container.append(canvas, status);

  const lookup = new Map<string, Feature>();
  const visibleById = new Map<string, { features: Feature[]; tiles: Set<Tile> }>();
  const tiles = new Map<string, Tile>();
  const batches = new Map<T.Object3D, Batch>();
  const art = new Map<string,{obj:T.Group;key:HouseType;x:number;z:number}>();
  const pending = new Map<string,HouseType>();
  const failedAssets = new Set<HouseType>();
  let wantedArt = new Map<string,HouseType>();
  const assets = new Map<HouseType,Promise<{model:T.Group;bounds:T.Box3}|null>>();
  const loader = new GLTFLoader();
  const ghostMaterial = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.63,depthWrite:false});
  let ghostBatch:Batch|null=null,ghostKey='';

  let features: readonly Feature[] | null = null;
  let selection: string | null = null;
  let selectedBatch: Batch | null = null;
  let tool = 'select';
  let drag: Drag | null = null;
  let frameId = 0;
  let lastFrame = 0;
  let lastNotify = -Infinity;
  let stopped = false;
  let disposed = false;
  let yaw = 0;
  let pitch = 0;
  let inspecting = false;
  let isolateHouse = false;
  let inspectionId: string | null = null;
  let inspectionFrame: InspectionFrame | null = null;
  let inspectionBaseDistance = 0;
  let inspectionStatusKey = '';
  let modelVisitX = Infinity, modelVisitZ = Infinity;
  const keys = new Set<string>();
  const ray = new T.Raycaster();
  const ndc = new T.Vector2();
  const plane = new T.Plane(new T.Vector3(0, 1, 0));
  const delta = new T.Vector3();

  function notify(now = performance.now(), force = false) {
    if (force || now - lastNotify > 120) {
      lastNotify = now;
      callbacks.onViewPoint?.(camera.position.x, camera.position.z);
    }
  }
  function refresh() {
    if (!frameId && !disposed && !stopped) frameId = requestAnimationFrame(render);
  }
  function render(now: number) {
    frameId = 0;
    if (disposed || stopped) return;
    const dt = lastFrame ? Math.min(0.08, (now - lastFrame) / 1000) : 1 / 60;
    lastFrame = now;
    const forwards = +keys.has('KeyW') - +keys.has('KeyS');
    const right = +keys.has('KeyD') - +keys.has('KeyA');
    const up = +keys.has('KeyE') - +keys.has('KeyQ');
    const flying = !inspecting && !drag && Boolean(forwards || right || up);
    if (flying) {
      delta.set(-Math.sin(yaw) * forwards + Math.cos(yaw) * right, up,
        -Math.cos(yaw) * forwards - Math.sin(yaw) * right);
      const speed = Math.min(135, Math.max(9, camera.position.y * 0.95));
      camera.position.addScaledVector(delta.normalize(),
        speed * dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.5 : 1));
      camera.position.y = T.MathUtils.clamp(camera.position.y, 1.25, 450);
      notify(now);
      if (features && Math.hypot(modelVisitX-camera.position.x, modelVisitZ-camera.position.z)>24) showHouseArt(features);
    }
    renderer.render(scene, camera);
    if (flying) refresh();
    else lastFrame = 0;
  }
  function orient() {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    refresh();
  }
  function focus(x: number, z: number, height = 100) {
    if (![x, z, height].every(Number.isFinite)) return;
    if (inspecting && inspectionFrame) {
      if (Math.hypot(inspectionFrame.x - x, inspectionFrame.z - z) < .2) { fitInspection(true); return; }
      setBuildingInspection(null);
    }
    // The default 30 m flyover would start against the top of the podium.
    const overview = lookup.has(CENTRE_ID) && insideCentreLot(x,z) && height>2 && height<=100;
    const y = overview ? 243 : T.MathUtils.clamp(height, 1.25, 450);
    const offset = overview ? 230 : y <= 2 ? 0 : 0.53 * y;
    if (overview) yaw=-.96;
    camera.position.set(x + Math.sin(yaw) * offset, y, z + Math.cos(yaw) * offset);
    pitch = offset ? -Math.atan2(y-(overview?70:0), offset) : 0;
    orient();
    if (overview) callbacks.onViewPoint?.(x,z);
    else notify(undefined, true);
    if (features) showHouseArt(features);
  }
  function reportInspection() {
    const f = inspectionId ? lookup.get(inspectionId) : undefined;
    const result: BuildingInspectionStatus['result'] = !inspecting || f?.kind !== 'building' ? 'none'
      : !f.houseType ? 'unlinked' : art.has(f.id) ? 'model' : failedAssets.has(f.houseType) ? 'unavailable' : 'loading';
    const id = result === 'none' ? null : inspectionId;
    const stateKey = `${id ?? ''}:${result}`;
    if (inspectionStatusKey === stateKey) return;
    inspectionStatusKey = stateKey;
    canvas.dataset.inspectionResult = result;
    callbacks.onBuildingInspection?.({ id, result });
  }
  function orientInspection() {
    if (!inspectionFrame) return;
    camera.position.set(...buildingOrbitPoint(inspectionFrame));
    camera.lookAt(inspectionFrame.x, inspectionFrame.y, inspectionFrame.z);
    camera.updateMatrixWorld();
    yaw = camera.rotation.y;
    pitch = camera.rotation.x;
    refresh();
  }
  function fitInspection(reset = false) {
    const f = inspectionId ? lookup.get(inspectionId) : undefined;
    const target = buildingInspectionFrame(f, camera.aspect, camera.fov);
    if (!target) { inspectionFrame = null; inspectionBaseDistance = 0; return; }
    const previous = inspectionFrame;
    if (!isolateHouse) target.distance *= 1.22;
    const base = target.distance;
    if (previous && !reset) {
      target.azimuth = previous.azimuth;
      target.elevation = previous.elevation;
      target.distance *= previous.distance / (inspectionBaseDistance || previous.distance);
    }
    inspectionBaseDistance = base;
    inspectionFrame = target;
    orientInspection();
    callbacks.onViewPoint?.(target.x, target.z);
  }
  function setBuildingInspection(id: string | null | undefined) {
    if (inspecting === (id !== undefined) && inspectionId === (id ?? null)) return;
    finishDrag();
    clearPlacement();
    keys.clear();
    const wasInspecting = inspecting;
    const previousInspection = inspectionId;
    inspecting = id !== undefined;
    inspectionId = id ?? null;
    canvas.dataset.buildingInspection = String(inspecting);
    canvas.setAttribute('aria-label', inspecting
      ? 'Xem công trình. Kéo để xoay, cuộn để zoom, bấm để chọn nhà. Shift và kéo để dời nhà.'
      : 'Bản đồ 3D. Giữ chuột phải để xoay. WASD để bay ngang, Q và E để hạ và nâng.');
    inspectionLight.visible = inspecting;
    sky.visible = sun.visible = !inspecting;
    if (inspecting) fitInspection(true);
    else { inspectionFrame = null; inspectionBaseDistance = 0; }
    if (isolateHouse && wasInspecting !== inspecting) {
      for (const tile of tiles.values()) if (tile.features.some(f => f.kind === 'building')) renderTile(tile);
    } else if (isolateHouse) {
      for (const id of [previousInspection, inspectionId]) if (id) {
        for (const tile of visibleById.get(id)?.tiles ?? []) renderTile(tile);
      }
    }
    if (features) showHouseArt(features);
    renderSelected();
    reportInspection();
    updateCursor();
    refresh();
  }
  function setHouseIsolation(enabled:boolean) {
    if (isolateHouse === enabled) return;
    isolateHouse = enabled;
    if (!inspecting) return;
    for (const tile of tiles.values()) if (tile.features.some(f => f.kind === 'building')) renderTile(tile);
    if (features) showHouseArt(features);
    renderSelected();
    refresh();
  }

  function rotateBuildingInspection(direction: 'left' | 'right') {
    if (!inspecting || !inspectionFrame) return;
    inspectionFrame = stepBuildingOrbit(inspectionFrame, direction);
    orientInspection();
  }

  function zoomBuildingInspection(factor: number) {
    if (!inspectionFrame || !Number.isFinite(factor) || factor <= 0) return;
    inspectionFrame.distance = T.MathUtils.clamp(inspectionFrame.distance * factor,
      inspectionFrame.radius * 1.22, inspectionBaseDistance * 5);
    orientInspection();
  }
  function pinchZoom(factor: number) {
    if (drag || !Number.isFinite(factor) || factor <= 0) return;
    if (inspecting && inspectionFrame) { zoomBuildingInspection(1 / factor); return; }
    const next = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) / factor) * 180 / Math.PI;
    camera.fov = T.MathUtils.clamp(next, 24, 78);
    camera.updateProjectionMatrix();
    refresh();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight), false);
    camera.aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    if (inspecting && inspectionFrame) fitInspection();
    refresh();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  function remove(batch?: Batch | null) {
    if (!batch) return;
    batches.delete(batch.mesh);
    scene.remove(batch.mesh);
    batch.mesh.geometry.dispose();
  }
  function add(batch: Batch) {
    scene.add(batch.mesh);
    if (batch.ranges.length) batches.set(batch.mesh, batch);
  }
  function visibleId(feature: Feature) {
    return feature.owner ?? feature.id;
  }
  function renderTile(tile: Tile) {
    remove(tile.batch);
    tile.batch = buildBatch(tile.features.filter(item => visibleId(item) !== selection).map(proxy), material, visibleId);
    add(tile.batch);
  }
  function renderSelected() {
    remove(selectedBatch);
    selectedBatch = null;
    const visible = selection ? visibleById.get(selection) : undefined;
    if (!visible) return;
    selectedBatch = buildBatch(visible.features.map(proxy), material, visibleId, true);
    add(selectedBatch);
    if (drag?.mode === 'move' && drag.featureId === selection) {
      selectedBatch.mesh.position.set(drag.dx, 0, drag.dz);
      selectedBatch.mesh.updateMatrixWorld();
    }
  }
  function proxy(f:Feature):Feature {
    // Solo hides only surrounding building volumes; pavement and footprints stay visible.
    if (inspecting && isolateHouse && inspectionId && f.kind === 'building' && f.id !== inspectionId)
      return { ...f,height:0,tint:'#848980' };
    return art.has(f.id) ? { ...f,height:0 } : f;
  }
  function paintArt(a:{obj:T.Group;key:HouseType;x:number;z:number},f:Feature){
    const xs=f.points.map(p=>p[0]),zs=f.points.map(p=>p[1]);
    a.x=(Math.min(...xs)+Math.max(...xs))/2;a.z=(Math.min(...zs)+Math.max(...zs))/2;
    const angle=Math.PI-(f.houseAngle??0)*Math.PI/180;
    const look=(f as StyledHouse).gameHouse;
    if(look?.alongFront){const t=(f.houseAngle??0)*Math.PI/180;a.x+=Math.sin(t)*look.alongFront;a.z-=Math.cos(t)*look.alongFront;}
    a.obj.rotation.y=angle;a.obj.position.set(a.x,.025,a.z);
    a.obj.scale.x=(look?look.width*.998:HOUSES[a.key].w)/a.obj.userData.baseWidth;
    a.obj.scale.z=(look?look.depth*.998:HOUSES[a.key].d)/a.obj.userData.baseDepth;
    a.obj.scale.y=(look?.height??f.height??a.obj.userData.baseHeight)/a.obj.userData.baseHeight;
    if(drag?.mode==='move'&&drag.featureId===f.id)a.obj.position.set(a.x+drag.dx,.025,a.z+drag.dz);
  }
  function showHouseArt(next:readonly Feature[]){
    // Keep the selected model above the cap, and use only nearby drafts for context.
    modelVisitX = inspectionFrame?.x ?? camera.position.x;
    modelVisitZ = inspectionFrame?.z ?? camera.position.z;
    const want = preferredInspectionModels(next, inspecting ? inspectionId : selection, modelVisitX, modelVisitZ);
    wantedArt = new Map(want.map(f=>[f.id,f.houseType!]));
    for(const id of pending.keys())if(!wantedArt.has(id))pending.delete(id);
    for(const [id,a] of art){if(wantedArt.get(id)!==a.key){
      scene.remove(a.obj);art.delete(id);
      for(const tile of visibleById.get(id)?.tiles??[])renderTile(tile);
    }}
    for(const f of want){
      const key=f.houseType!, a=art.get(f.id);
      if(a){a.obj.visible=!inspecting||!isolateHouse||!inspectionId||f.id===inspectionId;paintArt(a,f);continue;}
      if(pending.get(f.id)===key||failedAssets.has(key))continue;
      pending.set(f.id,key);
      let promise=assets.get(key);
      if(!promise){
        promise=loader.loadAsync(houseAsset(key,'glb')).then(({scene:model})=>{
          const bounds = new T.Box3().setFromObject(model);
          const size = bounds.getSize(new T.Vector3());
          return Math.min(size.x, size.y, size.z) > .01 ? {model,bounds} : null;
        }).catch(()=>null);
        assets.set(key,promise);
      }
      void promise.then(asset=>{
        if(disposed||pending.get(f.id)!==key)return;
        pending.delete(f.id);
        const curr=lookup.get(f.id);
        if(!asset) { failedAssets.add(key); reportInspection(); return; }
        if(curr?.houseType!==key||wantedArt.get(f.id)!==key)return;
        const item=new T.Group(), instance=asset.model.clone(true), center=asset.bounds.getCenter(new T.Vector3());
        instance.position.sub(new T.Vector3(center.x,asset.bounds.min.y,center.z));
        instance.traverse(o=>{o.userData.houseId=f.id;});
        item.userData.baseHeight=Math.max(.5,asset.bounds.max.y-asset.bounds.min.y);
        const size=asset.bounds.getSize(new T.Vector3());item.userData.baseWidth=size.x;item.userData.baseDepth=size.z;
        item.add(instance);item.visible=!inspecting||!isolateHouse||!inspectionId||f.id===inspectionId;
        const fresh={obj:item,key,x:0,z:0};paintArt(fresh,curr);
        art.set(f.id,fresh);scene.add(item);
        for(const tile of visibleById.get(f.id)?.tiles??[])renderTile(tile);
        if(f.id===selection)renderSelected();
        reportInspection();
        refresh();
      });
    }
  }
  function clearPlacement(){
    if(ghostBatch){scene.remove(ghostBatch.mesh);ghostBatch.mesh.geometry.dispose();ghostBatch=null;ghostKey='';refresh();}
  }
  function showPlacement(x:number,y:number){
    if((tool!=='building'&&tool!=='erase'&&tool!=='crosswalk')||!callbacks.onPlacementPreview)return;
    const point=ground(x,y), f=point&&callbacks.onPlacementPreview(point.x,point.z);
    if(!f){clearPlacement();return;}
    const key=JSON.stringify([f.points,f.height,f.width,f.tint]);
    if(key===ghostKey)return;
    clearPlacement();ghostKey=key;ghostBatch=buildBatch([f],ghostMaterial,x=>x.id);scene.add(ghostBatch.mesh);refresh();
  }
  function setScene(next: readonly Feature[], selected: string | null) {
    if (next === features && selected === selection) return;
    const previousSelection = selection;
    const previousTargetFeature = inspectionId ? lookup.get(inspectionId) : undefined;
    const previousSelectionTiles = previousSelection ? visibleById.get(previousSelection)?.tiles : undefined;
    selection = selected;
    if (next === features) {
      const selectionTiles = selection ? visibleById.get(selection)?.tiles : undefined;
      for (const tile of new Set([...(previousSelectionTiles ?? []), ...(selectionTiles ?? [])])) renderTile(tile);
    } else {
      const initial = features === null;
      features = next;
      const oldTiles = new Map(tiles);
      const grouped = new Map<string, Feature[]>();
      tiles.clear();
      lookup.clear();
      visibleById.clear();
      for (const feature of next) lookup.set(feature.id, feature);
      // The unedited guide is a centreline, not a second surface. Its owner-linked
      // meshes carry the exact assembled game polygons, but pick back to the guide.
      const exactOwners = new Set(next.filter(f => f.owner && f.geometry === 'polygon').map(f => f.owner));
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const feature of next) {
        const p = feature.points[0];
        if (!p || !p.every(Number.isFinite) || exactOwners.has(feature.id)) continue;
        for (const [x, z] of feature.points) {
          if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x);
          z1 = Math.max(z1, z);
        }
        const key = `${Math.floor(p[0] / TILE_SIZE)},${Math.floor(p[1] / TILE_SIZE)}`;
        let group = grouped.get(key);
        if (!group) { group = []; grouped.set(key, group); }
        group.push(feature);
      }
      for (const [key, group] of grouped) {
        const oldTile = oldTiles.get(key);
        oldTiles.delete(key);
        const tile: Tile = { features: group, ids: group.map(visibleId), batch: oldTile?.batch };
        tiles.set(key, tile);
        let containsSelected = false;
        for (const feature of group) {
          const id = visibleId(feature);
          containsSelected ||= id === selection;
          let visible = visibleById.get(id);
          if (!visible) { visible = { features: [], tiles: new Set() }; visibleById.set(id, visible); }
          visible.features.push(feature);
          visible.tiles.add(tile);
        }
        // A document edit re-triangulates only affected tile(s). Existing geometry is
        // kept in the GPU for all unaffected tiles; camera movement never enters this path.
        if (!oldTile || previousSelectionTiles?.has(oldTile) || containsSelected ||
            group.length !== oldTile.features.length ||
            group.some((feature, index) => tile.ids[index] !== oldTile.ids[index] ||
              !sameVisual(feature, oldTile.features[index]))) renderTile(tile);
      }
      for (const stale of oldTiles.values()) remove(stale.batch);
      if (Number.isFinite(x0)) {
        const x = (x0 + x1) / 2;
        const z = (z0 + z1) / 2;
        floor.position.set(x, -0.025, z);
        if (initial) focus(x, z, 180);
      }
    }
    if (inspecting) {
      const selectedFeature = selected ? lookup.get(selected) : undefined;
      const pick = selectedFeature?.kind === 'building' ? selectedFeature.id :
        (inspectionId && lookup.get(inspectionId)?.kind === 'building' && selected === previousSelection ? inspectionId : null);
      const changedTarget = inspectionId !== pick;
      inspectionId = pick;
      const target = pick ? lookup.get(pick) : undefined;
      if (changedTarget) for (const feature of [previousTargetFeature, target]) if (feature) {
        for (const tile of visibleById.get(feature.id)?.tiles ?? []) renderTile(tile);
      }
      if (changedTarget || (target && (!previousTargetFeature || !sameVisual(target, previousTargetFeature)))) {
        fitInspection(changedTarget);
      }
    }
    showHouseArt(next);
    reportInspection();
    renderSelected();
    refresh();
  }

  function cast(x: number, y: number) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;
    ndc.set(2 * (x - bounds.left) / bounds.width - 1, 1 - 2 * (y - bounds.top) / bounds.height);
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    return true;
  }
  function ground(x: number, y: number, height = 0) {
    if (!cast(x, y)) return null;
    plane.constant = -height;
    const point = ray.ray.intersectPlane(plane, new T.Vector3());
    return point && point.distanceTo(camera.position) <= camera.far ? point : null;
  }
  function pick(x: number, y: number) {
    if (!cast(x, y)) return null;
    const hit = ray.intersectObjects([...batches.keys(),...Array.from(art.values(),a=>a.obj).filter(m=>m.visible)], true)[0];
    if (!hit || hit.faceIndex == null) return null;
    const batch = batches.get(hit.object);
    const id = hit.object.userData.houseId as string|undefined || (batch && faceId(batch.ranges, hit.faceIndex));
    return id ? { id, point: hit.point } : null;
  }
  function pointerdown(event: PointerEvent) {
    if (drag || (event.button !== 0 && event.button !== 2)) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    // If geometry was added before the first animation frame, picking should already see correct matrices.
    scene.updateMatrixWorld();
    const x = event.clientX, y = event.clientY;
    if (inspecting && (event.button === 2 || (!DRAW_TOOLS.has(tool) && !event.shiftKey))) {
      drag = { mode:'orbit', id:event.pointerId, x, y, fromX:x, fromY:y, moved:false, selectOnTap:event.button===0 };
      canvas.style.cursor = 'grabbing';
    } else if (event.button === 2) {
      drag = { mode: 'look', id: event.pointerId, x, y };
      canvas.style.cursor = 'grabbing';
    } else if (DRAW_TOOLS.has(tool)) {
      drag = { mode: 'draw', id: event.pointerId, x, y };
    } else {
      const hit = pick(x, y);
      callbacks.onSelect(hit?.id ?? null);
      const chosen = hit && lookup.get(hit.id);
      if (!hit || !chosen || !isEditableFeature(chosen)) return;
      // A façade above the horizon can be picked too, so the drag plane uses its observed hit height.
      let planeY = hit.point.y;
      if (Math.abs(camera.position.y - planeY) < 0.65) planeY = 0;
      drag = {
        mode: 'move', id: event.pointerId, featureId: hit.id, x, y, planeY,
        origin: ground(x, y, planeY), dx: 0, dz: 0, active: false,
        sensitivity: 2 * hit.point.distanceTo(camera.position) *
          Math.tan(T.MathUtils.degToRad(camera.fov / 2)) / Math.max(1, canvas.clientHeight),
      };
    }
    try { canvas.setPointerCapture(event.pointerId); } catch { /* detached test host */ }
  }
  function pointermove(event: PointerEvent) {
    if(!drag){showPlacement(event.clientX,event.clientY);return;}
    if (drag.id !== event.pointerId) return;
    const x = event.clientX, y = event.clientY;
    if (drag.mode === 'orbit') {
      if (!drag.moved && Math.hypot(x-drag.fromX,y-drag.fromY)<4) return;
      drag.moved = true;
      if (inspectionFrame) {
        inspectionFrame.azimuth -= (x-drag.x)*.008;
        inspectionFrame.elevation = T.MathUtils.clamp(inspectionFrame.elevation + (y-drag.y)*.007, .055, 1.38);
        orientInspection();
      } else {
        yaw -= (x-drag.x)*.0035;
        pitch = T.MathUtils.clamp(pitch - (y-drag.y)*.0035, -1.55, 1.55);
        orient();
      }
      drag.x=x; drag.y=y;
    } else if (drag.mode === 'look') {
      yaw -= (x - drag.x) * 0.0035;
      pitch = T.MathUtils.clamp(pitch - (y - drag.y) * 0.0035, -1.55, 1.55);
      drag.x = x;
      drag.y = y;
      orient();
    } else if (drag.mode === 'move') {
      if (!drag.active && Math.hypot(x - drag.x, y - drag.y) < 4) return;
      drag.active = true;
      const point = drag.origin && ground(x, y, drag.planeY);
      const screenX = (x - drag.x) * drag.sensitivity;
      const screenY = (y - drag.y) * drag.sensitivity;
      const limit = Math.max(20, Math.hypot(screenX, screenY) * 8);
      // Close to the horizon ray/plane intersections become impractically far away.
      if (point && drag.origin && point.distanceTo(drag.origin) <= limit) {
        drag.dx = point.x - drag.origin.x;
        drag.dz = point.z - drag.origin.z;
      } else {
        drag.dx = Math.cos(yaw) * screenX + Math.sin(yaw) * screenY;
        drag.dz = -Math.sin(yaw) * screenX + Math.cos(yaw) * screenY;
      }
      if (selectedBatch && selection === drag.featureId) {
        selectedBatch.mesh.position.set(drag.dx, 0, drag.dz);
      }
      const a=art.get(drag.featureId);if(a)a.obj.position.set(a.x+drag.dx,.025,a.z+drag.dz);
      canvas.style.cursor = 'grabbing';
      refresh();
    }
  }
  function finishDrag(event?: PointerEvent, accept = false) {
    const prev = drag;
    if (!prev || (event && prev.id !== event.pointerId)) return;
    drag = null;
    if (canvas.hasPointerCapture(prev.id)) canvas.releasePointerCapture(prev.id);
    updateCursor();
    if (selectedBatch && prev.mode === 'move') selectedBatch.mesh.position.set(0, 0, 0);
    if(prev.mode==='move'){const a=art.get(prev.featureId);if(a)a.obj.position.set(a.x,.025,a.z);}
    if (accept && event && prev.mode === 'orbit' && !prev.moved && prev.selectOnTap) {
      const hit = pick(event.clientX,event.clientY);
      if (hit && lookup.get(hit.id)?.kind === 'building') {
        setBuildingInspection(hit.id);
        callbacks.onSelect(hit.id);
      }
    } else if (accept && event && prev.mode === 'draw' && Math.hypot(
      prev.x - event.clientX, prev.y - event.clientY) < 4) {
      const point = ground(event.clientX, event.clientY);
      if (point) callbacks.onDrawPoint(point.x, point.z);
    } else if (accept && prev.mode === 'move' && prev.active && Math.hypot(prev.dx, prev.dz) > 0.02) {
      callbacks.onMove(prev.featureId, prev.dx, prev.dz);
    }
    refresh();
  }
  function updateCursor() {
    canvas.style.cursor = DRAW_TOOLS.has(tool) ? 'crosshair' : 'grab';
  }
  function setTool(next: string) {
    if (tool !== next) {finishDrag();clearPlacement();}
    tool = next;
    updateCursor();
  }
  function pointerup(event: PointerEvent) { finishDrag(event, true); }
  function pointercancel(event: PointerEvent) { finishDrag(event); }
  function suppressContext(event: Event) { event.preventDefault(); }
  function keydown(event: KeyboardEvent) {

    if (inspecting && inspectionFrame && !event.metaKey && !event.ctrlKey && !event.altKey
      && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Equal','Minus'].includes(event.code)) {
      event.preventDefault();
      if (event.code === 'Equal' || event.code === 'Minus') zoomBuildingInspection(event.code === 'Equal' ? .84 : 1/.84);
      else {
        inspectionFrame.azimuth += event.code === 'ArrowLeft' ? .13 : event.code === 'ArrowRight' ? -.13 : 0;
        inspectionFrame.elevation = T.MathUtils.clamp(inspectionFrame.elevation +
          (event.code === 'ArrowUp' ? .11 : event.code === 'ArrowDown' ? -.11 : 0), .055, 1.38);
        orientInspection();
      }
      return;
    }
    if (inspecting || !FLY_KEYS.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    keys.add(event.code);
    refresh();
  }
  function keyup(event: KeyboardEvent) {
    if (keys.delete(event.code)) { notify(undefined, true); refresh(); }
  }
  function blur() {
    keys.clear();
    finishDrag();
  }
  function lost(event: Event) {
    event.preventDefault();
    stopped = true;
    blur();
    status.hidden = false;
    status.textContent = 'Bộ vẽ 3D tạm ngắt. Bạn vẫn có thể tiếp tục bằng bản đồ 2D.';
  }
  function restored() {
    stopped = false;
    status.hidden = true;
    refresh();
  }
  canvas.addEventListener('pointerdown', pointerdown);
  canvas.addEventListener('pointermove', pointermove);
  canvas.addEventListener('pointerleave', clearPlacement);
  canvas.addEventListener('pointerup', pointerup);
  canvas.addEventListener('pointercancel', pointercancel);
  canvas.addEventListener('lostpointercapture', pointercancel);
  canvas.addEventListener('contextmenu', suppressContext);
  canvas.addEventListener('wheel', (event) => {
    if (!inspecting || !inspectionFrame) return;
    event.preventDefault();
    const dy = event.deltaMode === 1 ? event.deltaY * 12 : event.deltaMode === 2 ? event.deltaY * 240 : event.deltaY;
    zoomBuildingInspection(Math.exp(T.MathUtils.clamp(dy, -140, 140) * .0036));
  }, { passive:false });
  canvas.addEventListener('keydown', keydown);
  canvas.addEventListener('keyup', keyup);
  canvas.addEventListener('blur', blur);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  window.addEventListener('blur', blur);
  focus(0, 0, 140);

  return {
    setScene, focus, setTool, clearPlacement, setBuildingInspection, zoomBuildingInspection, pinchZoom, rotateBuildingInspection, setHouseIsolation,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener('blur', blur);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      for (const tile of tiles.values()) remove(tile.batch);
      remove(selectedBatch);
      clearPlacement();ghostMaterial.dispose();
      for(const a of art.values())scene.remove(a.obj);art.clear();pending.clear();
      material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      status.remove();
    },
  };
}
