import { box, mesh, tube } from "../simulation/scene-kit";
import { Box3, CylinderGeometry, PlaneGeometry, Vector3, MeshStandardMaterial, type Mesh, type Group, type Material } from "three";
import { HY3D_BOARDING_GATE } from "./boardingHouseGateHy3d";

/** The shared slab photograph is a four-by-four sheet. A 40 cm course must
 * continue across the threshold even if the map author moves the gate. */
export function alignCourtyardSlabs(mesh: Mesh) {
  const geometry = mesh.geometry.clone();
  const uv = geometry.getAttribute("uv");
  const p = geometry.getAttribute("position");
  const point = new Vector3();
  mesh.updateMatrix();
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix);
    uv.setXY(i, (point.x - 13.25) / 1.6, -(point.z + 6.65) / 1.6);
  }
  mesh.geometry = geometry;
}

/** The rigid HY3D frame turns +Z into courtyard +X. These are the two
 * measured depth limits of HY3D_Frame before the non-uniform fit. The leaves
 * swing freely, so their bounds must never become a canopy. */
export function gateEave(gate: { x: number; z: number; halfOpening: number }, fitted: boolean) {
  const { canopyDepthScale, sourceHalfFrameWidth, hingeWidth } = HY3D_BOARDING_GATE;
  const half = fitted ? gate.halfOpening * sourceHalfFrameWidth / hingeWidth : 1.43;
  return new Box3(
    new Vector3(gate.x - (fitted ? .181361 * canopyDepthScale : .21), fitted ? 3.05 : 2.91, gate.z - half),
    new Vector3(gate.x + (fitted ? .207365 * canopyDepthScale : .21), fitted ? 3.34 : 3.33, gate.z + half),
  );
}

/** Six samples per 100 mm rib. The matched 256 px normal map has 16
 * repeats, with its first crest at pixel eight. Give the eave a real profile
 * while keeping every low point aligned with the existing drainage plane. */
export function courtyardTinRoof() {
  const geometry = new PlaneGeometry(19.2, 7.6, 192 * 6, 1);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < p.count; i++) p.setY(i, .008 * (1 - Math.cos(uv.getX(i) * Math.PI * 384)));
  geometry.computeVertexNormals();
  return geometry;
}

/** Neighbouring closed doors only. The playable opening is a separate asset. */
export function addDoorHardware(root: Group, x: number, floor: number, front: number, width: number,
  finish: Material, handle: Material, pressed: boolean) {
  const height = pressed ? 2.08 : 2.04;
  const y = floor + 1.04;
  for (const sign of [-1, 1]) {
    box(root, [x + sign * width * .5, y, front], [.044, height, .064], finish, false);
    box(root, [x, y + sign * (height * .5 - .03), front + .007], [width - .044, .06, .028], finish, false);
  }
  if (pressed) for (let j = 0; j < 6; j++) {
    box(root, [x, floor + .19 + .075 * j, front + .005], [width - .16, .031, .026], finish, false);
  }
  const latch = x + width * .5 - .094;
  box(root, [latch, floor + .98, front + .007], [.048, .15, .018], handle, false);
  box(root, [latch, floor + 1.012, front + .032], [.022, .022, .044], handle, false);
  box(root, [latch - .049, floor + 1.012, front + .053], [.116, .019, .018], handle, false);
}

/** Preserve the 58 cm cover, with a recessed seat below the cast bars. */
export function addYardDrain(root: Group, floor: number, iron: Material) {
  const recess = new MeshStandardMaterial({ color: 0x0b0d0c, roughness: .92 });
  const x = 18, z = -11.2, y = floor + .012;
  box(root, [x, floor + .001, z], [.58, .009, .58], recess, false);
  for (const sign of [-1, 1]) {
    box(root, [x + .272 * sign, y, z], [.036, .012, .58], iron, false);
    box(root, [x, y, z + .272 * sign], [.508, .012, .036], iron, false);
  }
  box(root, [x, y, z], [.036, .012, .508], iron, false);
  for (let i = -5; i <= 5; i++) for (const side of [-1, 1]) {
    box(root, [x + side * .136, y, z + .046 * i], [.236, .012, .022], iron, false);
  }
}

/** Match the original rack dimensions. Leave the fronts open and ground
 * the two sandals on the top shelf on either side of the playable room. */
export function shoeStand(root: Group, x: number, level: number, oak: Material, dark: Material, plastic: Material) {
  const z = -14.42;
  box(root, [x,level+.24,z-.117], [.68,.46,.026], oak, false);
  for (const side of [-1,1]) {
    box(root, [x+side*.325,level+.24,z+.013], [.03,.46,.234], oak, false);
    const sx = x - .06 + .076 * side;
    const sole = mesh(root, new CylinderGeometry(1,1,.017,14), plastic, [sx,level+.4785,z], false);
    sole.scale.set(.051,1,.116);
    tube(root, [[sx-.047,level+.486,z],[sx,level+.516,z-.054],[sx+.047,level+.486,z]], .011, dark, 6);
  }
  for (const h of [.022,.24,.458]) box(root, [x,level+h,z+.013], [.62,.024,.234], oak, false);
}
