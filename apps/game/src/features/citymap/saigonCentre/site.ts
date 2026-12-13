import type { CityRect, CityStreet } from '../cityGen';
import type { Feature, Point } from '../../map-editor/types';

// The difference between the centreline ring and *all* overlapping pavement
// is a single axis-aligned polygon in this revision. See site.test.ts. The
// original 1379, 1385 and 1391 sidewalk pieces set the Lê Lợi edge.
export const CENTRE_LOT = {
  x0: 413.4, x1: 547.3614635223496,
  z0: -80.79973982822666, z1: 18.05079152621969,
} as const satisfies CityRect;
export const CENTRE_ROADS = ['road:st-x-400', 'road:st-z--87', 'road:st-x-560', 'road:hem-h-458-22-44'] as const;
export const CENTRE_SITE_RING: Point[] = [
  [CENTRE_LOT.x0, CENTRE_LOT.z0], [CENTRE_LOT.x1, CENTRE_LOT.z0],
  [CENTRE_LOT.x1, CENTRE_LOT.z1], [CENTRE_LOT.x0, CENTRE_LOT.z1],
];

// The public walk owns the edge. Ignore only obsolete objects rooted inside.
export function insideCentreLot(x: number, z: number) {
  return x > CENTRE_LOT.x0 && x < CENTRE_LOT.x1 && z > CENTRE_LOT.z0 && z < CENTRE_LOT.z1;
}

export function intersectsCentreLot(r: CityRect) {
  return r.x1 > CENTRE_LOT.x0 && r.x0 < CENTRE_LOT.x1 && r.z1 > CENTRE_LOT.z0 && r.z0 < CENTRE_LOT.z1;
}

// The three-point remnant bends by less than a degree. The two-point lane
// solver can use its chord, with a small inset to keep both samples on the
// oblique end caps. The original centreline and pavement remain untouched.
export function retainedApproach(st:CityStreet):CityStreet {
  if (st.id!=='st-x-452' || st.points.length!==3) return st;
  const [[x,z],[a,b],[u,v]]=st.points;
  const length=Math.hypot(u-x,v-z), dx=(u-x)/length, dz=(v-z)/length;
  if (length<45 || Math.max(z,b,v)>=CENTRE_LOT.z0 || Math.abs((a-x)*dz-(b-z)*dx)>.35) return st;
  return {...st,points:[[x+dx*.16,z+dz*.16],[u-dx*.16,v-dz*.16]]};
}

// Do not reserve space in the seed generator. Changing its RNG sequence would
// silently retarget editor operations on unrelated streets and lots.
export function hasCentreBoundary(find: (id: string) => Feature | undefined) {
  const coords = [399.80453077642676, -87.29973982822666, 559.8114635223496, 21.871229361353326];
  return CENTRE_ROADS.every((id, i) => {
    const street = find(id);
    return street?.kind === 'road' && street.points.every(p => Math.abs(p[i % 2] - coords[i]) < 1e-7);
  }) && find('road:st-x-452')?.points.at(-1)?.[1] === -92.34113582433193;
}
