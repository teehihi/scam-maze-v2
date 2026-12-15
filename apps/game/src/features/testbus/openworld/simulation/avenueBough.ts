import { PlaneGeometry, type Group, type Material } from "three";
import { leafCard, type TreeShape } from "../../../citymap/canopyProjection";
import type { StreetCrossingGeometry } from "../../../citymap/cityRoadFurnitureClearance";
import type { CrownVolume } from "../../../citymap/streetIrradiance";
import { plane, random, rod } from "./scene-kit";

type Point = [number, number, number];

// A shallow crown breaks up edge-on silhouettes while keeping the solar
// chart's flat proxy within ten centimetres of the rendered leaf surface.
// The card, sign and sidewalk materials must never share a modified quad.
const leaflet = new PlaneGeometry(1, 1, 3, 2);
const pos = leaflet.getAttribute("position");
for (let i=0; i<pos.count; i++) {
  const u = pos.getX(i), v = pos.getY(i);
  pos.setZ(i, .069 - .40*u*u - .222*v*v + .044*u*v);
}
leaflet.computeVertexNormals();

export function leafSpray(parent: Group, p: Point, size: [number, number], leaves: Material) {
  const card = plane(parent,p,size,leaves);
  card.geometry = leaflet;
  card.castShadow = true;
  return card;
}

/** Shoot tips on shorter, more vertical twigs inside the crown. These soften
 * the gap between the terminal sprays and the centre of a fork. */
function pendentShoot(
  parent: Group, a: Point, b: Point, width: number, angle: number, rng: () => number,
  leaves: Material, bark: Material, shape: TreeShape, sprays: CrownVolume[],
) {
  rod(parent,a,b,.034,bark,.011,6);
  shape.limbs.push({a,b,radius:.022});
  const [x,y,z]=b;
  sprays.push({x,height:y,z,rx:width*.56,rz:width*.56});
  for (let j=0; j<3; j++) {
    const extent=width*(.78+.22*rng());
    const theta=angle+j*2.4;
    const card=leafSpray(parent,
      [x+Math.cos(theta)*.27, y+(j-1)*.135, z+Math.sin(theta)*.27],
      [extent, extent*(.66+.15*rng())],leaves);
    card.rotation.set(-.12 - rng() * .66, theta, (rng()-.5)*.83, "YXZ");
    card.updateWorldMatrix(true,false);
    shape.cards.push(leafCard(card.matrixWorld));
  }
}

/** Lift a pair of inner shoots above the exposed main stem. Keep the whole
 * cluster inside the original crown radius, away from the nearby facades. */
export function growLeader(
  parent: Group, top: Point, scale: number, leaves: Material, bark: Material,
  shape: TreeShape, sprays: CrownVolume[],
) {
  const [x,y,z]=top;
  const rng = random(Math.round(x * 1139 - z * 871));
  const a = .25 + rng() * 2.67;
  for (let j=0; j<2; j++) {
    const theta = a + j*2.74;
    const tip: Point=[x+Math.cos(theta)*.73*scale, y+(.32+rng()*.8)*scale, z+Math.sin(theta)*.72*scale];
    pendentShoot(parent,top,tip,1.88*scale,theta,rng,leaves,bark,shape,sprays);
  }
}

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
  const elbow = at(.86, 3.99 + scale * .47, .255);
  const palm = at(1.31, 5.46 + scale * .28, .52);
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
        const card = leafSpray(parent, [tip[0]+(rng()-.5)*.46,tip[1]+(k-1)*.24,tip[2]+(rng()-.5)*.49],
          [size*1.15,size*.86], leaves);
        card.rotation.set(-.45 - rng() * 1.03, k * 1.97 + i + rng()*.75, (rng() - .5)*1.35, "YXZ");
        card.updateWorldMatrix(true,false);
        shape.cards.push(leafCard(card.matrixWorld));
      }
    }
  }
  // Stagger the shorter inner branches below the terminal fan. These
  // clusters also mask the long open interval from the trunk to the fork.
  const shoulder = at(2.43,5.55,.365);
  limb(elbow,shoulder,.059,.034);
  const lower = [
    [elbow,at(.24,5.74,.44),1.86],
    [palm,at(1.28,6.13,.68),2.08],
    [shoulder,at(2.94,5.94,.53),1.93],
    [shoulder,at(3.69,5.86,.245),1.84],
  ] as const;
  for (const [from,tip,width] of lower) {
    pendentShoot(parent,from,tip,width,rng()*3,rng,leaves,bark,shape,sprays);
  }
}
