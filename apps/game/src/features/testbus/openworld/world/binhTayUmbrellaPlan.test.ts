import { describe, expect, it } from "vitest";
import { BINH_TAY, BINH_TAY_PLANTERS } from "./binhTaySite";
import { CityRainShelterField } from "./cityRainShelterField";
import { BINH_TAY_UMBRELLAS, BINH_TAY_UMBRELLA_FOOTPRINT, courtUmbrellaShelter } from "./binhTayUmbrellaPlan";

describe("Bình Tây outdoor umbrellas", () => {
  it("protects a standing listener and the pavement below the fabric but leaves the gap open", () => {
    const {bases,awnings} = courtUmbrellaShelter();
    const cover = new CityRainShelterField(awnings);
    expect(bases).toHaveLength(2);
    for (const {x,z} of BINH_TAY_UMBRELLAS) {
      expect(cover.roofAbove(x+.46,1.82,z)?.surface).toBe("awning");
      expect(cover.sheltered(x+.54,.18,z+.48)).toBe(true);
      expect(cover.sheltered(x+.92,.18,z+.96)).toBe(false);
      expect(cover.sheltered(x,2.68,z)).toBe(false);
      expect(cover.sheltered(x,.18,z+1.20)).toBe(false);
      expect(cover.sheltered(x,.18,-132)).toBe(false);
    }
    cover.dispose();
  });
  it("places both canopies within the open court without obstructing doors or the memorial", () => {
    const { court, entry } = BINH_TAY;
    const radius = 1.17;
    const memorialNear = -132 - 1.63;
    const memorialFar = -132 + 1.63;
    expect(BINH_TAY_UMBRELLA_FOOTPRINT).toBeLessThan(.55);
    for (const { x, z } of BINH_TAY_UMBRELLAS) {
      expect(x - radius).toBeGreaterThan(court.x0);
      expect(x + radius).toBeLessThan(court.x1);
      expect(z - radius).toBeGreaterThan(court.z0);
      expect(z + radius).toBeLessThan(court.z1);
      expect(Math.abs(z - entry)).toBeGreaterThan(BINH_TAY_UMBRELLA_FOOTPRINT / 2 + .4);
      expect(z + radius < memorialNear || z - radius > memorialFar).toBe(true);
      // Existing 0.92 m-wide planters align at these X coordinates; fabric must clear both.
      for (const planter of BINH_TAY_PLANTERS) {
        expect(Math.max(Math.abs(x - planter.x), Math.abs(z - planter.z))).toBeGreaterThan(radius + .46);
      }
    }
  });
});
