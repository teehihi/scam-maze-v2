import { CURB_HEIGHT, rect } from "../simulation/boarding";
import type { FlatRainCover } from "./cityRainShelterField";
import { binhTayBackX } from "./binhTaySite";

export const BINH_TAY_UMBRELLA_FOOTPRINT = .48;
export const BINH_TAY_UMBRELLAS = [
  { x: binhTayBackX(-30.84), z: -136.72, yaw: 0.12 },
  { x: binhTayBackX(-30.84), z: -127.85, yaw: 0.62 },
] as const;

export const COURT_UMBRELLA_DIAMETER = 2.34;
export const COURT_UMBRELLA_BASE_Y = CURB_HEIGHT + .019;
export const COURT_UMBRELLA_HEIGHT = 2.47;

// Both surveyed GLB variants put the rim at 2.01 m above the foot.
// Narrow strips approximate the rib tips on the existing cover and
// irradiance grids. Keep all strips at one height so runoff exits the rim.
export function courtUmbrellaShelter() {
  const bases = BINH_TAY_UMBRELLAS.map(({x,z}) =>
    rect(x,z,BINH_TAY_UMBRELLA_FOOTPRINT,BINH_TAY_UMBRELLA_FOOTPRINT));
  const awnings: FlatRainCover[] = [];
  const radius = .48 * COURT_UMBRELLA_DIAMETER;
  const rows = 7;
  for (const {x,z} of BINH_TAY_UMBRELLAS) {
    for (let i=0; i<rows; i++) {
      const a = radius*(2*i/rows - 1);
      const b = radius*(2*(i+1)/rows - 1);
      const width = Math.sqrt(radius*radius - ((a+b)/2)**2);
      awnings.push({x0:x-width,x1:x+width,z0:z+a,z1:z+b,
        roofY:COURT_UMBRELLA_BASE_Y+2.01, surface:"awning"});
    }
  }
  return {bases,awnings};
}
