import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Solid } from "../simulation/boarding";
import { label, plane, write } from "../simulation/scene-kit";
import { BINH_TAY } from "./binhTaySite";

// The south service bay is inside the terminal shutter. Its carton cart is parked
// parallel to the wall; the moveable goods and the public crossing do not overlap.
export const BINH_TAY_SERVICE_CART: Readonly<Solid> = {
  x0: -35.88, x1: -33.62, z0: BINH_TAY.z1 - 1.56, z1: BINH_TAY.z1 - 0.53,
};
export const BINH_TAY_END_FLOOR = { x0: -36.19, x1: -32.91, z0: -109.56, z1: -108.21 } as const;

type XYZ = readonly [number, number, number];
export function binhTayServiceEndGeometry(floor: number, layer: "full" | "base" | "cart" | "stock" = "full") {
  const pieces: T.BufferGeometry[] = [];
  const point = new T.Vector3();
  const colorGeometry = (geometry: T.BufferGeometry, value: number) => {
    const color = new T.Color(value), pos = geometry.getAttribute("position");
    const rgb = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i);
      const amount = 0.91 + 0.09 * Math.sin(point.x * 7.8 - point.z * 1.9 + point.y * 8.2);
      rgb.set([color.r * amount, color.g * amount, color.b * amount], i * 3);
    }
    geometry.setAttribute("color", new T.BufferAttribute(rgb, 3));
    pieces.push(geometry);
  };
  const block = (p: XYZ, d: XYZ, value: number) =>
    colorGeometry(new T.BoxGeometry(...d).translate(p[0], floor + p[1], p[2]), value);
  const round = (p: XYZ, radius: number, depth: number, value: number) =>
    colorGeometry(new T.CylinderGeometry(radius, radius, depth, radius > .05 ? 10 : 6).rotateX(Math.PI / 2).translate(p[0], floor + p[1], p[2]), value);
  const pipe = (a: XYZ, b: XYZ, radius: number, value: number) => {
    const origin = new T.Vector3(...a), end = new T.Vector3(...b), axis = end.clone().sub(origin);
    const g = new T.CylinderGeometry(radius, radius, axis.length(), 6);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    origin.lerp(end, .5);
    g.translate(origin.x, floor + origin.y, origin.z);
    colorGeometry(g, value);
  };

  // Patinated local-style flatbed: wheels sit on the floor, not on a painted decal.
  const z = -108.692, steel = 0x355557, lightEdge = 0x6c8078;
  if (layer === "full" || layer === "cart") {
  block([-34.88, .245, z], [1.59, .079, .68], steel);
  block([-34.88, .285, z], [1.55, .015, .645], 0x565a4e);
  for (const x of [-35.42, -34.37]) for (const side of [-1, 1]) {
    const zz = z + side * .279;
    block([x, .179, zz], [.103, .11, .063], 0x525851);
    round([x, .084, zz], .084, .061, 0x252823);
    round([x, .084, zz + side * .033], .031, .012, 0x9ba39a);
  }
  for (const side of [-1, 1]) {
    const zz = z + side * .244;
    pipe([-35.57, .282, zz], [-35.73, .92, zz], .019, steel);
    pipe([-35.73, .92, zz], [-35.80, 1.03, zz], .019, lightEdge);
    block([-34.88, .252, z + side * .34], [1.54, .034, .018], lightEdge);
  }
  pipe([-35.80, 1.03, z - .244], [-35.80, 1.03, z + .244], .020, 0x525951);
  pipe([-35.80, 1.03, z - .18], [-35.80, 1.03, z + .18], .022, 0x2d3430);

  }

  // A shallow returned produce crate and a tied bundle of reused cartons, two
  // silhouettes that read differently from the main dry-goods stacked shelves.
  if (layer === "full" || layer === "stock") {
  const crateX = -35.12, plastic = 0x536044, dark = 0x394737;
  block([crateX, .309, z], [.51, .031, .418], dark);
  for (const side of [-1, 1]) {
    for (const height of [.329, .398, .447]) {
      block([crateX, height, z + side * .208], [.529, .031, .029], plastic);
      block([crateX + side * .254, height, z], [.034, .031, .405], plastic);
    }
    for (const x of [-.20, -.11, 0, .11, .20])
      block([crateX + x, .386, z + side * .208], [.021, .14, .031], dark);
    for (const offset of [-.159, -.07, .07, .159])
      block([crateX + side * .254, .386, z + offset], [.033, .14, .022], dark);
  }
  for (const [i, value] of [0x875a35, 0xbc8d59, 0x9d7146, 0xb78e60, 0x936949].entries())
    block([-34.49 + Math.sin(i * 2) * .013, .303 + i * .024, z + Math.cos(i) * .012], [.561 - i * .004, .026, .442 - i * .007], value);
  for (const offset of [-.135, .138]) {
    block([-34.49 + offset, .419, z], [.015, .008, .441], 0xa89a77);
    for (const side of [-1, 1]) block([-34.49 + offset, .356, z + side * .222], [.015, .126, .007], 0xa89a77);
  }

  }

  if (layer === "full" || layer === "base") {
  // The drain sits just above the terrazzo. No painted parking box in this aisle.
  block([-33.27, .003, -108.45], [.86, .005, .143], 0x35372f);
  for (let i = 0; i < 12; i++)
    block([-33.66 + i * .071, .007, -108.45], [.036, .005, .124], 0x777569);

  // Two high wall conduits and an enamel isolator give context without posing
  // new obstacles. These hang in the wall strip, not over the cart or the aisle.
  for (const x of [-36.15, -36.04]) {
    pipe([x, .88, -108.217], [x, 2.78, -108.217], .013, 0x81715a);
    pipe([x, 2.78, -108.217], [-35.44, 2.78, -108.217], .013, 0x81715a);
  }
  block([-36.11, 1.93, -108.223], [.199, .284, .067], 0x777d6d);
  block([-36.11, 1.92, -108.260], [.117, .114, .016], 0x9c937c);

  }

  const result = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  if (!result) throw new Error("Inconsistent Bình Tây service geometry");
  result.computeBoundingSphere();
  return result;
}

export function buildBinhTayServiceEnd(parent: T.Group, floor: number, solids: Solid[]) {
  const group = new T.Group();
  group.name = "BinhTay-service-end";
  group.userData.binhTayMutable = true;
  const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: .03 });
  const meshes = ["base", "cart", "stock"] as const;
  for (const layer of meshes) {
    const mesh = new T.Mesh(binhTayServiceEndGeometry(floor, layer), painted);
    mesh.name = `BinhTay-service-${layer}`;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const sign = label(480, 120, (ctx) => {
    ctx.fillStyle = "#726851"; ctx.fillRect(0, 0, 480, 120);
    ctx.strokeStyle = "#b7ae8b"; ctx.lineWidth = 3; ctx.strokeRect(8, 8, 464, 104);
    write(ctx, "C07 · ĐỒ KHÔ", 240, 56, 34, "#e4dcc0", 700, "center");
    write(ctx, "CHỢ BÌNH TÂY", 240, 91, 21, "#d0c8a3", 600, "center");
    for (const x of [14, 466]) {
      ctx.fillStyle = "#aca181"; ctx.fillRect(x - 2, 57, 4, 4);
    }
  });
  plane(group, [-34.80, floor + 3.09, -108.188], [1.28, .32], sign, Math.PI);
  parent.add(group);
  solids.push({ ...BINH_TAY_SERVICE_CART });
  return group;
}
