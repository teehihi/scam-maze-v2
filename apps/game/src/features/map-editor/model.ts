import { cleanAsphaltRing, rectRoadPath } from './roadFootprint';
import { styledExtensionRuns } from './roadExtension';
import { connectDraftSidewalks, type RoadSurfaceRun } from './roadSidewalks';
import { isAlexBoarding, isEditableFeature } from './editPermissions';
import { applySidewalkCuts, isEraserRectangle } from './sidewalkCuts';
import { isHouseType } from './houses';
import type { Bounds, Conflict, Feature, FeaturePatch, Operation, Point, Snapshot } from './types';
export type { Bounds, Conflict, Feature, FeaturePatch, GeometryKind, FeatureKind, Operation, Point, Snapshot } from './types';

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
type State = Map<string, Feature>;
const storagePrefix = 'scammaze:v2:map-editor:draft:v1:';
const EPS = 1e-7;
const MAX_DRAFT_BYTES = 2 * 1024 * 1024;
const MAX_OPERATIONS = 2_000;
const MAX_POINTS = 512;
const FEATURE_KEYS = ['id', 'kind', 'geometry', 'points', 'label', 'width', 'height', 'locked', 'tint', 'owner', 'curbCut', 'houseType', 'houseAngle', 'sidewalkErase', 'propKind', 'propAngle', 'propFacing'] as const;
function fileTooLarge(text: string) {
  return text.length > MAX_DRAFT_BYTES || new TextEncoder().encode(text).byteLength > MAX_DRAFT_BYTES;
}
const KINDS = new Set(['road', 'sidewalk', 'building', 'crosswalk', 'signal', 'water', 'protected', 'prop']);

function fail(message: string): never { throw new Error(message); }
function isNumber(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value); }

function record(input: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)
    || (Object.getPrototypeOf(input) !== Object.prototype && Object.getPrototypeOf(input) !== null)
    || Object.getOwnPropertyNames(input).some((key) => !allowed.includes(key))
    || Object.getOwnPropertySymbols(input).length) fail('Invalid draft fields.');
  for (const field of Object.values(Object.getOwnPropertyDescriptors(input))) {
    if (!('value' in field)) fail('Invalid draft field descriptor.');
  }
  return input as Record<string, unknown>;
}

function readId(id: unknown): string {
  if (typeof id !== 'string' || !id.length || id.length > 240 || id.trim() !== id || /[\x00-\x1f\x7f]/.test(id)
    || id === '__proto__' || id === 'constructor' || id === 'prototype') fail('Invalid feature ID.');
  return id;
}

function cloneFeature(feature: Feature): Feature {
  return { ...feature, points: feature.points.map(([x, z]) => [x, z]) };
}

function area(points: Point[]) {
  const [x, z] = points[0] ?? [0, 0];
  return points.reduce((total, a, i) => {
    const b = points[(i + 1) % points.length];
    return total + (a[0] - x) * (b[1] - z) - (a[1] - z) * (b[0] - x);
  }, 0) / 2;
}
function dist2(a: Point, b: Point) { return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; }
function cross(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function onSegment(a: Point, b: Point, p: Point) {
  const distance = Math.sqrt(dist2(a, b));
  return Math.abs(cross(a, b, p)) <= EPS * Math.max(1, distance)
    && p[0] >= Math.min(a[0], b[0]) - EPS && p[0] <= Math.max(a[0], b[0]) + EPS
    && p[1] >= Math.min(a[1], b[1]) - EPS && p[1] <= Math.max(a[1], b[1]) + EPS;
}
function properCross(a: Point, b: Point, c: Point, d: Point) {
  const x = cross(a, b, c), y = cross(a, b, d), u = cross(c, d, a), v = cross(c, d, b);
  return ((x < -EPS && y > EPS) || (y < -EPS && x > EPS))
    && ((u < -EPS && v > EPS) || (v < -EPS && u > EPS));
}
function isSimple(points: Point[]) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    for (let j = i + 2; j < points.length; j++) {
      if (i === 0 && j === points.length - 1) continue;
      const c = points[j], d = points[(j + 1) % points.length];
      if (properCross(a, b, c, d) || onSegment(a, b, c) || onSegment(a, b, d)
        || onSegment(c, d, a) || onSegment(c, d, b)) return false;
    }
  }
  return true;
}

function validatedFeature(input: unknown, bounds: Bounds, previous?: Feature): Feature {
  const value = record(input, FEATURE_KEYS);
  const id = readId(value.id);
  const { kind, geometry, label, width, height, locked, tint, owner, curbCut, houseType, houseAngle, sidewalkErase, propKind, propAngle, propFacing } = value;
  if (owner !== previous?.owner) fail('Drafts cannot change generated pavement ownership.');
  if (typeof kind !== 'string' || !KINDS.has(kind) || (previous && kind !== previous.kind)) fail('Invalid feature kind.');
  if (geometry !== 'polygon' && geometry !== 'line' && geometry !== 'point') fail('Invalid feature geometry.');
  if (kind === 'prop') {
    if (geometry !== 'point' || typeof propKind !== 'string' || !/^[a-z][a-z0-9-]{0,48}$/.test(propKind)) fail('Invalid prop.');
    if (propAngle !== undefined && (!isNumber(propAngle) || Math.abs(propAngle) > 360)) fail('Invalid prop angle.');
    if (propFacing !== undefined && propFacing !== 'auto' && propFacing !== 'manual') fail('Invalid prop facing.');
  } else if (propKind !== undefined || propAngle !== undefined || propFacing !== undefined) fail('Only props may have prop settings.');
  if (kind === 'building' && geometry !== 'polygon') fail('A building needs a footprint.');
  if ((kind === 'road' || kind === 'sidewalk') && geometry === 'point') fail('A street or sidewalk needs an area or path.');
  if (typeof label !== 'string' || label.length > 240 || /[\x00-\x08\x0b-\x1f\x7f]/.test(label)) fail('Invalid feature label.');
  if (curbCut !== undefined && (typeof curbCut !== 'boolean' || kind !== 'sidewalk')) fail('Curb cuts apply only to sidewalks.');
  if (locked !== undefined && typeof locked !== 'boolean') fail('Invalid feature lock.');
  if (locked && !previous?.locked) fail('Drafts cannot lock features.');
  if (!previous && (kind === 'water' || kind === 'protected')) fail('Drafts cannot add protected layers.');
  if ((width !== undefined && (!isNumber(width) || width <= 0 || width > 1_000))
    || (height !== undefined && (!isNumber(height) || height < 0 || height > 1_000))) fail('Invalid width or height.');
  if ((kind === 'road' || kind === 'sidewalk') && geometry === 'line' && width === undefined) fail('Enter a width for this path.');
  if (tint !== undefined && (typeof tint !== 'string' || !/^(?:#[a-f\d]{3,8}|[a-z]{1,24})$/i.test(tint))) fail('Invalid feature color.');
  if (houseType !== undefined && (kind !== 'building' || !isHouseType(houseType))) fail('Unknown house template.');
  if (houseAngle !== undefined && (houseType === undefined || !isNumber(houseAngle) || Math.abs(houseAngle) > 360)) fail('Invalid house template heading.');
  const minimum = geometry === 'point' ? 1 : geometry === 'line' ? 2 : 3;
  if (!Array.isArray(value.points) || value.points.length < minimum || value.points.length > MAX_POINTS
    || (geometry === 'point' && value.points.length !== 1)) fail('Invalid number of geometry points.');
  let points: Point[] = value.points.map((p: unknown): Point => {
    if (!Array.isArray(p) || p.length !== 2 || !isNumber(p[0]) || !isNumber(p[1])
      || p[0] < bounds[0] || p[0] > bounds[2] || p[1] < bounds[1] || p[1] > bounds[3]) fail('Point is outside the map.');
    return [p[0], p[1]];
  });
  if(sidewalkErase !== undefined && (sidewalkErase!==true || kind!=='sidewalk' || geometry!=='polygon' || !isEraserRectangle(points))) fail('Invalid sidewalk eraser footprint.');
  const unchangedGeometry = previous && geometry === previous.geometry && samePoints(points, previous.points);
  if (!unchangedGeometry) {
    if((kind==='road'||kind==='sidewalk')&&geometry==='polygon'&&previous?.locked&&!previous.owner)points=cleanAsphaltRing(points);
    if (points.some((point, i) => i > 0 && dist2(point, points[i - 1]) < EPS ** 2)) fail('Consecutive points must be distinct.');
    if (geometry === 'polygon' && (Math.abs(area(points)) <= EPS || dist2(points[0], points.at(-1)!) < EPS ** 2 || !isSimple(points))) {
      fail('Footprints must be simple polygons with a nonzero area.');
    }
  }
  return {
    id, kind: kind as Feature['kind'], geometry, points, label,
    ...(width !== undefined && { width: width as number }),
    ...(height !== undefined && { height: height as number }),
    ...(locked !== undefined && { locked }),
    ...(tint !== undefined && { tint }),
    ...(curbCut !== undefined && { curbCut }),
    ...(sidewalkErase === true && { sidewalkErase }),
    ...(typeof propKind === 'string' && {propKind}),
    ...(isNumber(propAngle) && {propAngle}),
    ...((propFacing === 'auto' || propFacing === 'manual') && {propFacing}),
    ...(isHouseType(houseType) && { houseType }),
    ...(isNumber(houseAngle) && { houseAngle }),
    ...(owner !== undefined && { owner: readId(owner) }),
  };
}

function samePoints(a: Point[], b: Point[]) {
  return a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1]);
}

function sameFeature(a: Feature, b: Feature) {
  return FEATURE_KEYS.every((key) => key === 'points' ? samePoints(a.points, b.points) : a[key] === b[key]);
}

function assertEditable(feature: Feature | undefined): asserts feature is Feature {
  if (!feature) fail('The feature no longer exists.');
  if(isAlexBoarding(feature.id))fail('Nhà trọ Alex đang được giữ nguyên.');
  if (!isEditableFeature(feature)) fail('This part of the map is protected.');
}

function delta(base: State, current: State): Operation[] {
  const changes: Operation[] = [];
  for (const [id, original] of base) {
    const next = current.get(id);
    if (!next) changes.push({ type: 'delete', id });
    else if (original !== next && !sameFeature(original, next)) {
      const patch: FeaturePatch = {};
      // These optional attributes cannot be removed by dropping a JSON key, so supply a canonical reset below.
      for (const key of FEATURE_KEYS) {
        if (key === 'id') continue;
        if (key === 'points') {
          if (!samePoints(original.points, next.points)) patch.points = cloneFeature(next).points;
        } else if (original[key] !== next[key]) Object.assign(patch, { [key]: next[key] ?? null });
      }
      changes.push({ type: 'update', id, patch });
    }
  }
  for (const [id, next] of current) if (!base.has(id)) changes.push({ type: 'add', feature: cloneFeature(next) });
  return changes;
}

export class DraftEditor {
  readonly base: string;
  readonly bounds: Bounds;
  readonly storageKey: string;
  protectedImportCount=0;
  #original: State;
  #current: State;
  #past: State[] = [];
  #future: State[] = [];
  #conflicts: Conflict[] | undefined;
  #effectiveCache?:{state:State;features:Feature[]};

  constructor(snapshot: Snapshot) {
    if (snapshot.schema !== 1 || typeof snapshot.base !== 'string' || !snapshot.base.trim()
      || snapshot.bounds.length !== 4 || !snapshot.bounds.every(isNumber)
      || snapshot.bounds[2] <= snapshot.bounds[0] || snapshot.bounds[3] <= snapshot.bounds[1]) fail('Invalid map baseline.');
    this.base = snapshot.base;
    this.bounds = [...snapshot.bounds];
    Object.freeze(this.bounds);
    this.storageKey = storagePrefix + this.base;
    this.#original = new Map();
    for (const feature of snapshot.features) {
      if (this.#original.has(feature.id)) fail('Duplicate baseline feature ID.');
      this.#original.set(feature.id, cloneFeature(feature));
    }
    this.#current = this.#original;
  }

  get features() { return [...this.#current.values()].map(cloneFeature); }
  get canUndo() { return this.#past.length > 0; }
  get canRedo() { return this.#future.length > 0; }
  get changeCount() {
    let count = 0;
    for (const [id, feature] of this.#original) {
      const current = this.#current.get(id);
      if (!current || (current !== feature && !sameFeature(feature, current))) count++;
    }
    for (const id of this.#current.keys()) if (!this.#original.has(id)) count++;
    return count;
  }
  get isDirty() { return this.changeCount > 0; }

  #commit(next: State) {
    if (!delta(this.#current, next).length) return false;
    this.#past.push(this.#current);
    if (this.#past.length > 100) this.#past.shift();
    this.#future = [];
    this.#current = next;
    this.#conflicts = undefined;
    return true;
  }

  #interpret(from: State, inputs: unknown[]): State {
    if (inputs.length > MAX_OPERATIONS) fail('Draft has too many edits.');
    const next = new Map(from);
    for (const input of inputs) {
      const op = record(input, ['type', 'feature', 'id', 'patch']);
      if (op.type === 'add') {
        record(op, ['type', 'feature']);
        const feature = validatedFeature(op.feature, this.bounds);
        if (next.has(feature.id) || this.#original.has(feature.id)) fail('This feature ID is already in use.');
        next.set(feature.id, feature);
      } else if (op.type === 'update') {
        record(op, ['type', 'id', 'patch']);
        const id = readId(op.id);
        const original = next.get(id);
        assertEditable(original);
        const patch = record(op.patch, FEATURE_KEYS.filter((key) => key !== 'id'));
        const candidate = { ...original, ...patch };
        for (const key of ['width', 'height', 'locked', 'tint', 'curbCut', 'houseType', 'houseAngle', 'sidewalkErase', 'propKind', 'propAngle', 'propFacing'] as const) {
          if (patch[key] === null) delete candidate[key];
        }
        const edited = validatedFeature(candidate, this.bounds, original);
        if (!sameFeature(original, edited)) next.set(id, edited);
      } else if (op.type === 'delete') {
        record(op, ['type', 'id']);
        const id = readId(op.id);
        assertEditable(next.get(id));
        next.delete(id);
      } else fail('Unknown map edit.');
    }
    if (delta(this.#original, next).length > MAX_OPERATIONS) fail('Draft has too many edits.');
    return next;
  }

  apply(ops: Operation[]) { return this.#commit(this.#interpret(this.#current, ops)); }
  add(feature: Feature) { return this.apply([{ type: 'add', feature }]); }
  update(id: string, patch: FeaturePatch) { return this.apply([{ type: 'update', id, patch }]); }
  remove(id: string) { return this.apply([{ type: 'delete', id }]); }
  move(id: string, dx: number, dz: number) {
    const feature = this.#current.get(id);
    assertEditable(feature);
    return this.update(id, { points: feature.points.map(([x, z]) => [x + dx, z + dz]) });
  }
  reset() { return this.#commit(this.#original); }
  undo() {
    const previous = this.#past.pop();
    if (!previous) return false;
    this.#future.push(this.#current);
    this.#current = previous;
    this.#conflicts = undefined;
    return true;
  }
  redo() {
    const next = this.#future.pop();
    if (!next) return false;
    this.#past.push(this.#current);
    this.#current = next;
    this.#conflicts = undefined;
    return true;
  }

  exportDraft() {
    const text = JSON.stringify({ schema: 1, base: this.base, ops: delta(this.#original, this.#current) }, null, 2);
    if (fileTooLarge(text)) fail('Draft is too large to export.');
    return text;
  }

  importDraft(text: string) {
    if (typeof text !== 'string' || fileTooLarge(text)) fail('Draft file is too large.');
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { fail('Draft is not valid JSON.'); }
    const value = record(parsed, ['schema', 'base', 'ops']);
    if (value.schema !== 1 || !Array.isArray(value.ops)) fail('Unsupported draft format.');
    if (value.base !== this.base) fail('This draft was made for a different map revision.');
    // Validate the entire import against the original, and only then make one undoable edit.
    const retained=value.ops.filter(op=>!(op&&typeof op==='object'&&(op.type==='update'||op.type==='delete')&&typeof op.id==='string'&&isAlexBoarding(op.id)));
    const result=this.#commit(this.#interpret(this.#original, retained));
    this.protectedImportCount=value.ops.length-retained.length;
    return result;
  }

  save(storage: StoragePort = globalThis.localStorage) {
    storage.setItem(this.storageKey, this.exportDraft());
    return true;
  }

  load(storage: StoragePort = globalThis.localStorage) {
    const text = storage.getItem(this.storageKey);
    return text !== null && this.importDraft(text);
  }

  #geometryChanged(id: string) {
    const feature = this.#current.get(id);
    const original = this.#original.get(id);
    return feature !== original && (!feature || !original || feature.width !== original.width || feature.curbCut !== original.curbCut || feature.geometry !== original.geometry
      || !samePoints(feature.points, original.points));
  }

  #effectiveReferences() {
    if(this.#effectiveCache?.state===this.#current)return this.#effectiveCache.features;
    const current=[...this.#current.values()];
    const exactRoads=new Set(current.filter(f=>f.kind==='road'&&f.geometry==='polygon'&&f.owner).map(f=>f.owner));
    const exactWalks=new Set(current.filter(f=>f.kind==='sidewalk'&&f.geometry==='polygon'&&f.owner).map(f=>f.owner));
    const retained=new Set<string>(), roadRuns:RoadSurfaceRun[]=[], walkExtensions:Feature[]=[], sourceRoadStrips:Feature[]=[];
    for(const f of current){
      if((f.kind!=='road'&&f.kind!=='sidewalk')||f.geometry!=='line'||!f.width||!this.#geometryChanged(f.id))continue;
      const original=this.#original.get(f.id);
      const exact=f.kind==='road'?exactRoads:exactWalks;
      const strip=original&&rectRoadPath(original);
      const guide=strip??(exact.has(f.id)&&original?.geometry==='line'?original:undefined);
      const extensions=guide&&guide.width===f.width&&guide.curbCut===f.curbCut
        ?styledExtensionRuns(guide.points,f.points,f.width):[];
      if(extensions.length){
        retained.add(f.id);
        if(strip&&original)sourceRoadStrips.push({...original,id:'__road-base-preserved:'+f.id,owner:f.id});
      }
      if(f.kind==='sidewalk'){
        for(const [i,run] of extensions.entries()){
          const points=bufferSidewalk(run,f.width);
          if(points.length>=3&&Math.abs(area(points))>EPS)walkExtensions.push({
            id:'__extended-sidewalk:'+i+':'+f.id,kind:'sidewalk',geometry:'polygon',owner:f.id,
            points,label:f.label,tint:f.tint,curbCut:f.curbCut,
          });
        }
        continue;
      }
      const runs=extensions.length?extensions:[f.points];
      for(const [i,run] of runs.entries()){
        const points=bufferSidewalk(run,f.width);
        if(points.length<3 || Math.abs(area(points))<EPS)continue;
        roadRuns.push({road:f,run,surface:{
          id:(extensions.length?'__extended-road:':'__draft-road:')+i+':'+f.id,kind:'road',
          geometry:'polygon',owner:f.id,points,label:f.label,tint:f.tint,
        }});
      }
    }
    const active=current.filter(f=>!f.owner||!this.#geometryChanged(f.owner)||retained.has(f.owner));
    active.push(...sourceRoadStrips,...roadRuns.map(r=>r.surface),...walkExtensions);
    const features=applySidewalkCuts(connectDraftSidewalks(active,roadRuns,bufferSidewalk),bufferSidewalk);
    this.#effectiveCache={state:this.#current,features};
    return features;
  }

  /** Keep editable guides available, but hide superseded source pavement. */
  effectiveFeatures(): Feature[] {
    return this.#effectiveReferences().map(cloneFeature);
  }

  // Grandfather intersections present in the original map unless one of their footprints is edited.
  conflicts(): Conflict[] {
    if (!this.#conflicts) {
      if (this.#original === this.#current) return [];
      const changedIds = new Set([...this.#current.keys()].filter((id) => this.#geometryChanged(id)));
      const active = this.#effectiveReferences();
      const extensionOwners=new Map<string,string>();
      for(const f of active)if(f.owner&&(f.id.startsWith('__extended-road:')||f.id.startsWith('__draft-road:')||f.id.startsWith('__road-sidewalk:')||f.id.startsWith('__extended-sidewalk:'))){changedIds.add(f.id);extensionOwners.set(f.id,f.owner);}
      const guides = new Set(active.flatMap(({ owner }) => owner === undefined ? [] : [owner]));
      // Exact baseline polygons replace their editable centreline in the footprint checks.
      this.#conflicts = findConflicts(active.filter((feature) => !guides.has(feature.id)), changedIds)
        .map(c => ({...c,featureId:extensionOwners.get(c.featureId)??c.featureId}));
    }
    return this.#conflicts.map((conflict) => ({ ...conflict }));
  }
}

function offsetPath(points: Point[], distance: number): Point[] {
  if (points.length < 2) return [];
  const offsets = points.slice(1).map((b, i): Point => {
    const a = points[i], length = Math.sqrt(dist2(a, b));
    return [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
  });
  return points.map(([x, z], i): Point => {
    const u = offsets[Math.max(0, i - 1)], v = offsets[Math.min(i, offsets.length - 1)];
    const sum: Point = [u[0] + v[0], u[1] + v[1]];
    const dot = sum[0] * v[0] + sum[1] * v[1];
    const miter = dot >= 0.5 ? [sum[0] / dot, sum[1] / dot] : v;
    return [x + miter[0] * distance, z + miter[1] * distance];
  });
}

export function bufferSidewalk(points: Point[], width: number, side: 'left' | 'right' | 'both' = 'both', offset = 0): Point[] {
  if (!isNumber(width) || width <= 0 || !isNumber(offset) || offset < 0) return [];
  const path = points.filter((point, i) => i === 0 || dist2(point, points[i - 1]) > EPS ** 2);
  if (path.length < 2) return [];
  // Looking down on the XZ map, travel toward +X has left toward -Z.
  const [outer, inner] = side === 'left' ? [offset + width, offset]
    : side === 'right' ? [-offset, -(offset + width)] : [offset + width / 2, offset - width / 2];
  return [...offsetPath(path, outer), ...offsetPath(path, inner).reverse()];
}

function pointOnPath(point: Point, a: Point, b: Point): Point {
  const length = dist2(a, b);
  if (length < EPS ** 2) return a;
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1])) / length));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function intersection(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const bx = b[0] - a[0], bz = b[1] - a[1], dx = d[0] - c[0], dz = d[1] - c[1];
  const denom = bx * dz - bz * dx;
  if (Math.abs(denom) < EPS) return;
  const x = c[0] - a[0], z = c[1] - a[1], t = (x * dz - z * dx) / denom, u = (x * bz - z * bx) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [a[0] + t * bx, a[1] + t * bz];
}

export const snapRoadPoint=(point:Point,features:Feature[],maxDistance=4,excludeId?:string)=>
  snapPathPoint('road',point,features,maxDistance,excludeId);
export const snapSidewalkPoint=(point:Point,features:Feature[],maxDistance=4,excludeId?:string)=>
  snapPathPoint('sidewalk',point,features,maxDistance,excludeId);
function snapPathPoint(kind:'road'|'sidewalk',point: Point, features: Feature[], maxDistance: number, excludeId?: string): Point {
  if (!isNumber(maxDistance) || maxDistance < 0) return [...point];
  const max2 = maxDistance ** 2;
  let node: Point | undefined, nearestNode = max2;
  let projected: Point | undefined, nearestProjection = max2;
  const paths: { id: string; a: Point; b: Point }[] = [];
  function considerNode(p: Point) {
    const d = dist2(point, p);
    if (d <= max2 && (!node || d < nearestNode)) { node = p; nearestNode = d; }
  }
  for (const feature of features) {
    if (feature.kind !== kind || feature.id === excludeId || (excludeId!==undefined && feature.owner===excludeId) || feature.geometry === 'point' ||
      kind==='sidewalk'&&(feature.sidewalkErase||feature.geometry!=='line')) continue;
    const points = feature.points;
    if (feature.geometry === 'line' && points.length >= 2) {
      considerNode(points[0]);
      considerNode(points[points.length - 1]);
    }
    const end = feature.geometry === 'polygon' ? points.length : points.length - 1;
    for (let i = 0; i < end; i++) {
      const a = points[i], b = points[(i + 1) % points.length], p = pointOnPath(point, a, b);
      const distance = dist2(point, p);
      if (distance > max2) continue;
      if (!projected || distance < nearestProjection) { projected = p; nearestProjection = distance; }
      if (feature.geometry === 'line') paths.push({ id: feature.id, a, b });
    }
  }
  for (let i = 0; i < paths.length; i++) for (let j = i + 1; j < paths.length; j++) {
    const { id, a, b } = paths[i];
    const other = paths[j];
    if (id === other.id) continue;
    const p = intersection(a, b, other.a, other.b);
    if (p) considerNode(p);
  }
  return [...(node ?? projected ?? point)];
}

function polygonBounds(points: Point[]): Bounds {
  const b: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of points) {
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z);
  }
  return b;
}
function boundsOverlap(a: Bounds, b: Bounds) {
  return a[0] < b[2] - EPS && a[2] > b[0] + EPS && a[1] < b[3] - EPS && a[3] > b[1] + EPS;
}
function isObstacle(kind: Feature['kind']): kind is Conflict['kind'] {
  return kind === 'road' || kind === 'sidewalk' || kind === 'protected' || kind === 'water';
}
function interior(point: Point, poly: Point[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    if (onSegment(a, b, point)) return false;
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
export function polygonOverlap(a: Point[], b: Point[]) {
  if (a.some((point) => interior(point, b)) || b.some((point) => interior(point, a))) return true;
  const aDirection = Math.sign(area(a)), bDirection = Math.sign(area(b));
  for (let i = 0; i < a.length; i++) {
    const start = a[i], end = a[(i + 1) % a.length], x = end[0] - start[0], z = end[1] - start[1];
    const lengthSquared = dist2(start, end);
    if (lengthSquared < EPS ** 2) continue;
    const distanceTolerance = EPS * Math.sqrt(lengthSquared);
    for (let j = 0; j < b.length; j++) {
      const c = b[j], d = b[(j + 1) % b.length];
      if (properCross(start, end, c, d)) return true;
      if (Math.abs(cross(start, end, c)) > distanceTolerance || Math.abs(cross(start, end, d)) > distanceTolerance) continue;
      const directionDot = x * (d[0] - c[0]) + z * (d[1] - c[1]);
      // Coincident boundaries overlap only when the inside is on the same side.
      if (Math.sign(directionDot) * aDirection !== bDirection) continue;
      const t = ((c[0] - start[0]) * x + (c[1] - start[1]) * z) / lengthSquared;
      const u = t + directionDot / lengthSquared;
      if ((Math.min(1, Math.max(t, u)) - Math.max(0, Math.min(t, u))) * Math.sqrt(lengthSquared) > EPS) return true;
    }
  }
  return false;
}

export function findConflicts(features: Feature[], changedIds?: ReadonlySet<string>): Conflict[] {
  if (changedIds?.size === 0) return [];
  const changedBuildings = changedIds ? features.filter((feature) => feature.kind === 'building' && changedIds.has(feature.id)) : [];
  const hasChangedObstacle = !!changedIds && features.some((feature) => isObstacle(feature.kind) && changedIds.has(feature.id));
  const onlyBuildings = !!changedIds && !hasChangedObstacle;
  const onlyObstacles = !!changedIds && !changedBuildings.length;
  const targetBounds = onlyBuildings && changedBuildings.length < 16
    ? changedBuildings.map((building) => polygonBounds(building.points)) : undefined;
  if (onlyBuildings && !changedBuildings.length) return [];
  const cellSize = 64; // XZ world units; avoid all-pairs scans on full-city drafts.
  const cells = new Map<string, number[]>();
  const large: number[] = [];
  const rings: { id: string; kind: Conflict['kind']; points: Point[]; bbox: Bounds }[] = [];
  function eachCell(b: Bounds, visit: (key: string) => void) {
    const x0 = Math.floor(b[0] / cellSize), z0 = Math.floor(b[1] / cellSize),
      x1 = Math.floor(b[2] / cellSize), z1 = Math.floor(b[3] / cellSize);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4096) return false;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) visit(x + ',' + z);
    return true;
  }
  for (const { id, geometry, kind, points, width } of features) {
    if (!isObstacle(kind) || (onlyObstacles && !changedIds?.has(id))) continue;
    if (targetBounds) {
      const rough = polygonBounds(points);
      if (geometry === 'line' && width) {
        // Include the miter limit while culling centerlines outside changed buildings.
        rough[0] -= width * 2; rough[1] -= width * 2; rough[2] += width * 2; rough[3] += width * 2;
      }
      if (!targetBounds.some((box) => boundsOverlap(box, rough))) continue;
    }
    const polygon = geometry === 'polygon' ? points : geometry === 'line' && width
      ? bufferSidewalk(points, width) : [];
    if (polygon.length < 3) continue;
    const bbox = polygonBounds(polygon), index = rings.length;
    rings.push({ id, kind, points: polygon, bbox });
    if (!eachCell(bbox, (key) => {
      const list = cells.get(key);
      if (list) list.push(index); else cells.set(key, [index]);
    })) large.push(index);
  }
  const conflicts: Conflict[] = [];
  for (const { id, kind, geometry, points } of onlyBuildings ? changedBuildings : features) {
    if (kind !== 'building' || geometry !== 'polygon' || points.length < 3) continue;
    const bbox = polygonBounds(points);
    const candidates = new Set(large);
    if (!eachCell(bbox, (key) => { for (const index of cells.get(key) ?? []) candidates.add(index); })) {
      for (let i = 0; i < rings.length; i++) candidates.add(i);
    }
    for (const index of candidates) {
      const other = rings[index], b = other.bbox;
      if (id === other.id || (changedIds && !changedIds.has(id) && !changedIds.has(other.id))
        || !boundsOverlap(bbox, b)) continue;
      if (polygonOverlap(points, other.points)) {
        conflicts.push({ buildingId: id, featureId: other.id, kind: other.kind });
      }
    }
  }
  return conflicts;
}
