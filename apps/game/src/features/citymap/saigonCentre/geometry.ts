/** Architectural coordinates in metres, with +y up and +z towards Pasteur.
 * Walk the perimeter in positive x/z area order. A wall's +v faces the room. */
export type Point = [number, number];
export type Ring = Point[];
export type Bay = { x: number; z: number; dx: number; dz: number; width: number };

export function rect(x0: number, z0: number, x1: number, z1: number): Ring {
  return [[x0,z0], [x1,z0], [x1,z1], [x0,z1]];
}

export function area(ring: Ring) {
  let sum = 0;
  for (let i = 0, j = ring.length-1; i < ring.length; j = i++) {
    sum += ring[j][0]*ring[i][1] - ring[i][0]*ring[j][1];
  }
  return sum / 2;
}

export function includes(ring: Ring, x: number, z: number) {
  let inRing = false;
  for (let i = 0, j = ring.length-1; i < ring.length; j = i++) {
    const [a,b] = ring[i], [c,d] = ring[j];
    if ((b>z) !== (d>z) && x < a + (z-b)*(c-a)/(d-b)) inRing = !inRing;
  }
  return inRing;
}

export function side([a,b]: Point, [c,d]: Point): Bay {
  const width = Math.hypot(c-a,d-b);
  return { x: (a+c)/2, z: (b+d)/2, dx: (c-a)/width, dz: (d-b)/width, width };
}

export function sides(path: Ring) {
  return path.map((p,i) => side(p, path[(i+1)%path.length]));
}

export const point = (b: Bay, u: number, v: number): Point =>
  [b.x + b.dx*u - b.dz*v, b.z + b.dz*u + b.dx*v];

export const project = (b: Bay, x: number, z: number): Point =>
  [(x-b.x)*b.dx + (z-b.z)*b.dz, (z-b.z)*b.dx - (x-b.x)*b.dz];

export function panel(b: Bay, u: number, v: number, width: number): Bay {
  const [x,z] = point(b,u,v);
  return { ...b,x,z,width };
}

export function borderDistance(b: Bay, x: number, z: number) {
  const [u,v] = project(b,x,z);
  return Math.hypot(Math.max(0,Math.abs(u) - b.width*.5),v);
}

export function bounds(path: Ring) {
  const xs = path.map(p=>p[0]), zs = path.map(p=>p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

export const clamp = (t: number, lo = 0, hi = 1) => Math.max(lo,Math.min(hi,t));
export const mix = (a: number, b: number, t: number) => a + (b-a)*t;
