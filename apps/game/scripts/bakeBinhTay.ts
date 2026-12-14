// Use the production hall built by binhTayHallLight.test.ts to avoid a parallel level model.
import { Box3, InstancedMesh, Mesh, MeshStandardMaterial, SkinnedMesh, Triangle, Vector3, type Group, type Object3D } from "three";
import { createHash } from "node:crypto";
import { HALL_FIELD_FILE, HALL_VOLUME as V } from "../src/features/testbus/openworld/world/binhTayHallLight";
import { BINH_TAY_TASK_TUBES, BINH_TAY_TASK_X } from "../src/features/testbus/openworld/world/binhTayAisleLight";
import { writeLightAtlas } from "./writeLightAtlas";

export const fieldPath = "public/assets/saigon/binh-tay/" + HALL_FIELD_FILE;
export const fieldSide = V.side * 4;
const scale = 8; // 12.5 cm cells, including the roofs above the 7 m probe volume.
const nx = V.width * scale, nz = V.depth * scale, ny = 14 * scale;
const samples = 64;
const lamps = BINH_TAY_TASK_TUBES.map(z => [BINH_TAY_TASK_X, 3.634, z] as const);

export function fixedHall(root: Group) {
  const positions: number[] = [];
  const tri = new Triangle();
  root.updateMatrixWorld(true);
  root.traverse(obj => {
    if (!(obj instanceof Mesh) || obj instanceof InstancedMesh || obj instanceof SkinnedMesh) return;
    const mat = obj.material;
    if (!(mat instanceof MeshStandardMaterial) || mat.transparent || mat.userData.saigonGround) return;
    for (let o: Object3D | null = obj; o && o !== root; o = o.parent) {
      if (o.userData.binhTayMutable || o.name === "BinhTay-facing-aisle-trade" || !o.visible) return;
    }
    const g = obj.geometry;
    const count = g.index?.count ?? g.attributes.position.count;
    const point = (n: number, out: Vector3) => {
      const index = g.index ? g.index.getX(n) : n;
      out.fromBufferAttribute(g.attributes.position, index).applyMatrix4(obj.matrixWorld);
    };
    for (let i = 0; i < count; i += 3) {
      point(i, tri.a);
      point(i+1, tri.b);
      point(i+2, tri.c);
      // Sub-cell trim and labels would become solid bars if voxelized.
      if (tri.getArea() < .012) continue;
      for (const p of [tri.a, tri.b, tri.c]) positions.push(p.x, p.y, p.z);
    }
  });
  const triangles = new Float32Array(positions);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([V, scale, samples, lamps]))
    .update(Buffer.from(triangles.buffer)).digest("hex");
  return { triangles, fingerprint };
}

function voxelize(triangles: Float32Array) {
  const occupied = new Uint8Array(nx*ny*nz);
  const base = new Vector3(V.x, V.y, V.z);
  const triangle = new Triangle(), extents = new Box3(), cell = new Box3();
  for (let i = 0; i < triangles.length; i += 9) {
    triangle.a.fromArray(triangles, i).sub(base).multiplyScalar(scale);
    triangle.b.fromArray(triangles, i+3).sub(base).multiplyScalar(scale);
    triangle.c.fromArray(triangles, i+6).sub(base).multiplyScalar(scale);
    extents.setFromPoints([triangle.a, triangle.b, triangle.c]);
    const a = extents.min.floor(), b = extents.max.floor();
    for (let y = Math.max(0,a.y); y <= Math.min(ny-1,b.y); y++) {
      for (let z = Math.max(0,a.z); z <= Math.min(nz-1,b.z); z++) {
        for (let x = Math.max(0,a.x); x <= Math.min(nx-1,b.x); x++) {
          const idx = (y*nz + z)*nx + x;
          if (occupied[idx]) continue;
          cell.min.set(x,y,z);
          cell.max.set(x+1,y+1,z+1);
          if (cell.intersectsTriangle(triangle)) occupied[idx] = 1;
        }
      }
    }
  }
  return occupied;
}

const step = .70;
function visibility(field: Uint8Array, x: number, y: number, z: number,
    dx: number, dy: number, dz: number, reach: number) {
  for (let d = step; d < reach; d += step) {
    const i = x + d*dx, j = y + d*dy, k = z + d*dz;
    if (i < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return Infinity;
    if (field[((j|0)*nz + (k|0))*nx + (i|0)]) return d/scale;
  }
  return Infinity;
}

export function bakeHall(model: ReturnType<typeof fixedHall>) {
  const field = voxelize(model.triangles);
  const pixels = Buffer.alloc(fieldSide*fieldSide*3);
  // Equal solid angles. Weight sky access by the cosine, and reserve a
  // separate channel for local closure by columns, eaves and walls.
  const rays = Array.from({length: samples}, (_,i) => {
    const y = (i+.5)/samples, r = Math.sqrt(1-y*y), a = i*Math.PI*(3-Math.sqrt(5));
    return { x: r*Math.cos(a), y, z: r*Math.sin(a) };
  });
  for (let layer = 0; layer < V.slices; layer++) {
    const y = (layer+.5)*V.height/V.slices*scale;
    for (let k = 0; k < V.side; k++) for (let i = 0; i < V.side; i++) {
      const x = (i+.5)*nx/V.side, z = (k+.5)*nz/V.side;
      const u = i + (layer%4)*V.side, v = k + Math.floor(layer/4)*V.side;
      const idx = 3*(v*fieldSide+u);
      if (field[((y|0)*nz + (z|0))*nx + (x|0)]) continue;
      let sky = 0, local = 0, light = 0;
      for (const ray of rays) {
        const d = visibility(field, x,y,z, ray.x,ray.y,ray.z, nx+nz);
        if (d === Infinity) sky += ray.y;
        local += Math.min(1,d/1.45);
      }
      // Only the fixed reflectors. Other slots move with traders or already
      // receive a point source. Stop short of the tube and the reflector.
      for (const [lx,ly,lz] of lamps) {
        const dx = lx - V.x - x/scale, dy = ly - V.y - y/scale, dz = lz - V.z - z/scale;
        if (dy <= .04 || Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
        const d = Math.hypot(dx,dy,dz);
        if (d >= 5 || visibility(field, x,y,z, dx/d,dy/d,dz/d,(d-.19)*scale) !== Infinity) continue;
        light += dy/d * (1-(d/5)**2)**2 * (4/(3+d*d));
      }
      pixels[idx] = Math.round(510*sky/samples);
      pixels[idx+1] = Math.round(255*local/samples);
      pixels[idx+2] = Math.round(255*Math.min(1, light));
    }
  }
  writeLightAtlas(fieldPath,pixels,fieldSide,model.fingerprint);
}
