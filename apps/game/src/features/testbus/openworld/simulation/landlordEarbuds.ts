import * as T from "three";

// Original in-ear design for Tuấn C. Dimensions are millimetres in the
// head bind frame. Each anchor is an actual vertex in the concha, not the
// outer edge of the ear. The two sides of this scan are not symmetrical.
const ears = [
  { sign: 1, vertex: 9485, lobe: 19389, height: 53, depth: -29, tilt: .49, width: 1.7, canalY: 50, canalZ: -28 },
  { sign: -1, vertex: 12991, lobe: 16279, height: 52, depth: -29, tilt: .41, width: -1.5, canalY: 51, canalZ: -24 },
];

/** A single shaded mesh sharing the actor skeleton; no separate model fetch.
 * A rigid head child alone slides ~15 mm over the skin as he looks up.
 * Track the inlet at the bowl and progressively follow the lobe at the stem. */
export function createLandlordEarbuds(actor: T.Object3D, head: T.Object3D) {
  if (!(head instanceof T.Bone)) return null;
  const skin = actor.getObjectsByProperty("isSkinnedMesh", true)
    .find(o => o instanceof T.SkinnedMesh && o.geometry.getAttribute("position").count === 19485
      && o.skeleton.bones.includes(head)) as T.SkinnedMesh | undefined;
  if (!skin) return null;
  const indices = skin.geometry.getAttribute("skinIndex");
  const weights = skin.geometry.getAttribute("skinWeight");
  const headBind = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head)].clone().invert();
  const positions: number[] = [], colors: number[] = [], triangles: number[] = [];
  const joints: number[] = [], blends: number[] = [];
  let rightEar: {start:number;count:number;a:number;b:number} | undefined;

  for (const {sign, vertex, lobe, height, depth, tilt, width, canalY, canalZ} of ears) {
    const firstIndex = triangles.length;
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const joint = [0, 1, 2, 3].map(i => indices.getComponent(vertex, i));
    const blend = [0, 1, 2, 3].map(i => weights.getComponent(vertex, i));
    const lobeBlend = joint.map(index => {
      const slot = [0, 1, 2, 3].find(i => indices.getComponent(lobe, i) === index);
      return slot === undefined ? 0 : weights.getComponent(lobe, slot);
    });
    // Loft the asymmetric bowl into a tapered stem. The inner rim, behind
    // the tragus, is a softer grey silicone; the vent is inset in the face.
    const segments = 24;
    const start = positions.length / 3;
    function ring(drop: number, x: number, z: number, rx: number, rz: number,
      shade: number) {
      const base = positions.length / 3;
      const tracking = .42 * T.MathUtils.clamp((drop - 5) / 18, 0, 1);
      const ringBlend = blend.map((w, i) => T.MathUtils.lerp(w, lobeBlend[i], tracking));
      for (let i = 0; i < segments; i++) {
        const a = i * 2 * Math.PI / segments;
        const dx = rx * Math.cos(a) + (sign > 0 ? T.MathUtils.smoothstep(drop, 5, 20) * 1.35 : 0);
        const dz = z + rz * Math.sin(a);
        const lateral = x + width + dx;
        const seal = 1 - T.MathUtils.smoothstep(lateral, 73, 78);
        positions.push(sign * T.MathUtils.lerp(lateral, 70 + (lateral - 72) * .28, seal) * .001,
          (height - drop*cos + dz*sin + (canalY - height) * seal) * .001,
          (depth + drop*sin + dz*cos + (canalZ - depth) * seal) * .001);
        const v = shade * (.71 + .29 * Math.cos(a));
        colors.push(v, v, v * 1.025);
        joints.push(...joint);
        blends.push(...ringBlend);
        if (base === start) continue;
        const b = base + i, c = base + (i + 1) % segments;
        const u = b - segments, v0 = c - segments;
        if (sign > 0) triangles.push(u, v0, b, b, v0, c);
        else triangles.push(u, b, v0, b, c, v0);
      }
    }
    ring(-7.6, 82, 1, 0, 0, .70);
    ring(-7, 82, 1, 4, 3, .74);
    ring(-5, 82, 1, 8.6, 5.5, .78);
    ring(-2, 82, 1, 10.8, 6.8, .81);
    ring(-1, 82, 1, 11.1, 7, .81);
    ring(0, 82, 1, 11.3, 7, .81);
    ring(3, 83, .5, 10.4, 6.4, .82);
    ring(4, 84, .2, 9.3, 5.8, .82);
    ring(5, 85.5, -.3, 7.5, 5.1, .81);
    ring(6.8, 88.4, -.8, 4.3, 3.7, .79);
    ring(8.8, 89.3, -1.2, 3.1, 3, .81);
    ring(14, 89.1, -1.2, 2.9, 2.85, .84);
    const stem = positions.length / 3;
    ring(22.4, 88.5, -1.2, 2.8, 2.7, .82);
    ring(22.7, 88.5, -1.2, 2.77, 2.67, .72);
    ring(22.95, 88.5, -1.2, 2.71, 2.61, .35);
    ring(23.1, 88.5, -1.2, 2.5, 2.4, .44);
    ring(23.15, 88.5, -1.2, 1.5, 1.4, .31);
    ring(23.16, 88.5, -1.2, .95, .85, .023);
    ring(23.16, 88.5, -1.2, 0, 0, .018);

    // The dark, round-ended external acoustic vent follows the convex shell.
    const base = positions.length / 3;
    for (const [t, rim, halfWidth] of [
      [-2.7, 92.3, 0], [-2.4, 92.65, .77], [-1.8, 93.05, 1.1],
      [-1, 93.35, 1.2], [0, 93.58, 1.2], [2.6, 93.67, 1.2],
      [3.4, 93.65, 1.1], [4, 93.55, .77], [4.3, 93.48, 0],
    ]) {
      const b = positions.length / 3;
      for (const u of [-1, 0, 1]) {
        const dz = -.85 + halfWidth * u;
        positions.push(sign * (rim + width - (dz - .65)**2 * .12) * .001,
          (height - t*cos + dz*sin)*.001, (depth + t*sin + dz*cos)*.001);
        colors.push(.011, .014, .017);
        joints.push(...joint);
        blends.push(...blend);
        if (b === base || u === 1) continue;
        const i = b + u + 1;
        if (sign > 0) triangles.push(i-3,i-2,i,i,i-2,i+1);
        else triangles.push(i-3,i,i-2,i,i+1,i-2);
      }
    }
    if (sign<0) rightEar={start:firstIndex,count:triangles.length-firstIndex,a:stem,b:stem+segments/2};
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(blends, 4));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .012 });
  const pair = new T.SkinnedMesh(geometry, material);
  pair.name = "Tuan_InEarPair";
  pair.userData.rightEar=rightEar;
  pair.receiveShadow = true;
  pair.bind(skin.skeleton, headBind);
  // Avoid computing dynamic skinned bounds whenever the head turns.
  pair.boundingSphere = new T.Sphere(new T.Vector3(0, .05, -.03), .15);
  return pair;
}
