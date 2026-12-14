/** The same cover used by the particles selects the overhead response.
 * This mix is upstream of the existing mute, SFX and dialogue controls. */
export type RainRoof = "open" | "tin" | "market" | "awning" | "showroom";

export function rainSound(
  rain: number, wind: number, film: number, roof: RainRoof, leaves: number, water: number, level: number, glass = 0,
) {
  const open = roof === "open";
  const tin = roof === "tin";
  const hall = roof === "market" || roof === "showroom";
  const through = open ? 1 : hall ? .19 : .34;
  const flow = Math.min(1, film * 2.5);
  const fixedRain = Math.min(1, rain * 1.6);
  return {
    wind: level * through * wind * wind * .29,
    // Metal resonates at the first drops. In the hall the direct sound
    // recedes and an early reflection follows from the nearest solid wall.
    impacts: open ? 0 : level * ((tin ? .42 : hall ? .16 : .25) * Math.sqrt(rain) + .08 * flow),
    impactHz: tin ? 3350 : hall ? 1150 : 1960,
    returnGain: hall ? .23 : tin ? .09 : .04,
    glass: level * glass * (.14 * Math.sqrt(rain) + .018 * flow),
    foliage: level * through * leaves * (.07 * wind + .17 * rain),
    ripples: level * through * water * rain * .26,
    street: level * fixedRain * (open ? .38 : .19),
    streetHz: open ? 8400 : hall ? 1700 : 2600,
  };
}
