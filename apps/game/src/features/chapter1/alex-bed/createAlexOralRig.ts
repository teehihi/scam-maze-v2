import {
  Float32BufferAttribute, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial,
  SphereGeometry, type SkinnedMesh,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { HauPose } from "../../citymap/saigonCentre/hauVisemes";

// Original geometry fitted to Alex's bind-space lip seal. Coordinates below are
// millimetres relative to y=1556. No Hậu mesh, textures, bones or animation clips.
function arch(upper: boolean) {
  const crowns = [];
  for (const sign of [-1, 1]) {
    let edge = 0;
    for (const [i, width] of (upper ? [7.8, 6.3, 6.2, 5.7] : [5.6, 5.9, 6, 5.8]).entries()) {
      const x = edge + width / 2;
      const tooth = new RoundedBoxGeometry(width - .07, 8, 4.3, 2, .87);
      const bite = (upper ? -2.68 : -4.98) + [0, .53, .41, .85][i] * (upper ? 1 : -1);
      const colors = [];
      const pos = tooth.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const height = .5 + (upper ? 1 : -1) * pos.getY(j) / 8;
        const value = (1 - .81 * height) * [1, .62, .23, .045][i];
        colors.push(value, value, value);
      }
      tooth.setAttribute("color", new Float32BufferAttribute(colors, 3));
      tooth.rotateY(sign * x * .036);
      tooth.translate(sign * Math.sin(.036 * x) / .036, bite + (upper ? 4 : -4),
        (upper ? 144.6 : 138.95) - (1 - Math.cos(.036 * x)) / .036);
      crowns.push(tooth);
      edge += width;
    }
  }
  const row = new Mesh(mergeGeometries(crowns), new MeshStandardMaterial({
    color: upper ? 0xb9a499 : 0x78615b, vertexColors: true, roughness: .54,
  }));
  for (const tooth of crowns) tooth.dispose();
  row.name = upper ? "AlexUpperTeeth" : "AlexLowerTeeth";
  return row;
}

function tongueMesh() {
  const geo = new SphereGeometry(1, 32, 20);
  const p = geo.attributes.position;
  const tip = [], reach = [], root = [], colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const front = MathUtils.smoothstep(z, .21, .99);
    const ridge = .43 * Math.exp(-x * x * 68) * Math.max(0, y);
    const dorsal = Math.exp(-((z + .11) ** 2) * 5) * Math.max(0, y);
    p.setXYZ(i, x * (17.2 - 1.2 * front), -10.2 + y * 5.72 + front * 2.09 - ridge, 111 + z * 20.5);
    tip.push(0, front * 7.25, -front * 1.2);
    reach.push(0, 0, front * 5);
    root.push(0, dorsal * 5, 0);
    const value = .27 + .73 * MathUtils.smoothstep(z, -.7, .96);
    colors.push(value, value, value);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [tip, reach, root].map(delta => new Float32BufferAttribute(delta, 3));
  const tongue = new Mesh(geo, new MeshStandardMaterial({ color: 0x933e47, roughness: .69, vertexColors: true }));
  tongue.name = "AlexTongue";
  return tongue;
}

const ORAL_VISIBILITY_THRESHOLD = .003;

// The existing jaw morph defines the opening. Small, temporary bind-space
// offsets shape the lip rolls. Never modify the shared source or its blink.
function lipRolls(body: SkinnedMesh) {
  const source = body.geometry;
  const neutral = source.attributes.position;
  const jawIndex = body.morphTargetDictionary!.MouthOpen;
  const opening = source.morphAttributes.position[jawIndex];
  const modified = source.clone();
  const jawDeltas = [modified.morphAttributes.position[jawIndex], modified.morphAttributes.normal?.[jawIndex]];
  const { position, uv, color } = modified.attributes;
  const points: { i: number; x: number; y: number; z: number; lower: number; weight: number }[] = [];
  for (let i = 0; i < neutral.count; i++) {
    const x = neutral.getX(i), y = neutral.getY(i), z = neutral.getZ(i);
    // Alex's existing oral lining has its own UV island. Restrict the
    // occlusion tint to this island on the head (the hand shares its V range).
    if (y > 1.50 && uv.getX(i) > .75 && uv.getY(i) > .86) {
      const rim = MathUtils.smoothstep(z, .109, .153);
      color.setXYZ(i, .014 + .056 * rim, .005 + .014 * rim, .01 + .021 * rim);
    }
    // MouthOpen also lowers the underside of the nose by up to 2.32 mm.
    // Feather out only this part of the relative jaw target on the speech
    // copy. The philtrum, lip rolls, cheeks and independent blink stay intact.
    if (source.morphTargetsRelative && y > 1.57 && y < 1.59 && Math.abs(x) < .014 && z > .152) {
      const protect = MathUtils.smoothstep(y, 1.57, 1.576) * MathUtils.smoothstep(z, .152, .161)
        * (1 - MathUtils.smoothstep(Math.abs(x), .0075, .014));
      const keep = 1 - protect;
      for (const delta of jawDeltas) {
        if (!delta) continue;
        delta.setXYZ(i, delta.getX(i) * keep, delta.getY(i) * keep, delta.getZ(i) * keep);
      }
    }
    const radius = Math.hypot(x / .034, (y - 1.556) / .014);
    if (radius >= 1 || z < .135) continue;
    const weight = (1 - MathUtils.smoothstep(radius, .48, 1)) * MathUtils.smoothstep(z, .135, .149);
    const lower = MathUtils.smoothstep(-opening.getY(i), .005, .015);
    points.push({ i, x, y, z, lower, weight });
  }
  let active = false;
  return {
    pose(open: number, cue?: Readonly<HauPose>) {
      body.geometry = open > 0 ? modified : source;
      // A tiny opening still needs the corrected jaw, but the lining tint
      // must appear only with the oral interior, just as on the original take.
      const sealed = open > 0 && open <= ORAL_VISIBILITY_THRESHOLD;
      modified.setAttribute("color", sealed ? source.attributes.color : color);
      if (!cue && !active) return;
      active = !!cue;
      const stretch = cue ? .15 * cue.lipWiden - .32 * cue.lipRound : 0;
      const pout = cue ? .0031 * cue.lipPucker : 0;
      const lift = cue ? .0014 * cue.upperLipRaise - .002 * cue.lipRound : 0;
      const tuck = cue ? .0012 * cue.lowerLipRaise - .001 * cue.lowerLipDrop : 0;
      for (const { i, x, y, z, weight, lower } of points) {
        position.setXYZ(i, x * (1 + weight * stretch),
          y + weight * (lower * tuck + (1 - lower) * lift), z + weight * pout);
      }
      position.needsUpdate = true;
    },
    dispose() {
      body.geometry = source;
      modified.setAttribute("color", color); // Release only the owned buffer.
      modified.dispose();
    },
  };
}

/** Attach only while this presenter owns Alex. The authored head joint, jaw
 * morph and blink remain in charge of the exterior silhouette. */
export function createAlexOralRig(body: SkinnedMesh) {
  const index = body.skeleton.bones.findIndex(bone => bone.name === "head");
  if (index < 0) return;
  const anchor = new Group();
  anchor.name = "AlexOral";
  anchor.matrixAutoUpdate = false;
  anchor.matrix.copy(body.skeleton.boneInverses[index]).multiply(body.bindMatrix)
    .multiply(new Matrix4().makeScale(.001, .001, .001).setPosition(0, 1.556, 0));
  anchor.visible = false;
  const upper = arch(true), lower = arch(false), tongue = tongueMesh();
  const jaw = new Group(), offset = new Group();
  jaw.name = "AlexMandible";
  offset.position.set(0, -14, -70);
  offset.add(lower, tongue);
  jaw.add(offset);
  anchor.add(upper, jaw);
  body.skeleton.bones[index].add(anchor);

  let lips: ReturnType<typeof lipRolls> | undefined;
  function pose(open: number, cue?: Readonly<HauPose>) {
    anchor.visible = open > ORAL_VISIBILITY_THRESHOLD;
    // Protect the nose even in the sub-threshold frames just before lip seal.
    if (open > 0) lips ??= lipRolls(body);
    lips?.pose(open, anchor.visible ? cue : undefined);
    jaw.rotation.x = .188 * open;
    jaw.position.set(0, 14, 70 - 5.8 * open);
    const weights = tongue.morphTargetInfluences!;
    weights[0] = anchor.visible ? cue?.tongueUp ?? 0 : 0;
    weights[1] = anchor.visible ? cue?.tongueForward ?? 0 : 0;
    weights[2] = anchor.visible ? cue?.tongueRootUp ?? 0 : 0;
  }
  return {
    pose,
    dispose() {
      lips?.dispose();
      anchor.removeFromParent();
      for (const mesh of [upper, lower, tongue]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
