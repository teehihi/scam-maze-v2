import * as T from "three";
import { CURB_HEIGHT, rect, type Solid } from "../simulation/boarding";
import { batch, box, canvasTexture, label, material, plane, random, rod } from "../simulation/scene-kit";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";
import { buildFishSortingBench, FISH_SORT_BENCH } from "./binhTayFishBench";
import { buildBinhTayLiveFishTank, LIVE_FISH_TUB } from "./binhTayLiveFish";
import { buildWeighingBasket, dressFishCounter, FISH_COUNTER as COUNTER } from "./binhTayFishDisplay";
import { BINH_TAY_FRESH_BAYS, fishShiftOpen, type VendorSlot } from "./binhTayVendorLayout";
import type { WorldStreamer } from "./WorldStreamer";

// The main hall already has an open bay beside its northwest wall. Use that
// actual floor, never opt the separate road/annex review layout into gameplay.
export const BINH_TAY_WORKING_HALL_OFFSET = {
  x: -15.6, y: CURB_HEIGHT - BINH_TAY_ANNEX_DATUM, z: -64.8,
} as const;
const WET_BAY = BINH_TAY_FRESH_BAYS[1];
const DIAL_Z = COUNTER.z - WET_BAY.d * .45;
// The dial sits in its own end-table so the weigher can work beside it.
const TUB_NEST_X = .36;
const SCALE_STAND = { x: COUNTER.x - .23, z: DIAL_Z, w: .62, d: .48 };
const slots: VendorSlot[] = [
  { kind: "dial-scale", x: COUNTER.x - .14, z: DIAL_Z, y: WET_BAY.top, yaw: -Math.PI / 2, size: .93 },
  { kind: "insulated-box", x: COUNTER.x + .62, z: COUNTER.z + .50, y: BINH_TAY_ANNEX_DATUM, yaw: .1, size: 1.12 },
  { kind: "market-crate", x: COUNTER.x + .60, z: COUNTER.z + .91, y: BINH_TAY_ANNEX_DATUM, yaw: -.05, size: .99 },
];
export const BINH_TAY_WORKING_HALL_SOLIDS = [
  ...[FISH_SORT_BENCH, {...LIVE_FISH_TUB, x:LIVE_FISH_TUB.x+TUB_NEST_X}, COUNTER, SCALE_STAND]
    .map(({x,z,w,d}) => rect(x + BINH_TAY_WORKING_HALL_OFFSET.x, z + BINH_TAY_WORKING_HALL_OFFSET.z, w, d)),
  ...slots.slice(1).map(s => rect(s.x + BINH_TAY_WORKING_HALL_OFFSET.x, s.z + BINH_TAY_WORKING_HALL_OFFSET.z, .48, .34)),
];

export function mountBinhTayWorkingHall(parent: T.Group, solids: Solid[], streamer: WorldStreamer) {
  const offset = BINH_TAY_WORKING_HALL_OFFSET;
  const workspace = new T.Group();
  workspace.name = "BinhTay-working-fish-bay";
  workspace.position.set(offset.x, offset.y, offset.z);
  workspace.visible = false;
  workspace.userData.binhTayMutable = true; // Preserve its culling and translated IK space.
  parent.add(workspace);
  solids.push(...BINH_TAY_WORKING_HALL_SOLIDS);
  const live = buildBinhTayLiveFishTank();
  live.root.position.x += TUB_NEST_X;
  const sortingCatch = new T.Group();
  sortingCatch.visible = false;
  workspace.add(buildFishSortingBench(sortingCatch), live.root);
  const updateDisplay = dressFishCounter(workspace);
  const fixtures = new T.Group();
  workspace.add(fixtures);

  const frame = material(0x706e64, .83, .16);
  const stainless = material(0x9da7a6, .48, .42);
  stainless.map = canvasTexture(128, 256, ctx => {
    const rand = random(16);
    const sheen = ctx.createLinearGradient(0,0,128,192);
    for (const [k, tint] of ["#aab4b5","#f6f5ea","#c9cecc","#fffdf2","#cdd0c9"].entries()) {
      sheen.addColorStop(k / 4, tint);
    }
    ctx.fillStyle = sheen;
    ctx.fillRect(0,0,128,256);
    for (let i = 0; i < 360; ++i) {
      ctx.fillStyle = i % 2 ? "rgba(55,63,62,.13)" : "rgba(255,255,252,.27)";
      ctx.fillRect(rand() * 128,rand() * 256,.7,rand() * 37);
    }
  });

  const ground = BINH_TAY_ANNEX_DATUM;
  for (const table of [COUNTER, SCALE_STAND]) {
    box(fixtures, [table.x, WET_BAY.top - .027, table.z], [table.w, .054, table.d], stainless);
    for (const sign of [-1, 1]) for (const side of [-1, 1]) {
      box(fixtures, [table.x + sign * (table.w / 2 - .07), (WET_BAY.top + ground - .054) / 2, table.z + side * (table.d / 2 - .07)],
        [.047, WET_BAY.top - ground - .054, .047], frame);
    }
  }
  // Fix the enamel plate to the stall, inside the table footprint. No
  // suspension from empty space; the low brace keeps the counter legs rigid.
  for (const side of [-1, 1]) {
    const x = COUNTER.x + side * .39;
    rod(fixtures, [x, ground + .14, COUNTER.z - 1.11], [x, ground + .14, COUNTER.z + 1.11], .016, frame);
    const z = COUNTER.z + side * .69;
    rod(fixtures, [COUNTER.x - .404, WET_BAY.top, z], [COUNTER.x - .404, 2.146, z], .017, frame);
  }
  box(fixtures, [COUNTER.x - .419, 1.94, COUNTER.z], [.025, .383, 1.46], frame);
  const sign = label(512, 128, ctx => {
    ctx.fillStyle = "#284b49"; ctx.fillRect(0,0,512,128);
    ctx.strokeStyle = "#c7bea3"; ctx.lineWidth = 2; ctx.strokeRect(7,7,498,114);
    ctx.fillStyle = "#f2e9d1"; ctx.textAlign = "center";
    ctx.font = "bold 57px sans-serif"; ctx.fillText("CÁ TƯƠI",256,84);
  });
  for (const side of [-1, 1]) {
    plane(fixtures, [COUNTER.x - .419 + side * .014, 1.94, COUNTER.z], [1.44,.36], sign, side * Math.PI / 2);
  }
  batch(fixtures);

  let tickWorkers: ((hour: number, time: number, x: number, z: number) => void) | undefined;
  // Independent downloads: a missing small decor kit cannot veto both sellers.
  streamer.register({
    id: "binh-tay-working-fish-bay", name: "", district: "",
    cx: COUNTER.x + offset.x, cz: COUNTER.z + offset.z, near: workspace, nearDist: 32, lodDist: 0,
    hydrate: async signal => {
      const { loadBinhTayFishWorker } = await import("./binhTayFishWorker");
      tickWorkers = await loadBinhTayFishWorker(workspace, signal);
      if (!signal.aborted && !tickWorkers) throw new Error("Bình Tây vendor rigs could not be mounted");
    },
  });
  const detail = new T.Group();
  // This holder's children remain in the same local space but the streamer can
  // independently reserve a load slot for it.
  detail.name = "BinhTay-working-fish-stock";
  detail.visible = false;
  const kit = new T.Group();
  detail.add(kit);
  detail.position.copy(workspace.position);
  detail.userData.binhTayMutable = true;
  parent.add(detail);
  streamer.register({
    id: "binh-tay-working-fish-stock", name: "", district: "",
    cx: COUNTER.x + offset.x, cz: COUNTER.z + offset.z, near: detail, nearDist: 32, lodDist: 0,
    hydrate: async signal => {
      const { mountBinhTayVendorKit } = await import("./binhTayVendorKit");
      await mountBinhTayVendorKit(kit, signal, slots);
      if (signal.aborted) return;
      const dial = slots[0], basket = buildWeighingBasket();
      // Top of the shipped dial-scale pan in annex-vendor-kit.glb, in metres.
      basket.position.set(dial.x, dial.y + .238 * dial.size, dial.z);
      kit.add(basket);
    },
  });
  updateDisplay(0);
  live.update(0, 0, 0, 0);
  return (hour: number, time: number, x: number, z: number) => {
    kit.visible = fishShiftOpen(hour);
    if (!workspace.visible) return;
    updateDisplay(hour);
    sortingCatch.visible = fishShiftOpen(hour);
    live.update(hour, time, x - offset.x - TUB_NEST_X, z - offset.z);
    tickWorkers?.(hour, time, x - offset.x, z - offset.z);
  };
}
