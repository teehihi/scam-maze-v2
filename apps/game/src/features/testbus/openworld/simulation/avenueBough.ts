import type { Group, Material } from "three";
import { leafCard, type TreeShape } from "../../../citymap/canopyProjection";
import type { StreetCrossingGeometry } from "../../../citymap/cityRoadFurnitureClearance";
import type { CrownVolume } from "../../../citymap/streetIrradiance";
import { plane, random, rod } from "./scene-kit";

type Point = [number, number, number];

/**
 * A tree on an open corner has room to grow out towards the light. Stop the
 * branch short of the signal arm. The roots, landing and curb stay in place.
 * Trees in the narrower insets and the market pilot keep their authored crown.
 */
export function openCorner(x: number, z: number, roadWidth: number, landings: readonly StreetCrossingGeometry[]) {
  const east = x > 0;
  const offset = east ? x : -roadWidth - x;
  if (offset < .6 || offset > 2.2) return;
  let gap = Infinity, direction = 1;
  for (const { a, b, halfWidth } of landings) {
    if (Math.abs(a.x - b.x) < roadWidth * .7 || Math.abs(a.z - b.z) > 1.2) continue;
    if (Math.min(a.x,b.x) > -roadWidth * .6 || Math.max(a.x,b.x) < -roadWidth * .4) continue;
    const delta = .5 * (a.z + b.z) - z;
    const free = Math.abs(delta) - halfWidth;
    if (free < gap) {
      gap = free;
      direction = Math.sign(delta);
    }
  }
  if (gap < 6 || gap > 12) return;
  return { lateral: east ? -1 : 1, direction, reach: Math.min(6.5, gap - 2.55) };
}

export function growAvenueBough(
  parent: Group, x: number, z: number, scale: number,
  corner: NonNullable<ReturnType<typeof openCorner>>, leaves: Material, bark: Material,
  shape: TreeShape, sprays: CrownVolume[],
) {
  const {lateral, direction, reach} = corner;
  // Own stream so extra leaves cannot reshuffle a vehicle, house or shop sign.
  const rng = random(Math.round(x * 1379 + z * 7541));
  const at = (side: number, height: number, length: number): Point =>
    [x + side * lateral, height, z + direction * length * reach];
  const limb = (a: Point, b: Point, r0: number, r1: number) => {
    rod(parent, a, b, r0, bark, r1, 7);
    shape.limbs.push({ a, b, radius: .5 * (r0 + r1) });
  };
  const collar: Point = [x - .025, 2.16 * scale, z + .043];
  const elbow = at(.42, 4.12 + scale * .37, .23);
  const palm = at(1.25, 5.55 + scale * .28, .53);
  limb(collar, elbow, .118 * scale, .097);
  limb(elbow, palm, .099, .068);
  // Offset the two sides of the fork along the length of the limb.
  for (let i=0; i<4; i++) {
    const from = i === 0 ? elbow : palm;
    const side = [-.5, .8, 2.5, 3.96][i] + .33 * rng();
    const length = [.72, 1, .94, .66][i] - .085 * rng();
    const y = 6.32 + rng() * .78 + (i === 2 ? .38 : 0);
    const fork = at(side*.83, y-.4, length*.84);
    limb(from, fork, .061, .032);
    for (let j=0; j<2; j++) {
      const tip = at(side + (j-.5)*1.17, y + rng()*.67, length - j*.21);
      limb(fork, tip, .033, .012);
      sprays.push({ x: tip[0], height: tip[1], z: tip[2], rx: 1.22, rz: 1.26 });
      for (let k=0; k<3; k++) {
        const size = 1.68 + rng() * .87;
        const card = plane(parent, [tip[0]+(rng()-.5)*.46,tip[1]+(k-1)*.24,tip[2]+(rng()-.5)*.49],
          [size*1.15,size*.86], leaves);
        card.rotation.set(-.45 - rng() * 1.03, k * 1.97 + i + rng()*.75, (rng() - .5)*1.35, "YXZ");
        card.castShadow = true;
        card.updateWorldMatrix(true,false);
        shape.cards.push(leafCard(card.matrixWorld));
      }
    }
  }
}
