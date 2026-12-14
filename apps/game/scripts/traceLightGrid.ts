import { Box3, Triangle, Vector3 } from "three";

/** Offline. Intersect the real asset triangles with cells, then trace in cell units. */
export function makeLightGrid(triangles: Float32Array, base: Vector3, scale: number,
    nx: number, ny: number, nz: number) {
  const occupied = new Uint8Array(nx*ny*nz);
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
  const step = .70;
  function visibility(x: number, y: number, z: number,
      dx: number, dy: number, dz: number, reach: number) {
    for (let d = step; d < reach; d += step) {
      const i = x + d*dx, j = y + d*dy, k = z + d*dz;
      if (i < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return Infinity;
      if (occupied[((j|0)*nz + (k|0))*nx + (i|0)]) return d/scale;
    }
    return Infinity;
  }
  return { occupied, visibility };
}
