import * as T from 'three';
import type { City, CityBuilding } from '../cityGen';
import { ORIGIN_X, ORIGIN_Z } from './plan';
import { CENTRE_LOT, CENTRE_ROADS } from './site';

export type StreetContext = Pick<City, 'streets' | 'buildings' | 'props'>;

// A 256 m x 48 m elevation in two depth planes. Project the actual opposed
// leases and both rows of trees, without rendering the city a second time.
// R = facade albedo, G = light sources, B/A = far/near trees. Linear data.
const span = 256,
  height = 48;
const reflectedRoad = CENTRE_ROADS[0].slice('road:'.length);

export function leLoiProbe(city: StreetContext, compact: boolean) {
  const road = city.streets.find((s) => s.id === reflectedRoad);
  if (!road || road.points.length < 2) return;
  const mid = road.points[0][0];
  const kerb = mid - road.widthM / 2;
  const density = compact ? 3 : 5;
  const w = span * density,
    h = height * density;
  const pixels = new Uint8Array(w * h * 4);
  const start = ORIGIN_Z - span / 2;
  const row = city.buildings.filter(
    (b) =>
      !b.walkable && b.heightM > 1 && b.x1 <= kerb + 1 && b.x1 > kerb - 26 && b.z1 > start && b.z0 < start + span,
  );
  row.sort((a, b) => a.x1 - b.x1);
  let xSum = 0,
    length = 0;
  function building(b: CityBuilding) {
    const width = b.z1 - b.z0;
    if (width <= 0) return;
    if (b.x1 >= kerb - 7) {
      xSum += width * b.x1;
      length += width;
    }
    const floor = b.heightM / Math.max(1, b.floors);
    const bays = Math.max(1, Math.round(width / 2.9));
    const tone = Math.round(95 + (Math.abs(b.z0 * 53.7) % 64));
    const x0 = Math.max(0, Math.round((b.z0 - start) * density));
    const x1 = Math.min(w, Math.round((b.z1 - start) * density));
    const y1 = Math.min(h, Math.round(b.heightM * density));
    for (let y = 0; y < y1; y++) {
      const storey = (y + 0.5) / (density * floor);
      const v = storey % 1;
      const ground = storey < 1;
      for (let x = x0; x < x1; x++) {
        const bay = ((start + (x + 0.5) / density - b.z0) * bays) / width;
        const u = Math.abs((bay % 1) - 0.5);
        const frame = u > 0.42 || v < 0.1;
        const window = !frame && (ground ? v < 0.71 && !b.shuttered : v > 0.25 && v < 0.86 && u < 0.32);
        const lintel = ground && !frame && v > 0.74 && v < 0.88;
        const lit = (Math.floor(bay) * 13 + Math.floor(storey) * 3 + tone) % 7;
        const i = (y * w + x) * 4;
        pixels[i] = window ? 24 + lit * 4 : frame ? tone * 0.59 : tone;
        pixels[i + 1] = lintel ? 210 : window ? (ground ? 126 : lit < 2 ? 83 : 2) : 0;
      }
    }
  }
  for (const b of row) building(b);

  // The same trees have different parallax on the two pavements. Preserve
  // trunk/crown placement; crowns and unrecorded window details are inferred.
  let nearSum = 0,
    count = 0;
  for (const p of city.props) {
    if (p.kind !== 'tree' || p.x < kerb - 3 || p.x >= CENTRE_LOT.x0 || p.z < start - 3 || p.z > start + span + 3)
      continue;
    const near = p.x > mid;
    if (near) {
      nearSum += p.x;
      count++;
    }
    const channel = near ? 3 : 2;
    const rise = 5.1 + (Math.abs(p.z * 4.71) % 1.34);
    const centre = (p.z - start) * density;
    for (let y = 0; y < 10 * density; y++) {
      const dy = (y + 0.5) / density;
      for (
        let x = Math.max(0, Math.floor(centre) - 3 * density);
        x < Math.min(w, Math.ceil(centre) + 3 * density);
        x++
      ) {
        const dx = (x + 0.5 - centre) / density;
        const crown = dx * dx * 0.18 + (dy - rise) * (dy - rise) * 0.152;
        const i = (y * w + x) * 4 + channel;
        const leaf = (((x * 127) ^ (y * 83) ^ (x * y * 13)) & 255) / 255;
        const value =
          dy < rise && Math.abs(dx) < 0.19
            ? 245
            : Math.max(0, Math.min(1, (1.16 - crown) * 2.81 + leaf * 0.56 - 0.39)) * (154 + 98 * leaf);
        pixels[i] = Math.max(pixels[i], value);
      }
    }
  }
  const map = new T.DataTexture(pixels, w, h);
  map.name = 'Saigon Centre • Lê Lợi street elevation';
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const planes = new T.Vector4(
    (length ? xSum / length : kerb - 3) - ORIGIN_X,
    (count ? nearSum / count : mid + road.widthM / 2) - ORIGIN_X,
    1 / span,
    1 / height,
  );
  return { map, planes };
}
