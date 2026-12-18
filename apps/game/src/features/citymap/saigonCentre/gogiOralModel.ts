import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Head-rigged mouth interior for the GoGi fitted scan. Coordinates are the
 * original scan's model metres. The lip opening is cut in the scan shader;
 * these volumes sit behind it and remain occluded when the mouth closes. */
export function attachGogiOralModel(mesh: T.SkinnedMesh) {
  const headIndex = mesh.skeleton.bones.findIndex((bone) => bone.name === 'head');
  if (headIndex < 0) return;
  const oral = new T.Group();
  oral.name = 'GoGi oral anatomy';
  oral.matrixAutoUpdate = false;
  // The scan's lip vertices are fully weighted to head. Use the same bind
  // transform, without allocating another skeleton or hand-aligning to a pose.
  oral.matrix.multiplyMatrices(mesh.skeleton.boneInverses[headIndex], mesh.bindMatrix);
  mesh.skeleton.bones[headIndex].add(oral);
  const jaw = new T.Group();
  oral.add(jaw);

  const oval = new T.SphereGeometry(1, 20, 12);
  const crown = new T.SphereGeometry(1, 12, 10);
  const positions = crown.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const softSquare = (v: number) => Math.sign(v) * Math.abs(v) ** .66;
    positions.setXYZ(i, softSquare(positions.getX(i)), softSquare(positions.getY(i)), positions.getZ(i));
  }
  crown.computeVertexNormals();

  const lining = new T.MeshStandardMaterial({color: 0x482327, roughness: .78, side: T.BackSide});
  const gum = new T.MeshStandardMaterial({color: 0x844748, roughness: .62});
  const enamel = new T.MeshStandardMaterial({color: 0xb0a08a, roughness: .45});
  const tongueMat = new T.MeshStandardMaterial({color: 0xaa5d64, roughness: .58});
  const form = (group: T.Group, geometry: T.BufferGeometry, material: T.Material,
    x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const part = new T.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.scale.set(sx, sy, sz);
    group.add(part);
    return part;
  };

  form(oral, oval, lining, .0005, .710, .111, .026, .019, .027);
  // Curved gum lines and individually rounded crowns. The incisors are wider
  // than the adjacent teeth; the arch recedes away from the lips at either end.
  const arch = (group: T.Group, upper: boolean) => {
    const y = upper ? .7158 : .7065;
    for (const side of [-1, 1]) {
      const xs = upper ? [.0034, .0092, .0144, .0193] : [.0027, .0075, .0122, .017];
      xs.forEach((x, i) => {
        const z = .1315 - x * x * 21;
        const at = .0005 + x * side;
        const cy = y - (upper ? .0011 : -.0009) * i;
        form(group, oval, gum, at, cy + (upper ? .0023 : -.0019), z - .0015,
          .004, .0028, .0033);
        const tooth = form(group, crown, enamel, at, cy, z,
          i === 0 && upper ? .0032 : .00245, upper ? .0031 : .00225, .0019);
        tooth.rotation.y = .55 * side * i / 3;
      });
    }
  };
  arch(oral, true);
  arch(jaw, false);

  const tongue = form(jaw, oval, tongueMat, .0005, .7105, .120, .0141, .0039, .0128);
  tongue.rotation.x = -.12;
  // Batch the static tooth/gum crowns per jaw and material; do not turn two
  // arches into a separate draw call for every individual tooth.
  for (const group of [oral, jaw]) {
    for (const material of [gum, enamel]) {
      const parts = group.children.filter((node): node is T.Mesh => node instanceof T.Mesh && node.material === material);
      const geometries = parts.map((part) => {
        part.updateMatrix();
        return part.geometry.clone().applyMatrix4(part.matrix);
      });
      const batch = mergeGeometries(geometries)!;
      for (const g of geometries) g.dispose();
      group.remove(...parts);
      group.add(new T.Mesh(batch, material));
    }
  }
  crown.dispose();
  oral.visible = false;
  return {
    tick(open: number, seal: number, narrow: number) {
      oral.visible = open > .038 && seal < .75;
      jaw.position.y = -.0081 * open;
      jaw.position.z = -.0019 * open;
      // Tongue follows the mandible and gathers slightly in rounded shapes.
      tongue.scale.x = .0141 * (1 - .23 * narrow);
      tongue.position.z = .120 + .0032 * narrow;
      tongue.position.y = .7105 + .0014 * narrow;
    },
  };
}
