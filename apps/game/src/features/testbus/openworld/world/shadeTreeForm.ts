import { Color, CylinderGeometry, Euler, Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GENERATED_TREE_CROWN_RADIUS_M } from "../../../citymap/cityRoadFurnitureClearance";
import { shadeStock } from "../simulation/treeBed";

const UP = new Vector3(0, 1, 0);
const point = (angle: number, distance: number, y: number) =>
  new Vector3(Math.sin(angle) * distance, y, Math.cos(angle) * distance);

type Tip = { at: Vector3; angle: number; tilt: number };

/** All rotations, sidewalk fits and scales act on this single tree in
 * trunk space. Every leaf cluster starts at a real fork. The same centre
 * lines drive the CPU shadow projection and the instanced bark. */
export function shadeTreeForm() {
  const parts = [shadeStock()];
  const wood = [{ start: new Vector3(), end: new Vector3(0, 3.4, 0), radius: .19 }];
  const limb = (start: Vector3, end: Vector3, foot: number, tip: number) => {
    const along = end.clone().sub(start);
    const length = along.length();
    const section = new CylinderGeometry(tip, foot, length, 6);
    section.translate(0, length / 2, 0);
    section.applyQuaternion(new Quaternion().setFromUnitVectors(UP, along.normalize()));
    section.translate(start.x, start.y, start.z);
    parts.push(section);
    wood.push({ start, end, radius: (foot + tip) * .5 });
  };
  const lower: Tip[] = [], secondary: Tip[] = [], middle: Tip[] = [], upper: Tip[] = [];
  const leader = new Vector3(-.12, 4.37, .075);
  const peak = new Vector3(.09, 5.43, -.12);
  limb(new Vector3(0, 3.22, 0), leader, .138, .082);
  limb(leader, peak, .086, .024);
  const angles = [.15, 1.29, 2.76, 3.98, 5.21];
  for (const [i, angle] of angles.entries()) {
    const start = new Vector3(0, 2.58 + .14 * i, 0);
    const elbow = point(angle, .69 + .09 * Math.sin(7 * i), 3.39 + .135 * i);
    const outer = point(angle + .21, 1.22 + .13 * Math.sin(2 * i), elbow.y + .38 + .16 * (i % 2));
    const upright = point(angle - .31, .86 + .14 * (i % 2), elbow.y + 1.05);
    limb(start, elbow, .104, .07);
    limb(elbow, outer, .071, .028);
    limb(elbow, upright, .054, .019);
    lower.push({ at: outer, angle: angle + .28, tilt: 1.18 + .13 * (i % 2) });
    secondary.push({ at: elbow, angle: angle - .46, tilt: 1.07 });
    middle.push({ at: upright, angle: angle - .39, tilt: .82 + .12 * (i % 2) });
    upper.push({ at: i % 2 ? leader : peak, angle: angle + .34, tilt: i % 2 ? .65 : .38 });
  }
  lower.push(...secondary);
  middle.push({ at: leader, angle: 2.19, tilt: .74 });
  const trunk = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return { trunk, wood, lower, middle, upper };
}

/** Three columns have their central edge midway between x = ±1/3.
 * Pin both inner vertices to the wood, then curl the tips downward.
 * The independent offsets in U and V keep each grid cell planar. */
export function shadeSprigGeometry(palm = false) {
  const width = palm ? 1.24 : 2.12, height = palm ? 2.94 : 2.35;
  const plane = new PlaneGeometry(width, height, 3, 4);
  const v = plane.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = 2 * v.getX(i) / width, y = plane.attributes.uv.getY(i);
    v.setY(i, y * height);
    const drop = palm ? 1.58 * y ** 3 : .42 * y * y;
    // Side shoots droop below the rachis of a frond. On a broadleaf
    // sprig alternate their facing with the roll about the woody axis.
    v.setZ(i, drop + (palm ? .20 : .32) * (x * x - 1 / 9));
  }
  plane.computeVertexNormals();
  return plane;
}

/** Leave room for the actual fork (or the lean of a palm), then fit the
 * bent surface in the remaining radial clearance before scaling the tree. */
export function sprigLengthLimit(plane: PlaneGeometry) {
  const v = plane.attributes.position, edge = new Vector3();
  return (at: Vector3, rotation: Matrix4) => {
    let radius = 0;
    for (let j = 0; j < v.count; j++) {
      edge.fromBufferAttribute(v, j).applyMatrix4(rotation);
      radius = Math.max(radius, edge.x * edge.x + edge.z * edge.z);
    }
    return (GENERATED_TREE_CROWN_RADIUS_M - Math.hypot(at.x, at.z)) / Math.sqrt(radius);
  };
}

export function sprigFrames(form: ReturnType<typeof shadeTreeForm>, plane: PlaneGeometry) {
  const limit = sprigLengthLimit(plane);
  const scale = new Vector3();
  const turn = new Quaternion(), roll = new Quaternion(), euler = new Euler(0, 0, 0, "YXZ");
  const local = new Matrix4(), tint = new Color();
  return (i: number, count: number, random: () => number) => {
    const a = Math.round(.5 * count), b = a + Math.round(.3 * count);
    const tip = i < a ? form.lower[i] : i < b ? form.middle[i - a] : form.upper[i - b];
    const jitter = random() - .5, rotation = random() - .5;
    const length = .9 + random() * .29;
    const spin = random() - .5, age = random();
    turn.setFromEuler(euler.set(tip.tilt + .41 * jitter, tip.angle + .47 * rotation, .18 * spin));
    // Rotate around the petiole, so adjacent sprays are not horizontal
    // layers seen edge-on from the pavement.
    turn.multiply(roll.setFromAxisAngle(UP, 1.54 * spin + (i % 2 ? -.24 : .24)));
    local.makeRotationFromQuaternion(turn);
    scale.setScalar(Math.min(length, limit(tip.at, local)));
    local.compose(tip.at, turn, scale);
    tint.setRGB(.76 + .3 * age, .82 + .18 * age, .96 - .23 * age);
    return { local, tint };
  };
}
