import * as T from "three";
import { BINH_TAY, binhTayWestGalleryX } from "./binhTaySite";
import { BINH_TAY_WEST_RIG } from "./binhTayWestInfrastructure";

const openings = [BINH_TAY.sideEntrances[0], BINH_TAY.entry, -130, BINH_TAY.sideEntrances[1]];
export const BINH_TAY_TASK_TUBES = [-148.5, -144, -139, -134.3, -129.4, -124.4, -119.4, -114.4, -109.6] as const;
export const BINH_TAY_TASK_X = -24.68;
export const BINH_TAY_FLOOR_REPEAT_METRES = 1.28;
const gaussian = (v: number, r: number) => Math.exp(-((v / r) ** 2));

/** A small, fixed approximation of indirect light on the covered floor; not another light or pass.
 * The historic courtyard is the only large skylit core. At the other edge light enters only at
 * the actual street doors. The service aisle stays muted even where a light fixture is visible. */
export function binhTayAisleTint(x: number, z: number) {
  const court = BINH_TAY.court;
  const dx = Math.max(court.x0 - x, x - court.x1, 0);
  const dz = Math.max(court.z0 - z, z - court.z1, 0);
  const sky = gaussian(Math.hypot(dx, dz), 2.4);
  const entry = gaussian(x - BINH_TAY.x1, 2.7) *
    gaussian(Math.min(...openings.map(open => Math.abs(z - open))), 1.7);
  const lamp = gaussian(x - BINH_TAY_TASK_X, 1.4) *
    gaussian(Math.min(...BINH_TAY_TASK_TUBES.map(tube => Math.abs(z - tube))), 1.05);
  const daylight = Math.max(sky, entry);
  const level = .71 + daylight * .29;
  const west = gaussian(x-binhTayWestGalleryX(-36.32),1.5)*Math.max(0,Math.min(1,(z+127.8)*.69,(-111.5-z)*.77));
  const edge = Math.max(gaussian(x-binhTayWestGalleryX(-37.76),.46),gaussian(x-binhTayWestGalleryX(-34.99),.46));
  const pierShadow = Math.max(...BINH_TAY_WEST_RIG.bridges.map(beam=>gaussian(z-beam,.62)));
  const pools = Math.max(...BINH_TAY_WEST_RIG.lamps.map(tube=>
    gaussian(x-tube.x,1.22)*gaussian(z-tube.z,1.28)));
  // Leave the rest of the hall unchanged. This is cheap baked floor response to the
  // west gallery beams and local fluorescents, not another light or shadow buffer.
  const base=level-west*(.080+edge*.095+pierShadow*.095);
  const tube=west*pools*.22*(1-.7*daylight);
  return [base+.095*lamp*(1-daylight)+tube*.94,
    base+.080*lamp*(1-daylight)+tube,
    base+.061*lamp*(1-daylight)+tube*1.07] as const;
}

export function binhTayFloorGeometry(y: number) {
  // Keep the walkable bounds; the finer repeat gives the stone chips a more realistic scale.
  const { x0, x1, z0, z1 } = BINH_TAY;
  const minX = x0 - 0.02, maxX = x1 + 0.75;
  const w = maxX - minX, d = z1 - z0;
  const geometry = new T.PlaneGeometry(w, d, 21, 48);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate((minX + maxX) / 2, y, (z0 + z1) / 2);
  const positions = geometry.getAttribute("position"), uv = geometry.getAttribute("uv");
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    // Concentrate the same vertex budget near the west shopfronts without adding a draw.
    const a=Math.round(uv.getX(i)*21), b=Math.round((1-uv.getY(i))*48);
    const westSplit=binhTayWestGalleryX(-34.4);
    const x=a<=7?T.MathUtils.lerp(minX,westSplit,a/7):T.MathUtils.lerp(westSplit,maxX,(a-7)/14);
    const z=b<=24?T.MathUtils.lerp(z0,-127.8,b/24):b<=44
      ?T.MathUtils.lerp(-127.8,-111.5,(b-24)/20):T.MathUtils.lerp(-111.5,z1,(b-44)/4);
    positions.setXYZ(i,x,y,z);
    colors.set(binhTayAisleTint(x,z), i*3);
    uv.setXY(i, (x-minX) / BINH_TAY_FLOOR_REPEAT_METRES, (z1-z) / BINH_TAY_FLOOR_REPEAT_METRES);
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors,3));
  return geometry;
}
