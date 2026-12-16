import { Matrix4, Vector3, type BufferGeometry } from "three";
import type { ShadePlanting } from "../testbus/openworld/world/foliageAndProps";
import { readLeafMasks, type LeafCard, type TreeShape } from "./canopyProjection";
import { GENERATED_TREE_CROWN_RADIUS_M } from "./cityRoadFurnitureClearance";
import type { CrownVolume, StreetCrown } from "./streetIrradiance";

// Each plane is bent by independent offsets in U and V. A cell
// between two successive rows and columns stays planar. Retain its exact
// UV rectangle so the branch silhouette, curled edges and any scale fitted
// to the pavement match the already committed geometry.
export function sprigCells(geometry: BufferGeometry) {
  const index = geometry.index, pos = geometry.getAttribute("position"), uv = geometry.getAttribute("uv");
  if (!index || !pos || !uv) return [];
  const vertex = (i: number) => new Vector3().fromBufferAttribute(pos,i);
  const cells = [];
  for (let j = 0; j + 5 < index.count; j += 6) {
    const a = index.getX(j), b = index.getX(j+1), d = index.getX(j+2);
    const upper = vertex(a), lower = vertex(b), right = vertex(d);
    const w = uv.getX(d) - uv.getX(a), h = uv.getY(a) - uv.getY(b);
    if (!(w > 0 && h > 0)) return [];
    cells.push({
      origin: lower.clone().lerp(right,.5),
      u: right.sub(upper), v: upper.sub(lower),
      uv: { x: uv.getX(a) + w/2, y: 1 - uv.getY(a) + h/2, w, h },
    });
  }
  return cells;
}

type Cells = ReturnType<typeof sprigCells>;
export interface PlantedCrown {
  batch: ShadePlanting;
  first: number;
  index: number;
  cells: Cells;
  masks: readonly Uint32Array[];
}

export function plantingCrowns(batch: ShadePlanting, detail: boolean): StreetCrown[] {
  const cells = detail ? sprigCells(batch.leaves.geometry) : [];
  const masks = cells.length ? readLeafMasks(batch.leaves.material.map ?? undefined) : undefined;
  let first = 0;
  return batch.trees.map((tree,index) => {
    const {x,y,z,scale,width} = tree;
    const radius = GENERATED_TREE_CROWN_RADIUS_M * scale;
    const planted = masks ? {batch,index,first,cells,masks} : undefined;
    first += tree.leafCards;
    return {
      x, z, height: y + (batch.palm ? 6.4 : 4.1) * scale, rx: radius * (width?.x ?? 1), rz: radius * (width?.z ?? 1),
      shadowMapped: batch.leaves.castShadow, planted,
    };
  });
}

function patch(cell: Cells[number], world: Matrix4, point: Vector3, axis: Vector3): LeafCard {
  const e = world.elements;
  point.copy(cell.origin).applyMatrix4(world);
  const direction = (v: Vector3) => axis.set(
    e[0]*v.x + e[4]*v.y + e[8]*v.z,
    e[1]*v.x + e[5]*v.y + e[9]*v.z,
    e[2]*v.x + e[6]*v.y + e[10]*v.z,
  );
  direction(cell.u);
  const ux = axis.x, uy = axis.y, uz = axis.z;
  direction(cell.v);
  return { x: point.x, y: point.y, z: point.z, ux, uy, uz, vx: axis.x, vy: axis.y, vz: axis.z, uv: cell.uv };
}

/** Expand only trees whose stem or projected crown can reach this receiver tile. */
export function resolvePlanting(tree: StreetCrown, left: number, top: number, span: number, dx: number, dz: number) {
  const { batch, index, first, cells, masks } = tree.planted!;
  const { scale, leafCards, y, width } = batch.trees[index];
  const x = tree.x - left, z = tree.z - top, reach = Math.max(0,y + 10 * scale);
  if (!batch.leaves.visible || batch.leaves.parent?.visible === false ||
      x + Math.max(0,dx*reach) < -2*tree.rx || x + Math.min(0,dx*reach) > span+2*tree.rx ||
      z + Math.max(0,dz*reach) < -2*tree.rz || z + Math.min(0,dz*reach) > span+2*tree.rz) {
    tree.shape = tree.sprays = undefined;
    return;
  }
  if (tree.shape) return;
  const matrix = new Matrix4(), point = new Vector3(), axis = new Vector3();
  const shape: TreeShape = { cards: [], limbs: [], masks };
  if (batch.trunks) {
    batch.trunks.getMatrixAt(index, matrix);
    const radiusScale = scale * Math.sqrt((width?.x ?? 1) * (width?.z ?? 1));
    for (const wood of batch.wood) {
      const a = point.copy(wood.start).applyMatrix4(matrix).toArray();
      const b = point.copy(wood.end).applyMatrix4(matrix).toArray();
      shape.limbs.push({ a, b, radius: radiusScale * wood.radius });
    }
  }
  const sprays: CrownVolume[] = [];
  // Probe four lower sprays in the actual placement order. The air pass
  // admits only openings with a clear solar path and a shadowed perimeter.
  const lower = batch.palm ? 8 : Math.round(leafCards/2);
  for (let i = 0; i < leafCards; i++) {
    batch.leaves.getMatrixAt(first+i,matrix);
    for (const cell of cells) shape.cards.push(patch(cell,matrix,point,axis));
    if (i < lower && i === Math.floor(sprays.length * lower / 4) && scale >= .68) {
      // Average cell centres, not the arbitrary first column of a middle row.
      let x = 0, z = 0, height = 0;
      for (let k = shape.cards.length - cells.length; k < shape.cards.length; k++) {
        const patch = shape.cards[k];
        x += patch.x; z += patch.z; height += patch.y;
      }
      const n = cells.length;
      sprays.push({ x: x/n, z: z/n, height: height/n, rx: .3*tree.rx, rz: .3*tree.rz });
    }
  }
  tree.shape = shape;
  tree.sprays = sprays;
}
