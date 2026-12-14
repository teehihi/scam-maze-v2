import { BINH_TAY_EXPANSION_WINGS, type BinhTayLayout } from "./binhTayExpansionPlan";
import { BINH_TAY } from "./binhTaySite";

/** Regular octagon; radius is measured to a rib tip rather than the inradius. */
export type VendorCanopyRainCover = {x:number; z:number; y:number; radius:number; rise:number};
export function underVendorCanopy(cover:VendorCanopyRainCover, x:number,y:number,z:number){
  const a=Math.abs(x-cover.x),b=Math.abs(z-cover.z);
  const edge=Math.max(a*.92387953+b*.38268343,a*.38268343+b*.92387953);
  const inner=cover.radius*.92387953;
  return inner>0 && edge<=inner && y<cover.y+cover.rise*(1-edge/inner);
}
export type MarketRainRoof = { x0: number; x1: number; z0: number; z1: number; eave: number; rise?: number };
export const MARKET_RAIN_ROOF_LIMIT = 20;

/** The roofs around the original court, the approved roofed galleries, and the steel shed.
 * Never use parcel bounds as roof bounds: both market courts are open to the sky. */
export function binhTayRainRoofs(layout?: BinhTayLayout | true): MarketRainRoof[] {
  const { x0, z0, z1, court, entry } = BINH_TAY;
  const roofs: MarketRainRoof[] = [
    { x0: -29, x1: -18.62, z0: z0 - .27, z1: entry - 3.54, eave: 4.86, rise: 1.83 },
    { x0: -29, x1: -18.62, z0: entry + 3.54, z1: z1 + .27, eave: 4.86, rise: 1.83 },
    { x0: -28.95, x1: -23.13, z0: entry - 3.65, z1: entry + 3.65, eave: 4.83, rise: 1.92 },
    { x0: x0 - .42, x1: x0 + 4.4, z0: z0 - .35, z1: z1 + .35, eave: 4.7, rise: 1.31 },
    { x0: court.x0, x1: court.x1, z0, z1: court.z0, eave: 4.73, rise: 1.43 },
    { x0: court.x0, x1: court.x1, z0: court.z1, z1, eave: 4.73, rise: 1.43 },
  ];
  if (!layout) return roofs;
  const { west, south, canopy } = BINH_TAY_EXPANSION_WINGS;
  const approved = layout !== true ? layout : undefined;
  const southHall = approved?.south ?? south;
  roofs.push(
    { x0: southHall.x0 - .44, x1: southHall.x1 + .47, z0: southHall.z0 - .44, z1: southHall.z1 + .53, eave: 4.48, rise: 2.43 },
    { x0: west.x0 - .38, x1: west.x1 + .48, z0: west.z0 - .36, z1: west.z1 + .45, eave: 4.48, rise: 2.22 },
    { x0: canopy.x0 - .22, x1: canopy.x1 + .29, z0: canopy.z0 - .18, z1: canopy.z1 + .19, eave: 3.15 },
  );
  if (approved) {
    for (const [kind, r] of Object.entries(approved.infill)) {
      const isLink = kind.endsWith("Link");
      roofs.push({ x0: r.x0 - (isLink ? 0 : .21), x1: r.x1 + (isLink ? 0 : .19),
        z0: r.z0 - (isLink ? 0 : .25), z1: r.z1 + (isLink ? 0 : .25), eave: isLink ? 4.48 : 4.52, rise: isLink ? .94 : kind === "north" ? 2.08 : kind === "tradeWest" ? 1.61 : 1.33 });
    }
  }
  return roofs;
}

export function marketRoofPitch(r: MarketRainRoof): [number,number,number] {
  const w=r.x1-r.x0, d=r.z1-r.z0;
  const tip=Math.min(.42*Math.min(w,d),Math.abs(w-d)*.25+.18);
  return [w/2-(d>=w?0:tip),d/2-(d>=w?tip:0),r.rise??0];
}
function roofY(r: MarketRainRoof, x: number, z: number) {
  const [runX,runZ,rise]=marketRoofPitch(r);
  const t=Math.min(1, Math.min(Math.min(x-r.x0,r.x1-x)/runX,Math.min(z-r.z0,r.z1-z)/runZ));
  return r.eave + rise * (.62*t+.38*t*t);
}
export const underMarketRoof = (roofs: readonly MarketRainRoof[], x: number, y: number, z: number) =>
  roofs.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && y < roofY(r,x,z));

/** Clip in fragment world space: a slanted streak or broad mist billboard
 * can cross the eave even if the center of the particle is outdoors. */
export function withMarketRainMask(vertex: string, fragment: string, position: "q" | "worldPos") {
  const marker = `gl_Position = projectionMatrix * viewMatrix * vec4(${position}, 1.0);`;
  if (!vertex.includes(marker) || !fragment.includes("void main() {"))
    throw new Error("Market rain mask expected one world-space render position");
  const varying = "varying vec3 vMarketRainWorld;\n";
  return {
    vertexShader: varying + vertex.replace(marker, `vMarketRainWorld = ${position};\n          ${marker}`),
    fragmentShader: varying + `
      uniform vec4 uRiceCanopy;
      uniform float uRiceCanopyRise;
      bool underRiceCanopy(vec3 p) {
        float inner=uRiceCanopy.w*.92387953;
        if(inner<=0.) return false;
        vec2 d=abs(p.xz-uRiceCanopy.xy);
        float edge=max(dot(d,vec2(.92387953,.38268343)),dot(d,vec2(.38268343,.92387953)));
        return edge<=inner && p.y<uRiceCanopy.z+uRiceCanopyRise*(1.-edge/inner);
      }
      uniform vec4 uMarketRoofBounds;
      uniform vec4 uMarketRoofRects[${MARKET_RAIN_ROOF_LIMIT}];
      uniform float uMarketRoofEaves[${MARKET_RAIN_ROOF_LIMIT}];
      uniform int uMarketRoofCount;
      uniform vec3 uMarketRoofPitch[${MARKET_RAIN_ROOF_LIMIT}];
      uniform sampler2D uCityRainCover;
      uniform vec4 uCityRainCoverBounds;
      uniform bool uCityRainCoverLive;
      bool underCityCover(vec3 p) {
        if (!uCityRainCoverLive || p.y >= uCityRainCoverBounds.w) return false;
        vec2 uv = (p.xz - uCityRainCoverBounds.xy) * uCityRainCoverBounds.z;
        if (any(lessThan(uv, vec2(0.0))) || any(greaterThanEqual(uv, vec2(1.0)))) return false;
        float roof = texture2D(uCityRainCover, uv).r;
        return roof > 0.0 && p.y < roof * uCityRainCoverBounds.w;
      }
      bool inMarketRoofRect(vec2 xz, vec4 bounds) {
        return all(greaterThanEqual(xz, bounds.xy)) && all(lessThanEqual(xz, bounds.zw));
      }
      bool underMarketCover(vec3 position) {
        if (uMarketRoofCount == 0 || !inMarketRoofRect(position.xz, uMarketRoofBounds)) return false;
        for (int i = 0; i < ${MARKET_RAIN_ROOF_LIMIT}; ++i) {
          if (i >= uMarketRoofCount) break;
          vec4 rect = uMarketRoofRects[i];
          if (!inMarketRoofRect(position.xz, rect)) continue;
          vec3 pitch = uMarketRoofPitch[i];
          vec2 t2 = min(position.xz - rect.xy, rect.zw - position.xz) / pitch.xy;
          float t = min(1.0, min(t2.x, t2.y));
          if (position.y < uMarketRoofEaves[i] + pitch.z * (.62*t+.38*t*t)) return true;
        }
        return false;
      }
    ` + fragment.replace("void main() {", "void main() {\n          if (underMarketCover(vMarketRainWorld) || underCityCover(vMarketRainWorld) || underRiceCanopy(vMarketRainWorld)) discard;"),
  };
}
