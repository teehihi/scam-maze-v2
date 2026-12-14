import { AttachedBindMode, Matrix4, type Object3D, type Skeleton, SkinnedMesh } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";

/**
 * Packed clothing and skin can use different position quantization, baked into
 * the inverse binds. Fold it into the mesh only if *every* joint satisfies
 * inverseB[i] = inverseA[i] * correction, within float32 packing error.
 */
function compatible(a: Skeleton, b: Skeleton, correction: Matrix4, scratch: Matrix4) {
  if (a.bones.length !== b.bones.length || !a.bones.length) return false;
  if (a.bones.some((bone, i) => !bone || bone !== b.bones[i])) return false;
  if (a.boneInverses === b.boneInverses) {
    correction.identity();
    return true;
  }
  const first = a.boneInverses[0];
  if (!first.determinant()) return false;
  correction.copy(first).invert().multiply(b.boneInverses[0]);
  for (let i = 0; i < a.bones.length; i++) {
    scratch.multiplyMatrices(a.boneInverses[i], correction);
    for (let k = 0; k < 16; k++) {
      const error = scratch.elements[k] - b.boneInverses[i].elements[k];
      if (!Number.isFinite(error) || Math.abs(error) > 2e-7) return false;
    }
  }
  return true;
}

/** Share a palette within one cloned driver or rider, never between vehicles. */
export function cloneVehicleRig(source: Object3D): Object3D {
  const rig = clone(source);
  const palettes: Skeleton[] = [];
  const correction = new Matrix4(), scratch = new Matrix4();
  rig.traverse(node => {
    // Attached skins derive the output transform from their world matrix.
    // Detached ones also use bindMatrix for the inverse, so leave them alone.
    if (!(node instanceof SkinnedMesh) || node.bindMode !== AttachedBindMode) return;
    const palette = palettes.find(p => compatible(p, node.skeleton, correction, scratch));
    if (palette) {
      node.bindMatrix.premultiply(correction);
      node.skeleton = palette;
    } else {
      palettes.push(node.skeleton);
    }
  });
  return rig;
}
