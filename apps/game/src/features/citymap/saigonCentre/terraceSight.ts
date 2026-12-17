import * as T from 'three';
import { gardenGate, GARDEN_LEVEL, teaFloor } from './gardenPlan';
import { ORIGIN_X, ORIGIN_Z, TOWERS } from './plan';

// The back of TRÀ MỘC and the sides of TRANG are solid. Most of the
// west gallery can only see the outdoors through the garden opening.
// Allow a margin either side of the glazing. The whole back walkway and
// the edge of the west curtain wall keep their normal skyline.
const opening = new T.Box3(
  new T.Vector3(ORIGIN_X - 50.79, GARDEN_LEVEL.y, ORIGIN_Z + 9.46),
  new T.Vector3(ORIGIN_X - 44.87, GARDEN_LEVEL.soffit, ORIGIN_Z + 9.93),
);
const frustum = new T.Frustum();
const clip = new T.Matrix4();

export function seesGarden(camera: T.PerspectiveCamera, x: number, z: number) {
  if ((z > 7.33 && x < -33) || x < -72.56 || (x < -53 && z < -0.5)) return true;
  if (z > 7.33) return false;
  if (x >= -44.93 && (z >= 2.12 || x + ((-50.79 - x) * (2.12 - z)) / (9.46 - z) > -44.93)) return false;
  // An oblique view through the gap at the end of the bookstore also
  // needs the strip of fixed glazing behind it. Use a conservative box.
  clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return frustum.setFromProjectionMatrix(clip).intersectsBox(opening);
}

// Project the aisle's two *rear* corners, wider than the doorway,
// onto the north face of the office. Only suppress the city when both
// limiting rays land well inside the opaque tower. This keeps the L4
// foliage visible on the way to the door and leaves the exterior alone.
export function behindOffice(x: number, z: number) {
  const west = gardenGate.x - gardenGate.width / 2;
  const east = teaFloor[0][0];
  if (x < west || x > east || z < -0.5 || z > 4.1) return false;
  const [left, right] = TOWERS[0].base;
  const ray = (corner: number, depth: number) => x + ((corner - x) * (left[1] - z)) / (depth - z);
  return ray(west, 7.43) > left[0] + 0.55 && ray(east, teaFloor[3][1]) < right[0] - 0.55;
}

// Measure from a fixed circle containing the entire public terrace and
// approach. A moving cutoff at the sliding door makes blocks flicker.
// We use the top of the box, not the top of its sphere: most of the
// blocked cost is horizontal street furniture and road-level batches.
const centreX = ORIGIN_X - 67,
  centreZ = ORIGIN_Z + 14;
const guard = 46;
const minDistance = guard + 128;
const elevation = GARDEN_LEVEL.y - 0.6;

export function terraceDetailLod(root: T.Object3D) {
  const hidden: T.Object3D[] = [],
    masks: number[] = [];
  const box = new T.Box3();
  function restore() {
    for (let j = 0; j < hidden.length; j++) hidden[j].layers.mask = masks[j];
    hidden.length = masks.length = 0;
  }

  function distant(mesh: T.Mesh) {
    if (
      !mesh.frustumCulled ||
      mesh instanceof T.SkinnedMesh ||
      mesh instanceof T.BatchedMesh ||
      mesh.morphTargetInfluences
    )
      return false;
    // Never mistake the source geometry for the bounds of a group of
    // instances. Only use a current aggregate supplied by the renderer.
    const source = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry;
    if (!source.boundingBox && source instanceof T.BufferGeometry) source.computeBoundingBox();
    if (!source.boundingBox || source.boundingBox.isEmpty()) return false;
    box.copy(source.boundingBox).applyMatrix4(mesh.matrixWorld);
    const { min, max } = box;
    const dx = Math.max(0, min.x - centreX, centreX - max.x);
    const dz = Math.max(0, min.z - centreZ, centreZ - max.z);
    const range2 = dx * dx + dz * dz;
    if (range2 <= minDistance * minDistance) return false;
    // Position-only shadow casters neither write colour nor depth in
    // the main view. Keep local casters and all drawable silhouettes.
    const m = mesh.material;
    if (!Array.isArray(m) && !m.colorWrite && !m.depthWrite && m.depthFunc === T.NeverDepth) return true;
    if (max.y >= elevation) return false;
    const span = Math.max(max.x - min.x, max.z - min.z);
    return span < 0.12 * (Math.sqrt(range2) - guard);
  }

  function inspect(o: T.Object3D) {
    if (o === root || !o.visible) return;
    if (o instanceof T.Mesh && o.layers.isEnabled(0) && distant(o)) {
      hidden.push(o);
      masks.push(o.layers.mask);
      o.layers.disable(0);
    }
    for (const child of o.children) inspect(child);
  }
  return function apply() {
    // The outdoor world sits under the native city scene. The standalone
    // preview can have detached street props as siblings of that world.
    const street = root.parent?.parent;
    if (!street || hidden.length) return;
    const source = street.parent instanceof T.Scene ? street.parent : street;
    // A returning player may arrive in the same frame as a streamed mesh.
    source.updateMatrixWorld();
    try {
      inspect(source);
      return hidden.length ? restore : undefined;
    } catch (e) {
      restore();
      throw e;
    }
  };
}
