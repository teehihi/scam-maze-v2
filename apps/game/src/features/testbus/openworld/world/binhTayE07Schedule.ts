import { indoorStallAt, type IndoorStall } from "./binhTayIndoorStalls";

export const E07_MERCHANT_ID = "E07";

export const e07WorkPosition = (stall: IndoorStall) => ({
  x: stall.x - stall.facing * .52,
  z: stall.z + .08,
});

export function e07Activity(stall: IndoorStall, hour: number, time: number, px: number, pz: number): "idle" | "stock" | null {
  if (stall.id !== E07_MERCHANT_ID) return null;
  return indoorMerchantActivity(stall, hour, time, px, pz, 0);
}
export function indoorMerchantActivity(stall: IndoorStall, hour: number, time: number, px: number, pz: number, offset: number): "idle" | "stock" | null {
  if (!stall.merchantId) return null;
  if ((px - stall.x) ** 2 + (pz - stall.z) ** 2 > 22 ** 2) return null;
  const phase = indoorStallAt(stall, hour).phase;
  if (phase === "packing") return "stock";
  if (phase !== "trading") return null;
  return ((time + 9 + offset) % 29) < 9 ? "stock" : "idle";
}
