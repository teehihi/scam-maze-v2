import { Box3, PlaneGeometry, Vector3, type Mesh } from "three";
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
