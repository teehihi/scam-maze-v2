import type { CityBuilding } from "./cityGen";

/** 0 preserves the authored landmark skin; the other cells stay shared across a tower's setbacks. */
export type TowerFinish = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export function towerFinishFor(klass: string, variation: number): 1 | 2 | 3 {
  if (klass === "corporate") return variation < .72 ? 1 : 3;
  if (klass === "residential" || klass === "market") return variation < .8 ? 2 : 3;
  return variation < .28 ? 1 : variation < .56 ? 2 : 3;
}

const HOUSE_KINDS = new Set(["house","room","boarding","shop","food","cafe","laundry"]);
/** Only dress ordinary sidewalk lots. Anchors, mission venues, service courts and markets keep their own art. */
export function isCityTubeHouse(b: CityBuilding, height: number): boolean {
  if (!/^bd-\d+$/.test(b.id) || b.anchor || b.poi || b.walkable ||
    b.on === "court" || b.on === "anchor" || !HOUSE_KINDS.has(b.kind)) return false;
  const w = b.x1 - b.x0, d = b.z1 - b.z0;
  const frontage = b.facing === "s" || b.facing === "n" ? w : d;
  const depth = b.facing === "s" || b.facing === "n" ? d : w;
  return height >= 5.3 && height <= 18 && frontage >= 3.2 && frontage <= 17 &&
    depth >= frontage * .68 && depth <= 30;
}

export type TubeCharacter = 0 | 1 | 2 | 3;
export const TUBE_CHARACTERS = [
  { tiles:[2,5,0], wall:"#b5ad9e", roof:"#8d806e", pitch:3.06, bay:4.6 }, // Gridded boarding homes.
  { tiles:[0,1,2], wall:"#c8a98d", roof:"#9c6554", pitch:3.16, bay:3.9 }, // Wholesale shophouses.
  { tiles:[4,0,1], wall:"#b5c0b8", roof:"#7d8986", pitch:3.03, bay:5.1 }, // Modern mixed-use infill.
  { tiles:[5,2,0], wall:"#c4b5a4", roof:"#93907d", pitch:2.78, bay:4.0 }, // Compact alley homes.
] as const;

export function tubeCharacterFor(district:string, kind:string, on:string, pick:number): TubeCharacter {
  if (kind==="boarding" || on==="hem") return pick<.28 ? 0 : 3;
  if (district==="cho-lon" || district==="an-dong") return pick<.74 ? 1 : pick<.9 ? 0 : 2;
  if (district==="sai-gon" || district==="ben-thanh" || district==="thanh-my-tay")
    return pick<.56 ? 2 : pick<.79 ? 0 : 1;
  if (kind==="shop" || kind==="food" || kind==="cafe") return pick<.49 ? 1 : pick<.82 ? 2 : 0;
  return pick<.39 ? 0 : pick<.64 ? 3 : pick<.79 ? 1 : 2;
}

export const TOWER_CHARACTERS = [
  { glass:1, body:[.08,.08], upper:[.19,.10], crown:[.30,.26], tiers:[.58,.95], cap:.96, bias:[0,0], tone:"#a8c3d3" },
  { glass:4, body:[.045,.10], upper:[.05,.27], crown:[.15,.35], tiers:[.75,.90], cap:.91, bias:[-.04,.10], tone:"#8fa7b3" },
  { glass:2, body:[.035,.04], upper:[.12,.062], crown:[.26,.16], tiers:[.79,.94], cap:.91, bias:[.05,0], tone:"#d2ba9e" },
  { glass:5, body:[.10,.045], upper:[.10,.16], crown:[.17,.28], tiers:[.61,.92], cap:.93, bias:[0,-.06], tone:"#b5aba1" },
  { glass:3, body:[.085,.105], upper:[.20,.225], crown:[.28,.285], tiers:[.60,.95], cap:.95, bias:[.075,-.09], tone:"#d6ded5" },
  { glass:6, body:[.035,.075], upper:[.085,.23], crown:[.18,.34], tiers:[.69,.94], cap:.93, bias:[-.03,.055], tone:"#a9bbb4" },
] as const;
/** Adjacent blocks share uses, not identical silhouette or roof steps. */
export function towerCharacterFor(klass:string, pick:number, alternate:number) {
  return TOWER_CHARACTERS[(towerFinishFor(klass,pick)-1)*2+Number(alternate>=.5)];
}

export type MidriseCharacter = 0 | 1 | 2;

export const MIDRISE_CHARACTERS = [
  { tile: 5, wall: "#b5a89a", x: .11, z: .16, top: .23 }, // Deep concrete loggias.
  { tile: 2, wall: "#a5b1b3", x: .16, z: .07, top: .18 }, // Ribbon-glazed street offices.
  { tile: 1, wall: "#bdab95", x: .065, z: .125, top: .28 }, // Narrow masonry piers and vent stacks.
] as const;

/** Wide, ordinary blocks between the tube houses and tower shafts. */
export function isCityMidrise(b: CityBuilding, height: number, floors: number): boolean {
  if (!/^bd-\d+$/.test(b.id) || b.anchor || b.poi || b.walkable || b.on === "anchor") return false;
  if (!HOUSE_KINDS.has(b.kind) && !["hotel", "office", "apartment", "bank", "kho"].includes(b.kind)) return false;
  const w = b.x1-b.x0, d = b.z1-b.z0;
  const front = b.facing==="n" || b.facing==="s" ? w : d;
  return height >= 10.2 && height <= 31 && floors >= 3 && floors <= 8 &&
    front >= 9.5 && Math.min(w,d) >= 6.5 && Math.max(w,d) <= 38;
}

export function midriseCharacterFor(district: string, klass: string, pick: number): MidriseCharacter {
  if (klass === "corporate" || district === "sai-gon" || district === "ben-thanh")
    return pick < .68 ? 1 : pick < .86 ? 0 : 2;
  if (klass === "market" || district === "cho-lon" || district === "an-dong")
    return pick < .68 ? 2 : pick < .91 ? 0 : 1;
  return pick < .65 ? 0 : pick < .82 ? 2 : 1;
}
