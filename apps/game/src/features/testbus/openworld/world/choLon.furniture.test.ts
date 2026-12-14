import { CART_CROSSING_X, MARKET_GUIDE_LENGTH, marketGuidePoint } from "../simulation/marketGuide";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { BINH_TAY_TRADING_BAYS } from "./binhTayTrading";
import { installBinhTayShutters } from "./binhTayRealProps";
import { pooledLightViewWeight } from "./AtmosphereSystem";
import { BINH_TAY_WEST_RIG, BINH_TAY_WEST_LIGHT_SPECS } from "./binhTayWestInfrastructure";
import { binhTayAisleTint } from "./binhTayAisleLight";
import { BINH_TAY_FACING, BINH_TAY_FACING_EDGE } from "./binhTayFacingAisle";
import { BINH_TAY_REAR_BYPASS_X } from "../../../citymap/cityBinhTayRearAisle";
import { approvedBinhTayLayout, BINH_TAY_ANNEX_DATUM, binhTaySurfacePlan, binhTayAnnexWalkY, BINH_TAY_INFILL, BINH_TAY_NEW_COURT, BINH_TAY_ANNEX_EAST_PASSAGE, BINH_TAY_SOUTH_HALL_ENTRY, BINH_TAY_TON_THAT_TUNG_ENTRY } from "./binhTayExpansionPlan";
import { binhTayWestGalleryX } from "./binhTaySite";
import { describe, expect, it, vi, beforeEach } from "vitest";
import * as T from "three";
import { CURB_HEIGHT, rect } from "../simulation/boarding";
import { BINH_TAY_WORKING_HALL_SOLIDS } from "./binhTayWorkingHall";
import { LIVE_FISH_TUB } from "./binhTayLiveFish";
import { buildChoLon } from "./choLon";
import { BINH_TAY, BINH_TAY_STALLS } from "./binhTayMarket";
import { marketFixtureSolid, planBinhTayInterior } from "./binhTayInteriorFixtures";
import { isWithinOpenWorld } from "./openWorldBounds";
import type { StreamChunk } from "./WorldStreamer";
import { BINH_TAY_APPROACH_PROPS, routePropFootprint } from "./saigonNeighborhoodProps";
import { ROUTE_MARKET_CARGO_BIKE, ROUTE_MARKET_CYCLO } from "./saigonRouteProps";

/**
 * The market's furniture is real GLB geometry, not primitives.
 *
 * What this file *can* prove in Node: that `choLon.ts` asks the furniture system for the real
 * models by name, that it degrades to procedural geometry when they are absent, and that every
 * placement carries a collider sized from the model's true footprint.
 *
 * What it *cannot* prove: what the models look like. `GLTFLoader.parseAsync` does not complete
 * under jsdom (three needs fetch/Blob plumbing this environment lacks), so no renderer here has
 * ever drawn a GLB. Appearance is judged in the browser. This test guards the wiring, not the art.
 */

// jsdom gives an <canvas> with no 2D context, and `scene-kit` draws textures with one (a radial
// gradient for the contact shadow). The block under test builds no textures of its own; it only
// borrows that shadow decal. Stubbing the context here keeps the production path untouched and
// keeps this suite about geometry.
const noop = () => undefined;
const stubContext = () =>
  ({
    canvas: { width: 96, height: 96 },
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    shadowBlur: 0,
    shadowColor: "",
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createPattern: () => null,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    bezierCurveTo: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    drawImage: noop,
    putImageData: noop,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
      width: w,
      height: h,
    }),
    fillText: noop,
    strokeText: noop,
    measureText: () => ({ width: 0 }),
  }) as unknown as CanvasRenderingContext2D;

if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
    return kind === "2d" ? stubContext() : null;
  } as unknown as HTMLCanvasElement["getContext"];
}

const has = new Map<string, boolean>();
const sizes = new Map<string, T.Vector3>();

vi.mock("../../../khupho/world/streetFurniture", async () => {
  const actual = await vi.importActual<typeof import("../../../khupho/world/streetFurniture")>(
    "../../../khupho/world/streetFurniture",
  );
  return {
    ...actual,
    hasProp: (kind: string) => has.get(kind) ?? false,
    propSize: (kind: string) => sizes.get(kind) ?? null,
    queueWorldProp: vi.fn(),
  };
});

/** The market needs a streamer, a solid list and a light list; none of them matter to furniture. */
function run(root: T.Group, showExpansion = false, liveRoute = false) {
  const chunks: StreamChunk[] = [];
  const streamer = { register: (chunk: StreamChunk) => chunks.push(chunk) };
  const handles = buildChoLon(
    root,
    streamer as unknown as Parameters<typeof buildChoLon>[1],
    [],
    [],
    undefined,
    undefined,
    showExpansion,
    liveRoute,
    liveRoute,
  );
  return { handles, chunks };
}

describe("Chợ Lớn furniture is made of real models", () => {
  beforeEach(() => {
    has.clear();
    sizes.clear();
  });

  it("queues the real low stool for every customer seat", async () => {
    has.set("stool-low", true);
    sizes.set("stool-low", new T.Vector3(0.34, 0.27, 0.34));
    const { queueWorldProp } = await import("../../../khupho/world/streetFurniture");

    const root = new T.Group();
    run(root);

    const calls = (queueWorldProp as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    const stools = calls.filter((c) => c[0] === "stool-low");
    expect(stools.length).toBeGreaterThan(8);
    // The model's own 0.27 m seat height is what the queue is told; no guessed scaling.
    for (const c of stools) expect(c[5]).toBe(1);
  });

  it("queues a real motorcycle where the scooter is parked", async () => {
    has.set("bike-pcx", true);
    sizes.set("bike-pcx", new T.Vector3(0.74, 1.1, 1.94));
    const { queueWorldProp } = await import("../../../khupho/world/streetFurniture");

    run(new T.Group());

    const calls = (queueWorldProp as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.some((c) => c[0] === "bike-pcx")).toBe(true);
  });

  it("still furnishes the market when no model loaded", async () => {
    const { queueWorldProp } = await import("../../../khupho/world/streetFurniture");

    const root = new T.Group();
    run(root);

    // A failed download must not empty the market: primitives stand in, and there are plenty.
    const calls = (queueWorldProp as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.filter((c) => c[0] === "stool-low").length).toBe(0);
    let meshes = 0;
    root.traverse((o) => { if ((o as T.Mesh).isMesh) meshes++; });
    expect(meshes).toBeGreaterThan(200);
  });
});


describe("Bình Tây playable hall", () => {
  it("keeps the shell clear of the two surveyed roads and exposes real openings", () => {
    const root = new T.Group();
    const { handles } = run(root);
    const hall = root.getObjectByName("BinhTay-hall");
    expect(hall).toBeDefined();
    const bounds = new T.Box3().setFromObject(hall!);
    const westAlleyEastEdge = BINH_TAY_REAR_BYPASS_X + 3.163 / 2;
    const northAlleySouthEdge = -104.068 - 3.163 / 2;
    expect(bounds.min.x).toBeGreaterThan(westAlleyEastEdge + 0.5);
    expect(bounds.max.x).toBeLessThan(-18.5);
    expect(bounds.max.z).toBeLessThan(northAlleySouthEdge - 0.5);
    const free = (x: number, z: number) => isWithinOpenWorld(x, z) && !handles.solids.some(b =>
      x > b.x0 - 0.26 && x < b.x1 + 0.26 && z > b.z0 - 0.26 && z < b.z1 + 0.26);
    for (const gate of [BINH_TAY.entry, ...BINH_TAY.sideEntrances]) {
      // Across the façade and down the entrance, not merely a point outside a decorative door.
      for (let x = -17.0; x >= -27.7; x -= 0.05) expect(free(x, gate), `x=${x}, z=${gate}`).toBe(true);
    }
    // A clear route continues alongside the protected memorial into the open court.
    for (let z = -135.9; z <= -128.70; z += 0.05) expect(free(-28.2, z)).toBe(true);
    expect(free((BINH_TAY.court.x0 + BINH_TAY.court.x1) / 2, -132)).toBe(false);
    expect(free(-34, -132)).toBe(true);
    expect(free(BINH_TAY.x0 + .22, -128)).toBe(false);
  });

  it("registers the new cart as one floor obstacle, with the neighboring paths staying open", () => {
    const root = new T.Group();
    const { handles } = run(root);
    const visual = root.getObjectByName("BinhTay-service-end")!;
    expect(visual.children).toHaveLength(4);
    expect(visual.children.some((mesh) => mesh.castShadow)).toBe(false);
    const blocked = (x: number, z: number) => handles.solids.some(b =>
      x > b.x0 - .26 && x < b.x1 + .26 && z > b.z0 - .26 && z < b.z1 + .26);
    expect(blocked(-34.8, -108.7)).toBe(true);
    for (let x = -37.35; x <= -21.8; x += .11) expect(blocked(x, -110.1), `x=${x}`).toBe(false);
    for (let z = -113.2; z <= -108.4; z += .11) expect(blocked(-32.82, z), `z=${z}`).toBe(false);
  });

  it("does not register the overlapping expansion in normal play", () => {
    const { chunks } = run(new T.Group());
    expect(chunks.some(c => c.id === "binh-tay-expansion")).toBe(false);
  });

  it("has a walk-through side entrance on Tôn Thất Tùng and a connection into the old hall", () => {
    const world = new T.Group();
    const { handles, chunks } = run(world, true);
    const annex = chunks.find(c=>c.id==="binh-tay-expansion")!;
    expect(annex.near.visible).toBe(false);
    const wings = annex.near.getObjectByName("BinhTay-market-expansion-wings")!;
    const bounds = new T.Box3().setFromObject(wings);
    expect(bounds.max.z).toBeLessThan(-34.2014); // clear of surveyed sidewalk + road-mouth band
    expect(bounds.min.z).toBeGreaterThan(-167.8883);
    expect(bounds.min.x).toBeGreaterThan(-78.35);
    const blocked = (x:number,z:number) => handles.solids.some(r =>
      x > r.x0-.26 && x < r.x1+.26 && z > r.z0-.26 && z < r.z1+.26);
    const a=BINH_TAY_TON_THAT_TUNG_ENTRY.x, b=BINH_TAY_SOUTH_HALL_ENTRY.x;
    const points = [[a,-34.41],[a,-102],[b,-104],[b,-110.75]];
    for(let i=1;i<points.length;i++) {
      const [x0,z0]=points[i-1], [x1,z1]=points[i];
      const samples=Math.ceil(Math.hypot(x1-x0,z1-z0)/.15);
      for(let j=0;j<=samples;j++) {
        const t=j/samples, x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
        expect(blocked(x,z),`walkable from the side street at ${x}, ${z}`).toBe(false);
      }
    }
    expect(blocked(a+4.5,-37.25)).toBe(true); // wall beside the door remains solid
    expect(blocked(b+2.6,BINH_TAY.z1-.18)).toBe(true); // original hall is not missing a wall
  });

  it("retains the story checkpoint, receipt and both transit stops", () => {
    const { handles } = run(new T.Group());
    expect(handles.cobaStall.x).toBeCloseTo(-19.45, 6);
    expect(handles.cobaStall).toMatchObject({ z: -130, yaw: -Math.PI / 2 });
    expect(handles.receiptNail.x).toBeCloseTo(-21.22, 6);
    expect(handles.receiptNail.y).toBe(1.6);
    expect(handles.receiptNail.z).toBeCloseTo(-128.72, 6);
    expect(handles.busStops.map(stop => stop.z)).toEqual([-126.5, 9.4]);
    expect(handles.solids.some(b => handles.cobaStall.x >= b.x0 && handles.cobaStall.x <= b.x1 && -130 >= b.z0 && -130 <= b.z1)).toBe(false);
  });

  it("keeps wholesale stock behind the real counters with matching collision footprints", () => {
    const { handles } = run(new T.Group());
    const { fixtures, jars } = planBinhTayInterior(BINH_TAY_STALLS);
    const shelves = fixtures.filter(f => f.model === "stock-shelf");
    const counters = fixtures.filter(f => f.model === "display-case");
    expect(shelves).toHaveLength(4);
    expect(counters).toHaveLength(2);
    expect(jars.length).toBeGreaterThan(30);
    for (const f of [...shelves, ...fixtures.filter(f => f.model === "sack" && f.solid)]) {
      const bounds = marketFixtureSolid(f)!;
      expect(bounds).toBeDefined();
      expect(handles.solids).toContainEqual(bounds);
    }
    for (const jar of jars) {
      expect(counters.some(c => Math.abs(c.x - jar.x) + jar.radius < c.depth / 2
        && Math.abs(c.z - jar.z) + jar.radius < c.width / 2
        && jar.y >= c.y + c.height! * 0.76 && jar.y <= c.y + c.height!)).toBe(true);
    }
    for (const f of fixtures.filter(f => f.model === "wall-fan")) {
      expect(f.y - f.height! / 2).toBeGreaterThan(2.5);
      expect(marketFixtureSolid(f)).toBeUndefined();
    }
  });

  it("places two supplied vegetable arrangements and one rack outside the entrance lanes",()=>{
    const { handles }=run(new T.Group());
    const { fixtures }=planBinhTayInterior(BINH_TAY_STALLS);
    const stalls=fixtures.filter(f=>f.model==="rau-a"||f.model==="rau-b");
    expect(stalls.map(f=>f.model)).toEqual(["rau-a","rau-b"]);
    for(const f of stalls){
      expect(f.width).toBeLessThan(2.55);
      expect(f.depth).toBeLessThan(1.50);
      expect(f.height).toBeCloseTo(.64);
    }
    const thuanPhat=BINH_TAY_STALLS.find(s=>s.id==="B5")!;
    expect(stalls[1].yaw-thuanPhat.yaw).toBeCloseTo(Math.PI);
    const meat=fixtures.find(f=>f.model==="meat")!;
    expect(meat.height).toBeCloseTo(1.92);
    expect(meat.depth).toBeLessThan(1.50);
    const rack=fixtures.find(f=>f.model==="clothes-rack")!;
    expect(handles.solids).toContainEqual(marketFixtureSolid(rack));
    expect(BINH_TAY.sideEntrances.every(z=>Math.abs(rack.z-z)>rack.width/2+.26)).toBe(true);
  });

  it("stocks Thuận Phát behind the red aisle rather than narrowing the passage",()=>{
    const { handles }=run(new T.Group());
    const { fixtures }=planBinhTayInterior(BINH_TAY_STALLS);
    const extras=fixtures.filter(f=>f.model==="produce-crate-stall"||f.model==="foam-spring-onions");
    expect(extras).toHaveLength(3);
    for(const prop of extras){
      const solid=marketFixtureSolid(prop)!;
      expect(solid.x1).toBeLessThan(BINH_TAY_FACING.back+.02);
      expect(solid.x0).toBeGreaterThan(BINH_TAY_FACING.front);
      expect(handles.solids).toContainEqual(solid);
    }
  });

  it("leaves a continuous two-way aisle and does not block either cross passage", () => {
    const { handles } = run(new T.Group());
    const c = .36;
    const walk = (x: number, z: number) => expect(handles.solids.some(box =>
      x+c>box.x0 && x-c<box.x1 && z+c>box.z0 && z-c<box.z1), `collider at ${x.toFixed(2)},${z.toFixed(2)}`).toBe(false);
    expect(BINH_TAY_FACING_EDGE - BINH_TAY_FACING.leftStockEdge).toBeGreaterThan(2.45);
    for(let z=-113.1;z>=-126.76;z-=.15){
      walk(BINH_TAY_FACING.pathX-.39,z);
      walk(BINH_TAY_FACING.pathX+.39,z);
    }
    for(let x=BINH_TAY_FACING.pathX; x< -20.2; x+=.2)walk(x,-113.02);
    for(let x=BINH_TAY_FACING.pathX; x < -31.55; x+=.2)walk(x,-126.74);
  });
  it("anchors the live tub outside the through aisle and only in the review market",()=>{
    const reviewed=run(new T.Group(),true), defaultMarket=run(new T.Group(),false);
    const {x,z,w,d}=LIVE_FISH_TUB;
    const bounds=rect(x,z,w,d);
    expect(reviewed.handles.solids).toContainEqual(bounds);
    expect(defaultMarket.handles.solids).not.toContainEqual(bounds);
    expect(bounds.x0).toBeGreaterThan(-34);
    const crossing=reviewed.handles.solids.some(r=>
      r.x0< -35.75+.34 && r.x1> -35.75-.34 && r.z0<z+.34 && r.z1>z-.34);
    expect(crossing).toBe(false);
  });
  it("keeps paired annex market fronts, a raised roof and a signed path to the actual hall", () => {
    const root = new T.Group();
    const { chunks, handles } = run(root, true);
    const expansion = chunks.find(c => c.id === "binh-tay-expansion")!.near;
    const signs = expansion.getObjectByName("BinhTay-expansion-wayfinding")!;
    expect(signs.children).toHaveLength(3); // two entry signs and one batched 52-shop atlas
    const boards = signs.getObjectByName("BinhTay-annex-shopboards")!;
    expect(boards.children).toHaveLength(1);
    expect((boards.children[0] as T.Mesh).geometry.index!.count).toBe((24 + 8 + 5 + 6 + 3 + 6) * 6);
    expect(signs.getObjectByName("BinhTay-TonThatTung-side-door-sign")).toBeTruthy();
    expect(signs.getObjectByName("BinhTay-original-hall-wayfinding")).toBeTruthy();
    expect(new T.Box3().setFromObject(expansion).max.y).toBeGreaterThan(7.75);
    expect(expansion.getObjectsByProperty("isLight", true)).toHaveLength(0);
    expect(handles.root.getObjectByName("BinhTay-facing-aisle-structure")).toBeTruthy();
    expect(handles.root.getObjectByName("BinhTay-facing-stock-C12")).toBeTruthy();
    expect(handles.root.getObjectByName("BinhTay-trading-stock-9")).toBeTruthy();
  });

  it("builds seven roofed infill footprints and keeps both courts open to the sky", () => {
    const {chunks,handles}=run(new T.Group(),true);
    const expansion=chunks.find(c=>c.id==="binh-tay-expansion")!.near;
    const wings=expansion.getObjectByName("BinhTay-market-expansion-wings")!;
    expect(wings.getObjectByName("BinhTay-infill-stock")?.children).toHaveLength(3);
    expansion.updateMatrixWorld(true);
    handles.root.updateMatrixWorld(true);
    const fromAbove=(x:number,z:number,r:T.Object3D)=>
      new T.Raycaster(new T.Vector3(x,30,z),new T.Vector3(0,-1,0),0,26.4).intersectObject(r,true);
    for(const area of Object.values(BINH_TAY_INFILL)) {
      expect(fromAbove((area.x0+area.x1)/2,(area.z0+area.z1)/2,wings).length).toBeGreaterThan(0);
    }
    for(const c of [BINH_TAY_NEW_COURT,BINH_TAY.court])
      expect(fromAbove((c.x0+c.x1)/2,(c.z0+c.z1)/2,wings)).toHaveLength(0);
    expect(fromAbove(-34,-132,handles.root)).toHaveLength(0);
    const z=(BINH_TAY_ANNEX_EAST_PASSAGE.z0+BINH_TAY_ANNEX_EAST_PASSAGE.z1)/2;
    for(let x=-46.25;x<=-43;x+=.15) expect(handles.solids.some(b=>
      x>b.x0-.28 && x<b.x1+.28 && z>b.z0-.28 && z<b.z1+.28)).toBe(false);
  });

  it("renders jointed stone above generic sidewalk without repainting the surveyed street", () => {
    const {chunks,handles}=run(new T.Group(),true);
    const annex=chunks.find(c=>c.id==="binh-tay-expansion")!;
    const court=annex.near.getObjectByName("BinhTay-annex-court-pavers") as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    expect(court.material.side).toBe(T.DoubleSide);
    expect(court.material.isMeshStandardMaterial).toBe(true);
    expect(court.userData.keepDraftNative).toBe(true);
    expect(court.material.userData.saigonGround).toBe(true);
    expect(annex.near.getObjectByName("BinhTay-annex-terrazzo")?.userData.keepDraftNative).toBe(true);
    expect(court.material.depthTest && court.material.depthWrite).toBe(true);
    expect(court.geometry.groups).toHaveLength(0);
    const atlas=court.material.map as T.DataTexture;
    expect(atlas.isDataTexture).toBe(true);
    expect(atlas.generateMipmaps).toBe(true);
    const pixels=atlas.image.data as Uint8Array;
    expect(pixels[0]).toBeLessThan(pixels[(4*128+4)*4]);
    handles.setTradingHour(12);
    const daylight=court.material.color.r;
    handles.setTradingHour(23);
    expect(court.material.color.r).toBeLessThan(daylight*.5);
    court.geometry.computeBoundingBox();
    const bounds=court.geometry.boundingBox!;
    expect(bounds.min.y).toBeCloseTo(BINH_TAY_ANNEX_DATUM);
    expect(bounds.min.z).toBeCloseTo(BINH_TAY_NEW_COURT.z0);
    expect(bounds.max.z).toBeCloseTo(BINH_TAY_NEW_COURT.z1);
    expect(bounds.min.x).toBeCloseTo(BINH_TAY_NEW_COURT.x0);
    expect(bounds.max.x).toBeCloseTo(BINH_TAY_NEW_COURT.x1);
  });

  it("uses one finished height and never overlays two market floors at the same walk point",()=>{
    const {chunks}=run(new T.Group(),true);
    const annex=chunks.find(c=>c.id==="binh-tay-expansion")!.near;
    annex.updateMatrixWorld(true);
    const cast=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,.27,z),new T.Vector3(0,-1,0),0,.28)
      .intersectObject(annex,true).filter(h=>h.object.name.startsWith("BinhTay-annex-"));
    for(const [x,z,name] of [[-52.73,-92.19,"court-pavers"],[-64.1,-57.4,"terrazzo"],[-64.32,-156.89,"terrazzo"],[-39.16,-107.57,"terrazzo"],[-45.10,-45.5,"terrazzo"],[-61.47,-34.40,"paved-walk"]] as const) {
      const hits=cast(x,z);
      expect(hits.map(h=>h.object.name), `x=${x} z=${z}`).toEqual([`BinhTay-annex-${name}`]);
      expect(hits[0].point.y).toBeCloseTo(binhTayAnnexWalkY(x,z)!,4);
    }
    expect(binhTayAnnexWalkY(-61.45,-34.34)).toBeUndefined();
    expect(binhTayAnnexWalkY(-61.45,-34.38)).toBeCloseTo(CURB_HEIGHT);
  });

  it("keeps one material per patch and the fresh tables off the through aisle",()=>{
    const surfaces=binhTaySurfacePlan(BINH_TAY);
    const at=(x:number,z:number)=>surfaces.filter(r=>r.x0<x&&r.x1>x&&r.z0<z&&r.z1>z).map(r=>r.finish);
    expect(at(-52,-92)).toEqual([1]); // new open courtyard
    expect(at(-61,-54)).toEqual([2]); // wholesale hall
    expect(at(-34,-78)).toEqual([3]); // fresh-food canopy
    expect(at(-52,-79)).toEqual([4]); // exterior apron
    expect(at(-36,-132)).toEqual([]); // original Quách Đàm court
    expect(at(-61,-34)).toEqual([]); // public road not affected
    for(const [i,a] of surfaces.entries()) for(const b of surfaces.slice(i+1))
      expect(a.x0<b.x1 && a.x1>b.x0 && a.z0<b.z1 && a.z1>b.z0).toBe(false);
    const {chunks,handles}=run(new T.Group(),true);
    const fresh=chunks.find(c=>c.id==="binh-tay-expansion")!.near.getObjectByName("BinhTay-fresh-market")!;
    expect(fresh.userData.fixtureCount).toBeGreaterThan(100);
    for(let z=-89;z<-51;z+=.2) expect(handles.solids.some(b=>
      -35.75>b.x0-.28 && -35.75<b.x1+.28 && z>b.z0-.28 && z<b.z1+.28)).toBe(false);
  });

  it("closes all 35 D/E, facing and west doors between actual jambs on the approved map", () => {
    const root = new T.Group();
    const layout = approvedBinhTayLayout(activeSaigonMap(""))!;
    const streamer = { register: noop } as unknown as Parameters<typeof buildChoLon>[1];
    const hall = buildChoLon(root, streamer, [], [], 5173, undefined, layout);
    const model = new T.Group();
    model.add(new T.Mesh(new T.BoxGeometry(1, 2, .5), new T.MeshStandardMaterial()));
    expect(installBinhTayShutters(root, model)).toBe(true);
    hall.setTradingHour(22);
    hall.updateAmbientMarket(0, 0, 0);
    root.updateMatrixWorld(true);

    // Ray tests at waist height catch an undersized curtain even if its top box
    // has the correct extents. Check the guides, seams and sheet, not metadata.
    function check(door: T.Object3D, lo: number, hi: number, face: number) {
      const bounds = new T.Box3().setFromObject(door);
      expect(bounds.min.z, door.name).toBeCloseTo(lo,4);
      expect(bounds.max.z, door.name).toBeCloseTo(hi,4);
      for (const z of [lo+.005,lo+.046,lo+.08,(lo+hi)/2,hi-.08,hi-.046,hi-.005]) {
        const ray = new T.Raycaster(new T.Vector3(door.position.x+face,1.38,z),new T.Vector3(-face,0,0));
        expect(ray.intersectObject(door,true).length, door.name).toBeGreaterThan(0);
      }
    }
    const annex = root.getObjectByName("BinhTay-annex-rolling-stall-doors")!;
    expect(annex.children).toHaveLength(24);
    for (const door of annex.children) {
      const {x,z} = door.position;
      const piers = hall.solids.filter(r => Math.abs((r.x0+r.x1)/2-x)<1e-5 && Math.abs(r.z1-r.z0-.195)<1e-5);
      const lo = Math.max(...piers.filter(r=>r.z1<z).map(r=>r.z1));
      const hi = Math.min(...piers.filter(r=>r.z0>z).map(r=>r.z0));
      check(door,lo,hi,Math.sign(door.rotation.y));
      expect(hall.solids.some(r=>Math.abs(r.x0-(x-.0525))<1e-5 &&
        Math.abs(r.z0-lo)<1e-5 && Math.abs(r.z1-hi)<1e-5),door.name).toBe(true);
    }
    const facing = root.getObjectByName("BinhTay-facing-aisle-structure")!;
    for (const {code,z} of BINH_TAY_FACING.bays) {
      const lo = z-1.4+(code === "C15" ? .12 : .0785);
      const hi = z+1.4-(code === "C12" ? .12 : .0785);
      check(root.getObjectByName("BinhTay-facing-blind-"+code)!,lo,hi,-1);
      for (const edge of [lo-.005,hi+.005]) {
        const ray = new T.Raycaster(new T.Vector3(BINH_TAY_FACING.front-.5,1.38,edge),new T.Vector3(1,0,0),0,.5);
        expect(ray.intersectObject(facing,true).length, code).toBeGreaterThan(0);
      }
    }
    const jambs = root.getObjectByName("BinhTay-end-bay-jambs") as T.InstancedMesh;
    const post = (n: number) => {
      const transform = new T.Matrix4();
      jambs.getMatrixAt(n,transform);
      return new T.Box3().setFromBufferAttribute(jambs.geometry.attributes.position as T.BufferAttribute).applyMatrix4(transform);
    };
    expect(BINH_TAY_TRADING_BAYS).toHaveLength(7);
    for (const {index} of BINH_TAY_TRADING_BAYS) {
      const offset = (6 + index)*3;
      check(root.getObjectByName("BinhTay-trading-blind-"+index)!,post(offset+1).max.z,post(offset).min.z,1);
    }
  });

  it("closes the new bays from the same clock without moving collision", () => {
    const root = new T.Group(), { handles } = run(root);
    const stock = root.getObjectByName("BinhTay-facing-stock-C12")!;
    const blind = root.getObjectByName("BinhTay-facing-blind-C12")!;
    const original = structuredClone(handles.solids);
    handles.setTradingHour(9);
    expect(stock.visible).toBe(true);
    expect(blind.scale.y).toBe(1);
    expect(blind.userData.drop).toBeCloseTo(2.66*.065);
    handles.setTradingHour(19);
    expect(stock.visible).toBe(false);
    expect(blind.userData.drop).toBeCloseTo(2.66);
    expect(handles.solids).toEqual(original);
  });

  it("mounts the distinct stock behind the shutter line and hides it on closure", () => {
    const root = new T.Group(), { handles } = run(root);
    root.updateMatrixWorld(true);
    const shoes = root.getObjectByName("BinhTay-facing-stock-C12")!;
    const preserves = root.getObjectByName("BinhTay-facing-stock-C14")!;
    const west = root.getObjectByName("BinhTay-trading-stock-9")!;
    for (const [stock, kind] of [[shoes, "shoes"], [preserves, "dry"], [west, "dry"]] as const) {
      const display = stock.getObjectByName(`BinhTay-display-${kind}`)!;
      const bounds = new T.Box3().setFromObject(display);
      expect(bounds.max.y).toBeLessThan(2.65);
      if (stock === west) expect(bounds.max.x).toBeLessThan(BINH_TAY_FACING.leftStockEdge);
      else {
        expect(bounds.min.x).toBeGreaterThan(BINH_TAY_FACING_EDGE);
        expect(bounds.max.x).toBeLessThan(BINH_TAY_FACING.back);
      }
      expect(stock.visible).toBe(true);
    }
    handles.setTradingHour(19);
    expect([shoes, preserves, west].every(stock => !stock.visible)).toBe(true);
    handles.setTradingHour(9);
    expect([shoes, preserves, west].every(stock => stock.visible)).toBe(true);
  });

  it("shares one opaque scanned material and does not split stock triangles across atlas tiles", () => {
    const root = new T.Group();
    run(root);
    const displays = ["BinhTay-facing-stock-C12","BinhTay-facing-stock-C14","BinhTay-trading-stock-9"]
      .map((name,i)=>root.getObjectByName(name)!.getObjectByName(`BinhTay-display-${i?"dry":"shoes"}`) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>);
    const { material } = displays[0];
    expect(material.transparent).toBe(false);
    expect(material.map?.colorSpace).toBe(T.SRGBColorSpace);
    expect(material.normalMap?.colorSpace).toBe(T.NoColorSpace);
    expect(material.roughnessMap).toBeTruthy();
    for (const display of displays) {
      expect(display.material).toBe(material);
      const uv=display.geometry.attributes.uv, index=display.geometry.index!;
      const tile=(n:number)=>Math.floor(uv.getX(n)*4)+4*Math.floor(uv.getY(n)*2);
      for(let i=0;i<index.count;i+=3){
        const first=tile(index.getX(i));
        if(first!==tile(index.getX(i+1))||first!==tile(index.getX(i+2)))throw new Error(`Atlas triangle crosses tile: ${i}`);
      }
    }
  });

  it("puts the west gallery infrastructure above the walkable aisle with localized baked light", () => {
    const root = new T.Group(), { handles } = run(root);
    root.updateMatrixWorld(true);
    const rig = root.getObjectByName("BinhTay-west-building-services")!;
    expect(new T.Box3().setFromObject(rig).min.y).toBeGreaterThan(2.55);
    let liveLights=0;
    rig.traverse(node=>{if(node instanceof T.Light)liveLights++;});
    expect(liveLights).toBe(0);
    const {x,z}=BINH_TAY_WEST_RIG.lamps[1];
    expect(binhTayAisleTint(x,z)[1]).toBeGreaterThan(binhTayAisleTint(x,-117.66)[1]+.07);
    expect(binhTayAisleTint(x,z)[1]).toBeGreaterThan(binhTayAisleTint(binhTayWestGalleryX(-37.8),z)[1]+.07);
    expect(handles.cobaStall).toEqual(expect.objectContaining({x:expect.any(Number),z:expect.any(Number)}));
  });

  it("aligns the west fluorescents with pooled sources that do not take slots outside the passage",()=>{
    const {handles}=run(new T.Group());
    for(const [i,spec] of BINH_TAY_WEST_LIGHT_SPECS.entries()){
      const fixture=BINH_TAY_WEST_RIG.lamps[i];
      expect(handles.lightSpecs).toContain(spec);
      expect(spec.x).toBe(fixture.x);
      expect(spec.z).toBe(fixture.z);
      expect(spec.y).toBeCloseTo(fixture.y-.11,8);
      expect(pooledLightViewWeight(spec.viewZone,binhTayWestGalleryX(-36),-119)).toBe(1);
      expect(pooledLightViewWeight(spec.viewZone,binhTayWestGalleryX(-36),-113.24)).toBeGreaterThan(0);
      expect(pooledLightViewWeight(spec.viewZone,binhTayWestGalleryX(-36),-113.24)).toBeLessThan(1);
      expect(pooledLightViewWeight(spec.viewZone,binhTayWestGalleryX(-33),-119)).toBe(0);
      expect(pooledLightViewWeight(spec.viewZone,binhTayWestGalleryX(-36),-109)).toBe(0);
    }
    expect(pooledLightViewWeight(undefined,-33,-119)).toBe(1);
  });

  it("registers fixture detail for on-approach hydration separately from the shell", () => {
    const { handles, chunks } = run(new T.Group());
    const props = chunks.find(c => c.id === "binh-tay-stall-detail")!;
    expect(props.hydrate).toBeTypeOf("function");
    expect(props.near).not.toBe(handles.root);
    expect(props.nearDist).toBeLessThan(70);
    expect(props.lodDist).toBe(0);
    expect(new Set(BINH_TAY_STALLS.map(stall => stall.kind)).size).toBe(4);
    expect(BINH_TAY_STALLS).toHaveLength(10);
  });
});

describe("ordinary Bình Tây seafood workers", () => {
  it("keeps the full A3 to fish-stall walk and crossing trolley clear of live market collisions", () => {
    const { handles } = run(new T.Group(), false, true);
    const clear = (x: number, z: number, r: number) => {
      const hit = handles.solids.find(b => x+r>b.x0 && x-r<b.x1 && z+r>b.z0 && z-r<b.z1);
      if (hit) throw new Error(`Blocked at ${x}, ${z} by ${JSON.stringify(hit)}`);
    };
    for (let metres = 0; metres < MARKET_GUIDE_LENGTH + .025; metres += .025) {
      const { x, z } = marketGuidePoint(metres);
      clear(x, z, .4);
    }
    for (let z = -148; z <= -137; z += .05) clear(CART_CROSSING_X, z, .4);
  });

  it("stocks the existing bay in stages, clears both counters and dries the floor without changing collisions", () => {
    const root = new T.Group();
    const { handles, chunks } = run(root, false, true);
    const bay = chunks.find(c => c.id === "binh-tay-working-fish-bay")!;
    const kit = chunks.find(c => c.id === "binh-tay-working-fish-stock")!;
    const fish = root.getObjectByName("BinhTay-iced-catch") as T.InstancedMesh;
    const ice = root.getObjectByName("BinhTay-crushed-ice") as T.InstancedMesh;
    const wash = root.getObjectByName("BinhTay-fish-wash") as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    const shrimp = root.getObjectByName("BinhTay-sorting-catch")!;
    const tank = root.getObjectByName("BinhTay-live-tub-water")!;
    const swim = root.getObjectByName("BinhTay-live-tub-fish")!;
    const solids = handles.solids.map(s => ({...s}));
    const visit = (hour:number, x = -49.1) => {
      handles.setTradingHour(hour);
      handles.updateAmbientMarket(5, x, -143);
    };
    kit.near.visible = bay.near.visible = true;
    expect(kit.nearDist).toBe(bay.nearDist);
    expect(fish.isInstancedMesh && ice.isInstancedMesh).toBe(true);
    const transforms = Array.from(fish.instanceMatrix.array);
    for (const [minute, trays] of [[419,0], [420,1], [423,2], [427,3], [974,3], [975,2], [984,1], [990,0]]) {
      visit(minute / 60);
      expect(fish.count).toBe(trays * 3);
      expect(ice.count).toBe(trays * 64);
      for (const o of [fish, ice, shrimp, tank, swim, kit.near.children[0]]) expect(o.visible).toBe(trays > 0);
    }
    expect(wash.visible).toBe(true);
    const afterClose = wash.material.opacity;
    visit(17);
    expect(wash.material.opacity).toBeLessThan(afterClose);
    visit(17.5);
    expect(wash.visible).toBe(false);
    bay.near.visible = false;
    visit(9);
    expect(fish.count).toBe(0);
    bay.near.visible = true;
    visit(9,-25);
    expect(fish.count).toBe(9);
    expect(ice.visible).toBe(true);
    expect(tank.visible).toBe(true);
    expect(swim.visible).toBe(false);
    expect(Array.from(fish.instanceMatrix.array)).toEqual(transforms);
    expect(handles.solids).toEqual(solids);
  });

  it("adds only the two working corners and leaves the hall, transit and Cô Ba routes alone", () => {
    const standard = run(new T.Group(), false, false);
    const live = run(new T.Group(), false, true);
    const { chunks, handles } = live;
    expect(chunks.map(c => c.id)).toContain("binh-tay-working-fish-bay");
    expect(chunks.some(c => c.id === "binh-tay-expansion")).toBe(false);
    expect(standard.chunks.some(c => c.id === "binh-tay-working-fish-bay")).toBe(false);
    expect(handles.cobaStall).toEqual(standard.handles.cobaStall);
    expect(handles.receiptNail).toEqual(standard.handles.receiptNail);
    expect(handles.busStops).toEqual(standard.handles.busStops);
    for (const shelf of BINH_TAY_WORKING_HALL_SOLIDS) {
      expect(shelf.x0).toBeGreaterThan(BINH_TAY.x0 + 1);
      expect(shelf.x1).toBeLessThan(BINH_TAY.court.x0);
      expect(shelf.z0).toBeGreaterThan(BINH_TAY.z0 + 1);
      expect(shelf.z1).toBeLessThan(BINH_TAY.court.z0);
      expect(standard.handles.solids.some(old => shelf.x0 < old.x1 && shelf.x1 > old.x0 && shelf.z0 < old.z1 && shelf.z1 > old.z0)).toBe(false);
    }
    const blocked = (x:number,z:number) => handles.solids.some(r =>
      x > r.x0 - .26 && x < r.x1 + .26 && z > r.z0 - .26 && z < r.z1 + .26);
    // Main gallery to the east and a continuous shopper lane to the west.
    for(let z=-148.6;z<=-140;z+=.18) {
      expect(blocked(-49.1,z), `west z=${z}`).toBe(false);
      expect(blocked(-45.4,z), `east z=${z}`).toBe(false);
    }
  });
});

describe("main-route morning asset market pockets", () => {
  it("mounts every approved exterior prop without crossing the road or cutting a gate throat", () => {
    const { handles, chunks } = run(new T.Group(), false, true);
    const expected = [ROUTE_MARKET_CARGO_BIKE, ROUTE_MARKET_CYCLO,...BINH_TAY_APPROACH_PROPS];
    expect(chunks.filter(c=>c.id.startsWith("route-prop:")).map(c=>c.id))
      .toEqual(expected.map(s=>`route-prop:${s.id}`));
    for (const slot of BINH_TAY_APPROACH_PROPS) {
      const footprint = routePropFootprint(slot);
      expect(handles.solids).toContainEqual(footprint);
      expect(footprint.x0 - BINH_TAY.x1, slot.id).toBeGreaterThan(.4);
      expect(-12.56 - footprint.x1, slot.id).toBeGreaterThan(4.0);
      for (const z of [BINH_TAY.entry, ...BINH_TAY.sideEntrances]) {
        expect(footprint.z0 > z + .9 || footprint.z1 < z - .9, slot.id).toBe(true);
      }
    }
    for (const z of [BINH_TAY.entry,...BINH_TAY.sideEntrances]) {
      for(let x=-15;x>=-27.7;x-=.15) expect(handles.solids.some(b=>
        x>b.x0-.26&&x<b.x1+.26&&z>b.z0-.26&&z<b.z1+.26), `x=${x},z=${z}`).toBe(false);
    }
  });
});
