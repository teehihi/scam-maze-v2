import * as T from "three";
import { CURB_HEIGHT, rect, type Solid } from "../simulation/boarding";
import { box, label, material, plane } from "../simulation/scene-kit";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";
import { buildFishSortingBench, FISH_SORT_BENCH } from "./binhTayFishBench";
import { buildBinhTayLiveFishTank, LIVE_FISH_TUB } from "./binhTayLiveFish";
import { BINH_TAY_FRESH_BAYS, BINH_TAY_FRESH_BENCH_X, type VendorSlot } from "./binhTayVendorLayout";
import type { WorldStreamer } from "./WorldStreamer";

// The main hall already has an open bay beside its northwest wall. Use that
// actual floor, never opt the separate road/annex review layout into gameplay.
export const BINH_TAY_WORKING_HALL_OFFSET = {
  x: -15.6, y: CURB_HEIGHT - BINH_TAY_ANNEX_DATUM, z: -64.8,
} as const;
const WET_BAY = BINH_TAY_FRESH_BAYS[1];
const COUNTER = { x: BINH_TAY_FRESH_BENCH_X, z: WET_BAY.z + .53, w: .92, d: 2.38 };
const DIAL_Z = COUNTER.z - WET_BAY.d * .45;
// The dial sits in its own end-table so the weigher can work beside it.
const TUB_NEST_X = .36;
const SCALE_STAND = { x: COUNTER.x - .23, z: DIAL_Z, w: .62, d: .48 };
const slots: VendorSlot[] = [
  { kind: "dial-scale", x: COUNTER.x - .27, z: DIAL_Z, y: WET_BAY.top, yaw: -Math.PI / 2, size: .93 },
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
  workspace.add(buildFishSortingBench(), live.root);

  const frame = material(0x706e64, .83, .16);
  const stainless = material(0x88928d, .60, .30);
  const cold = material(0x899d9e, .69, .17);
  const ground = BINH_TAY_ANNEX_DATUM;
  for (const table of [COUNTER, SCALE_STAND]) {
    box(workspace, [table.x, WET_BAY.top - .027, table.z], [table.w, .054, table.d], stainless);
    for (const sign of [-1, 1]) for (const side of [-1, 1]) {
      box(workspace, [table.x + sign * (table.w / 2 - .07), (WET_BAY.top + ground) / 2, table.z + side * (table.d / 2 - .07)],
        [.055, WET_BAY.top - ground, .055], frame);
    }
  }
  // Light rim and mixed ice provide a fish display, not an abstract plain desk.
  for (const za of [-.63, .30, .73]) {
    const tz = COUNTER.z + za;
    box(workspace, [COUNTER.x, WET_BAY.top + .016, tz], [.66, .032, .42], stainless);
    for (const side of [-1, 1]) {
      box(workspace, [COUNTER.x + side * .323, WET_BAY.top + .052, tz], [.012, .053, .42], cold);
      box(workspace, [COUNTER.x, WET_BAY.top + .052, tz + side * .201], [.65, .053, .012], cold);
    }
    const fish = new T.Mesh(new T.SphereGeometry(1, 7, 5), material(0xa0a392, .73, .12));
    fish.scale.set(.192, .034, .077);
    for (const j of [-1, 0, 1]) {
      const body = fish.clone();
      body.position.set(COUNTER.x + j * .075, WET_BAY.top + .045 + Math.abs(j) * .009, tz + j * .106);
      body.rotation.y = .27 - j * .35 + za * .44;
      body.receiveShadow = true;
      workspace.add(body);
    }
  }

  const sign = label(360, 100, ctx => {
    ctx.fillStyle = "#284b49"; ctx.fillRect(0,0,360,100);
    ctx.fillStyle = "#f2e9d1"; ctx.textAlign = "center";
    ctx.font = "bold 42px sans-serif"; ctx.fillText("CÁ TƯƠI",180,65);
  });
  plane(workspace, [COUNTER.x - .48, 1.94, COUNTER.z], [1.30, .36], sign).rotation.y = -Math.PI / 2;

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
  detail.position.copy(workspace.position);
  detail.userData.binhTayMutable = true;
  parent.add(detail);
  streamer.register({
    id: "binh-tay-working-fish-stock", name: "", district: "",
    cx: COUNTER.x + offset.x, cz: COUNTER.z + offset.z, near: detail, nearDist: 35, lodDist: 0,
    hydrate: async signal => {
      const { mountBinhTayVendorKit } = await import("./binhTayVendorKit");
      await mountBinhTayVendorKit(detail, signal, slots);
    },
  });
  live.update(0, 0, 0, 0);
  return (hour: number, time: number, x: number, z: number) => {
    if (!workspace.visible) return;
    live.update(hour, time, x - offset.x, z - offset.z);
    tickWorkers?.(hour, time, x - offset.x, z - offset.z);
  };
}
