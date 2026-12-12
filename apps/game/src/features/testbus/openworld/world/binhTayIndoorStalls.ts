import { makeRollingShutter, rollingShutterFinish } from "./binhTayRollingShutter";
import * as T from "three";
import { rect, type Solid } from "../simulation/boarding";

export type IndoorStallCategory = "housewares" | "dry-goods" | "wholesale" | "backstock";
export interface IndoorStall {
  id: string;
  category: IndoorStallCategory;
  merchantId: string | null;
  opens: number;
  closes: number;
  x: number;
  z: number;
  facing: number;
  width: number;
  buyer: { x: number; z: number };
  merchant: { x: number; z: number };
}
/** The trading footprint and its seller anchor are independent of the uneven pier spacing. */
type ShutterOpening = Pick<IndoorStall, "z" | "width">;

export type StallPhase = "closed" | "arriving" | "opening" | "trading" | "packing" | "closing" | "leaving";
export const STALL_SHUTTER_TOP = 2.69;
const PARKED_MARKET_COLLIDER = rect(1e6, 1e6, 0, 0);
const marketCollisionKinds = new WeakMap<Solid, "shutter" | "stock">();
export function reserveBinhTayCollider(kind: "shutter" | "stock"): Solid {
  const solid = { ...PARKED_MARKET_COLLIDER };
  marketCollisionKinds.set(solid, kind);
  return solid;
}
/** A reserved, not yet active collision entry occupies no physical map space. */
export function parkedBinhTayColliderKind(solid: Solid) {
  const p = PARKED_MARKET_COLLIDER;
  if (solid.x0 === p.x0 && solid.x1 === p.x1 && solid.z0 === p.z0 && solid.z1 === p.z1) {
    return marketCollisionKinds.get(solid);
  }
}
const OPEN_LEAF = .17;
const OPEN_DURATION = 3 / 60;
const CLOSE_DURATION = 3 / 60;
const normalize = (hour: number) => ((hour % 24) + 24) % 24;
const smooth = (q: number) => q * q * (3 - 2 * q);

export function makeIndoorStall(id: string, category: IndoorStallCategory, index: number,
  facing: number, x: number, z: number, width: number): IndoorStall {
  const staggering = (index * 13 + (facing > 0 ? 5 : 21) + (category === "wholesale" ? 11 : 0)) % 37;
  const opens = (6 * 60 + 8 + staggering) / 60;
  const closes = (17 * 60 + 12 + (index * 17 + staggering) % 58) / 60;
  return {
    id, category, merchantId: category === "backstock" ? null : `binh-tay-merchant-${id}`,
    opens, closes, x, z, facing, width,
    buyer: { x: x + facing * 1.18, z },
    merchant: { x: x - facing * 1.45, z: z + width * .37 },
  };
}

/** Pure clock reconstruction: loading at a new hour doesn't need to replay any transitions. */
export function indoorStallAt(stall: IndoorStall, hour: number) {
  const t = normalize(hour);
  const { opens, closes } = stall;
  if (t < opens - .13 || t >= closes + CLOSE_DURATION + .10) return { phase: "closed" as StallPhase, shutter: 1 };
  if (t < opens) return { phase: "arriving" as StallPhase, shutter: 1 };
  if (t < opens + OPEN_DURATION) return { phase: "opening" as StallPhase, shutter: 1 - smooth((t - opens) / OPEN_DURATION) };
  if (t < closes - .18) return { phase: "trading" as StallPhase, shutter: 0 };
  if (t < closes) return { phase: "packing" as StallPhase, shutter: 0 };
  if (t < closes + CLOSE_DURATION) return { phase: "closing" as StallPhase, shutter: smooth((t - closes) / CLOSE_DURATION) };
  return { phase: "leaving" as StallPhase, shutter: 1 };
}

/** Keep the way out clear for someone already inside, including on save/load. */
export function playerNeedsShutterClear(stall: IndoorStall, px: number, pz: number, opening: ShutterOpening = stall) {
  const signed = (px - stall.x) * stall.facing;
  return signed > -2.48 && signed < .36 && Math.abs(pz - opening.z) <= opening.width / 2 + .22;
}

export function makeIndoorStallRuntime(root: T.Group, solids: Solid[], floor: number, materials: readonly (T.Material & { color: T.Color })[]) {
  const shutters = new T.Group();
  shutters.name = "BinhTay-annex-rolling-stall-doors";
  root.add(shutters);
  const finish = rollingShutterFinish();
  const entries: {
    stall: IndoorStall; opening: ShutterOpening; leaf: T.Mesh; setDrop: (value: number) => void;
    collider: Solid; closed: Solid; last: number;
  }[] = [];
  const parked = PARKED_MARKET_COLLIDER;
  const leafHeight = STALL_SHUTTER_TOP - floor - .035;
  function update(hour: number, px: number, pz: number) {
    for (const item of entries) {
      const { stall, collider, closed, leaf } = item;
      const s = indoorStallAt(stall, hour);
      const liftForExit = playerNeedsShutterClear(stall, px, pz, item.opening);
      const q = liftForExit ? 0 : s.shutter;
      if (leaf.userData.phase !== s.phase) leaf.userData.phase = s.phase;
      const quantized = Math.round(q * 80) / 80;
      if (item.last === quantized) continue;
      item.last = quantized;
      const rolled = OPEN_LEAF + (leafHeight - OPEN_LEAF) * quantized;
      item.setDrop(rolled);
      Object.assign(collider, STALL_SHUTTER_TOP - rolled - floor < 1.86 ? closed : parked);
    }
  }
  function register(stall: IndoorStall, index: number, opening: ShutterOpening = stall) {
    // One shared opaque material per finish, no extra light or shadow passes.
    const { mesh: leaf, setDrop } = makeRollingShutter(opening.width, leafHeight,
      materials[index % materials.length].color, finish, index + stall.facing*11);
    leaf.name = `BinhTay-stall-shutter-${stall.id}`;
    leaf.userData.stallId = stall.id;
    leaf.position.set(stall.x, STALL_SHUTTER_TOP, opening.z);
    leaf.rotation.y = stall.facing * Math.PI / 2;
    shutters.add(leaf);
    // The engine shallow-copies solids on startup, so mutate this object in place.
    const collider = reserveBinhTayCollider("shutter");
    solids.push(collider);
    entries.push({ stall, opening, leaf, setDrop, collider, closed: rect(stall.x, opening.z, .105, opening.width), last: NaN });
  }
  return { register, update, stalls: () => entries.map(item => item.stall) };
}
