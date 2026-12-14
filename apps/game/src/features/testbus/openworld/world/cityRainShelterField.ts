import * as T from "three";
import type { CityRect } from "../../../citymap/cityGen";

export type FlatRainCover = CityRect & { roofY: number; surface?: "tin" | "market" | "awning" | "showroom" };
/** Store the local box on the surviving parent. Static batching replaces the
 * individual meshes, sometimes combining dozens of awnings in one draw. */
export function retainRainRoof(mesh: T.Mesh) {
  const parent = mesh.parent;
  if (!parent) return;
  mesh.updateMatrix();
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  if (box && !box.isEmpty()) {
    const covers: T.Box3[] = parent.userData.saigonRoofs ??= [];
    covers.push(box.clone().applyMatrix4(mesh.matrix));
  }
}

/** Native roofs that survive authored placement may opt in using rendered bounds. */
export function collectNativeRainCovers(roots: readonly T.Object3D[], receivers?: Set<T.Material>): FlatRainCover[] {
  const items: FlatRainCover[] = [];
  const bounds = new T.Box3();
  for (const root of roots) {
    root.updateWorldMatrix(true, false);
    root.traverse(o => {
      if (receivers && o instanceof T.Mesh) {
        const add = (m: T.Material) => { if (m.userData.saigonGround) receivers.add(m); };
        if (Array.isArray(o.material)) o.material.forEach(add);
        else add(o.material);
      }
      const roofs: T.Box3[] | undefined = o.userData.saigonRoofs;
      if (roofs) {
        o.updateWorldMatrix(true, false);
        for (const roof of roofs) {
          bounds.copy(roof).applyMatrix4(o.matrixWorld);
          items.push({x0:bounds.min.x,x1:bounds.max.x,z0:bounds.min.z,z1:bounds.max.z,roofY:bounds.min.y});
        }
      }
      if (o.userData.saigonRainRoof !== true) return;
      o.updateWorldMatrix(true, false);
      bounds.setFromObject(o);
      if (!bounds.isEmpty()) items.push({x0:bounds.min.x,x1:bounds.max.x,z0:bounds.min.z,z1:bounds.max.z,roofY:bounds.min.y});
    });
  }
  return items;
}

const RES = 128;
const SPAN = 64;
const STEP = 8;
const CELL = SPAN / RES;
const CHUNK = 16;
const MAX_Y = 16;

/** Camera-local rain shelter data. Only real canopies are inputs, never colliders or lots. */
export class CityRainShelterField {
  private readonly grid = new Map<string, FlatRainCover[]>();
  private readonly bytes = new Uint8Array(RES * RES);
  readonly texture = new T.DataTexture(this.bytes, RES, RES, T.RedFormat);
  readonly bounds = new T.Vector4();
  private x = Infinity;
  private z = Infinity;
  constructor(covers: readonly FlatRainCover[]) {
    this.texture.minFilter = this.texture.magFilter = T.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.unpackAlignment = 1;
    for (const c of covers) {
      if (!([c.x0,c.x1,c.z0,c.z1,c.roofY].every(Number.isFinite) &&
        c.roofY > 0 && c.roofY <= MAX_Y && c.x1 > c.x0 && c.z1 > c.z0)) continue;
      for (let z = Math.floor(c.z0 / CHUNK); z <= Math.floor(c.z1 / CHUNK); z++) {
        for (let x = Math.floor(c.x0 / CHUNK); x <= Math.floor(c.x1 / CHUNK); x++) {
          const key = x + ":" + z;
          const bucket = this.grid.get(key);
          if (bucket) bucket.push(c);
          else this.grid.set(key, [c]);
        }
      }
    }
  }
  /** Exact bounds for nearby listeners and wheel contacts; no GPU readback. */
  roofAbove(x: number, y: number, z: number) {
    const bucket = this.grid.get(Math.floor(x / CHUNK) + ":" + Math.floor(z / CHUNK));
    let nearest: FlatRainCover | undefined;
    if (bucket) for (const c of bucket) {
      if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && y < c.roofY &&
          (!nearest || nearest.roofY > c.roofY)) nearest = c;
    }
    return nearest;
  }
  sheltered(x: number, y: number, z: number) {
    return this.roofAbove(x, y, z) !== undefined;
  }
  move(x: number, z: number) {
    const u = Math.floor(x / STEP) * STEP - SPAN / 2;
    const v = Math.floor(z / STEP) * STEP - SPAN / 2;
    if (u === this.x && v === this.z) return false;
    this.x = u; this.z = v;
    this.bounds.set(u, v, 1 / SPAN, MAX_Y);
    this.bytes.fill(0);
    const covers = new Set<FlatRainCover>();
    for (let iz = Math.floor(v / CHUNK); iz <= Math.floor((v + SPAN) / CHUNK); iz++) {
      for (let ix = Math.floor(u / CHUNK); ix <= Math.floor((u + SPAN) / CHUNK); ix++) {
        for (const c of this.grid.get(ix + ":" + iz) ?? []) covers.add(c);
      }
    }
    for (const c of covers) {
      const x0 = Math.max(0, Math.ceil((c.x0 - u) / CELL - .5));
      const x1 = Math.min(RES - 1, Math.floor((c.x1 - u) / CELL - .5));
      const z0 = Math.max(0, Math.ceil((c.z0 - v) / CELL - .5));
      const z1 = Math.min(RES - 1, Math.floor((c.z1 - v) / CELL - .5));
      const roof = Math.floor(c.roofY / MAX_Y * 255);
      for (let iz=z0; iz<=z1; iz++) for (let ix=x0; ix<=x1; ix++) {
        const i = ix + iz * RES;
        if (roof > this.bytes[i]) this.bytes[i] = roof;
      }
    }
    this.texture.needsUpdate = true;
    return true;
  }
  dispose() { this.texture.dispose(); }
}
