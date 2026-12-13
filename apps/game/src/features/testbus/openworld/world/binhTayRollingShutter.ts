import * as T from "three";
import { createCorrugatedTinPBR } from "./pbrTextures";

const pitch = .071;
const sill = .074;
const profile = [
  // height within one slat, depth, faded paint / folded seam
  [0, -.004, .52], [.007, .007, .86], [.019, .010, 1.09],
  [.057, .007, 1], [.067, .003, .83], [pitch, -.004, .52],
] as const;
const columns = [-1, -.93, -.36, .4, .94, 1] as const;

export function rollingShutterFinish() {
  // Reuse the local weathered tin scan. The geometry carries the main profile,
  // so keep only a trace of the photograph's normal detail.
  const finish = createCorrugatedTinPBR("#ffffff", undefined, 1, 1);
  finish.vertexColors = true;
  finish.normalScale.setScalar(.09);
  finish.roughness = .72;
  finish.metalness = .24;
  finish.side = T.DoubleSide;
  return finish;
}

/**
 * Local origin at the lintel, +Z toward the customer. Stationary guides, sill,
 * handle and strip share one draw. Feed the curtain past the head slot, never
 * shrink the sheet. Closed bounds also cover all of its shorter configurations.
 */
export function makeRollingShutter(width: number, height: number, paint: T.Color, finish: T.Material, seed: number) {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = [];
  const steel = new T.Color(0x94958c), dark = new T.Color(0x484b46);
  const enamel = paint.clone().lerp(new T.Color(0xd8dfd6), .46);
  function point(x: number, y: number, z: number, color: T.Color, shade: number) {
    positions.push(x, y, z);
    colors.push(color.r * shade, color.g * shade, color.b * shade);
    // The finish travels with its slat. The roofing scan runs across its U axis.
    uv.push(y / 2.42 + seed * .23, x / 2.42 + seed * .17);
  }
  function bar(x: number, y: number, z: number, w: number, h: number, d: number, color: T.Color) {
    const base = positions.length / 3;
    for (const dz of [-1, 1]) for (const dy of [-1, 1]) for (const dx of [-1, 1])
      point(x + dx*w/2, y + dy*h/2, z + dz*d/2, color, dy > 0 ? 1 : .74);
    for (const i of [0,2,1, 1,2,3, 4,5,6, 5,7,6, 0,4,2, 2,4,6,
      1,3,5, 3,7,5, 0,1,4, 4,1,5, 2,6,3, 3,6,7]) indices.push(base+i);
  }
  for (const side of [-1, 1]) {
    const x = side * (width/2 - .026);
    bar(x, -height/2, 0, .052, height, .068, dark);
    bar(x, -height/2, .036, .041, height, .009, steel);
  }
  bar(0, -.027, 0, width, .054, .094, dark);
  const movingStart = positions.length;
  // Rubber seal, galvanized lower shoe, lock plate and bent pull handle.
  bar(0, .008, 0, width-.105, .016, .028, dark);
  bar(0, .045, 0, width-.105, .058, .052, steel);
  bar(0, .052, .028, .23, .047, .008, dark);
  for (const side of [-1, 1]) bar(side*.079, .056, .037, .015, .022, .020, steel);
  bar(0, .056, .046, .17, .016, .012, steel);
  const hardware = indices.length;
  const rows = Math.ceil((height-sill) / pitch);
  for (let n = 0; n < rows; n++) {
    const wear = (.98 + .051*Math.sin(n*23.13+seed)) * (1-.31*Math.exp(-n/3));
    for (const [v, depth, shade] of profile) {
      const y = sill+n*pitch+v;
      for (const u of columns) {
        const x = u*(width/2-.041);
        point(x, y, depth+.003*Math.sin(x*3+y*5+seed), enamel, shade*wear*(Math.abs(u)===1 ? .58 : 1));
      }
      if (v === 0) continue;
      for (let j=0; j<columns.length-1; j++) {
        const a = positions.length/3-2*columns.length+j, b = a+columns.length;
        indices.push(a,a+1,b, a+1,b+1,b);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", pos);
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, finish);
  mesh.receiveShadow = true;
  mesh.userData.binhTayMutable = true;
  const travel = new Float32Array((positions.length-movingStart)/3);
  for (let i=0; i<travel.length; i++) travel[i] = positions[movingStart+i*3+1];
  const perRow = (indices.length-hardware)/rows;
  function setDrop(drop: number) {
    if (mesh.userData.drop === drop) return;
    mesh.userData.drop = drop;
    const count = Math.min(rows, Math.max(0, Math.ceil((drop-sill)/pitch)));
    geometry.setDrawRange(0, hardware+count*perRow);
    // The last slat is clipped behind the slot. Keep unused vertices parked at
    // the head too, so bounds and debug picking never extend through the roof.
    for (let i=0; i<travel.length; i++) pos.array[movingStart+3*i+1] = Math.min(0, travel[i]-drop);
    pos.clearUpdateRanges();
    pos.addUpdateRange(movingStart, travel.length*3);
    pos.needsUpdate = true;
  }
  setDrop(height);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return { mesh, setDrop };
}
