import * as T from "three";
import { BINH_TAY_ANNEX_DATUM, BINH_TAY_SOUTH_BAYS as south, BINH_TAY_SOUTH_TRADE_ROWS } from "./binhTayExpansionPlan";
import { planBinhTayShelfLots } from "./binhTayStockClustering";
import { lightSouthStock, southCounterLights } from "./binhTaySouthLight";
import type { RealStockSlot } from "./binhTayRealIndoorStock";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import { addBinhTayWholesaleDisplay } from "./binhTayWholesaleDisplay";
import albedoUrl from "./assets/binh-tay-stock-albedo.webp";
import normalUrl from "./assets/binh-tay-stock-normal.webp";
import roughnessUrl from "./assets/binh-tay-stock-roughness.webp";

type Section = "south-housewares" | "south-dry-goods" | "west-wholesale" | "west-backstock" | "produce-canopy";
type Stock = "ceramic" | "enamel" | "tea" | "spice" | "grain" | "pallet" | "produce";
export type InfillMerchBay = {
  readonly type: Stock; readonly x: number; readonly z: number;
  readonly top: number; readonly width: number; readonly depth: number; readonly seed: number;
};
type Bay = InfillMerchBay & { readonly section: Section };
const SECTIONS: readonly Section[] = ["south-housewares", "south-dry-goods", "west-wholesale", "west-backstock", "produce-canopy"];

// The sample tables and pallet supports are existing solids from the annex plan; retain them.
// x/z/size here are the product-bearing tops, not a new obstruction or another layout footprint.
const table = (section: Section, type: Stock, x: number, z: number, i: number): Bay => ({
  section, type, x, z, top: section==="produce-canopy"?.491:.849, width: 1.36 + (i % 2) * .23, depth: .69 + (i % 3) * .084, seed: i,
});
const west = [-153.5, -147.1, -140, -133.8, -126.5, -120.2, -113.3] as const;
export const BINH_TAY_ANNEX_MERCHANT_BAYS: readonly Bay[] = [
  ...south.map((z, i) => table("south-housewares", i % 3 === 1 ? "enamel" : "ceramic", BINH_TAY_SOUTH_TRADE_ROWS.housewares, z, i)),
  ...south.map((z, i) => table("south-dry-goods", (["tea", "spice", "tea", "grain", "spice"] as const)[i], BINH_TAY_SOUTH_TRADE_ROWS.dry, z, i + 4)),
  ...west.map((z, i) => table("west-wholesale", (["grain", "tea", "spice"] as const)[i % 3], -64.27, z - 1.18, i + 8)),
  ...west.map((z, i): Bay => ({ section: "west-backstock", type: "pallet", x: -73.32, z: z + .27,
    width: 2.20, depth: 2.05, top: .84, seed: i + 17 })),
  ...[-86.6, -71.2, -55.5].map((z, i) => table("produce-canopy", "produce", -31.88, z, i * 2 + 2)),
];

const FINISH = { woven: 0, rubber: 1, wood: 2, paper: 3, paint: 4, ginger: 5, nuts: 6, food: 7 } as const;
type Finish = keyof typeof FINISH;
const KIT_NAME = "BinhTay-annex-merchants";
const PALE = [0xd7d2b8, 0xd7cfc0, 0xb5bfad, 0xd3c2af, 0xafbdc6] as const;
const INK = [0x375c72, 0x895131, 0x666c46, 0x536374] as const;
const CASE = [0xb39770, 0xa88765, 0xb49973, 0x9f8063, 0xb49e78] as const;
const LABEL = [0xe0daba, 0xcbc2a5, 0xbdc5ae, 0xe1c5a0] as const;
const DRY = [0xab814b, 0xa3623d, 0xbd9b51, 0x697047, 0xb28158] as const;
const CRATE = [0x65816b, 0x927d57, 0x846454, 0x636e5b] as const;
function repeat<T>(values: readonly T[], i: number): T { return values[i % values.length]; }

function applyAtlasUv(geo: T.BufferGeometry, finish: Finish) {
  const uv = geo.getAttribute("uv");
  const tile = FINISH[finish];
  // This is the same tile order as the existing nhà lồng display atlas. Leave room
  // around every cell to prevent neighboring finish bleed at grazing angles.
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (tile % 4 + .05 + .90 * uv.getX(i)) / 4,
      (1 - Math.floor(tile / 4) + .05 + .90 * uv.getY(i)) / 2);
  }
}

function buildSurface() {
  if (typeof document === "undefined") return makeSurface();
  const textures = new T.TextureLoader();
  const map = textures.load(albedoUrl);
  map.colorSpace = T.SRGBColorSpace;
  return makeSurface(map, textures.load(normalUrl), textures.load(roughnessUrl));
}

function makeSurface(map?: T.Texture, normalMap?: T.Texture, roughnessMap?: T.Texture) {
  for (const t of [map, normalMap, roughnessMap]) if (t) t.anisotropy = 2;
  const material = new T.MeshStandardMaterial({
    vertexColors: true, map: map ?? null, normalMap: normalMap ?? null, roughnessMap: roughnessMap ?? null, roughness: .91, metalness: 0,
    normalScale: new T.Vector2(.31, .31), emissive: 0x453a30, emissiveIntensity: .08,
  });
  material.name = "BinhTay-annex-shared-stock-PBR";
  return material;
}

type Kit = ReturnType<typeof makeMarketMeshBuilder>;
function merchAt(kit: Kit, bay: InfillMerchBay, tightDisplay = false) {
  // All model positions are local within a serving table/pallet. No new collider
  // is necessary; the existing table footprint still owns collision and paths.
  const add = (g: T.BufferGeometry, u: number, y: number, v: number, c: number,
    finish: Finish, yaw = 0, grain = .07) => {
    applyAtlasUv(g, finish);
    g.rotateY(yaw);
    // The rows with a layered front keep the sample stock on the centre of
    // the counter. This leaves a separate strip for the near tins and back trays.
    if (tightDisplay) g.scale(.41,1,1);
    kit.add(g.translate(bay.x + u * (tightDisplay ? .41 : 1), bay.top + y, bay.z + v), c, grain);
  };
  const block = (u: number, y: number, v: number, w: number, h: number, d: number,
    color: number, finish: Finish, yaw = 0) => add(new T.BoxGeometry(w, h, d), u, y, v, color, finish, yaw);

  const lathe = (u: number, y: number, v: number, profile: [number, number][],
    color: number, finish: Finish, radial = 7) =>
    add(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), radial), u, y, v, color, finish);

  // Flatware with a raised foot, visibly open cup, and blue rim. The lip is
  // separately meshed; blue on a flat solid cylinder would look like a coin.
  const vessel = (u: number, y: number, v: number, rad: number, tall: number,
    porcelain: number, rim: number, bowl: boolean) => {
    const foot = rad * (bowl ? .61 : .78);
    lathe(u, y, v, [[0, 0], [foot, 0], [foot, tall * .14], [rad * .86, tall * .53],
      [rad, tall], [rad * .92, tall], [rad * .74, tall * .57],
      [0, tall * .20]], porcelain, "paint");
    lathe(u, y, v, [[rad * .974, tall * .93], [rad, tall * .985], [rad * .932, tall * .993]],
      rim, "paint", 7);
  };
  const plateStack = (u: number, v: number, rad: number, count: number, color: number, rim: number) => {
    // One continuous corrugated rim represents nested plates, no interior faces between plates.
    const profile: [number, number][] = [[0, 0], [rad * .69, 0]];
    for (let i = 0; i < count; i++) {
      const y = i * .018;
      profile.push([rad * .91, y + .004], [rad * (1 - (i % 3) * .028), y + .013]);
    }
    const h = (count - 1) * .018 + .013;
    profile.push([rad * .92, h + .003], [rad * .63, h - .015], [0, h - .015]);
    lathe(u, 0, v, profile, color, "paint", 9);
    lathe(u, 0, v, [[rad * .97, h - .004], [rad * .98, h], [rad * .927, h + .003]], rim, "paint", 9);
  };
  const paperCarton = (u: number, base: number, v: number, w: number, h: number, d: number, j: number) => {
    const yaw = Math.sin(bay.seed + j * 4.28) * .065;
    const carton = repeat(CASE, bay.seed + j);
    block(u, base + h / 2, v, w, h, d, carton, "paper", yaw);
    // Align tape, label and ink to the rotated carton; don't float them in space.
    const put = (x: number, y: number, z: number, a: number, b: number, col: number, tilt: number) =>
      add(new T.PlaneGeometry(a,b).rotateX(tilt),u + Math.cos(yaw) * x + Math.sin(yaw) * z,y,
        v - Math.sin(yaw) * x + Math.cos(yaw) * z,col,"paper",yaw);
    put(0, base + h + .0025, 0, w * .21, d * .99, 0xc6a57b,-Math.PI/2);
    const side = j % 2 ? 1 : -1;
    const rearFlip = side === 1 ? 0 : Math.PI;
    put(w * -.13, base + h * .49, side * (d / 2 + .002), w * .38, h * .35, repeat(LABEL, j),rearFlip);
    put(w * -.14, base + h * .51, side * (d / 2 + .005), w * .18, h * .045, 0x69634e,rearFlip);
  };
  const packet = (u: number, base: number, v: number, w: number, h: number, d: number, i: number) => {
    const g = new T.BoxGeometry(w, h, d, 1, 2, 1);
    const p = g.getAttribute("position");
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const edge = Math.pow(Math.abs(y) / (h / 2), 4);
      p.setXYZ(j, x * (1 - .13 * edge), y, z * (1 - .68 * edge));
    }
    g.computeVertexNormals();
    add(g,u,base+h*.5,v,repeat(DRY,i),i%3?"food":"paper",0);
    block(u,base+h*.55,v+d*.47,w*.51,h*.27,.006,repeat(LABEL,i),"paper");
  };
  const sack = (u: number, base: number, v: number, r: number, h: number, i: number) => {
    const cloth = repeat([0xc1a77c, 0xc5b28b, 0xb3ad90, 0xb0956f], i);
    const pts = [[0,0],[r*.78,0],[r,.14*h],[r*1.02,.36*h],[r*.94,.62*h],
      [r*.71,.83*h],[r*.28,.91*h],[r*.24,.96*h],[r*.17,h],[0,h]] as [number,number][];
    lathe(u,base,v,pts,cloth,"woven",9);
    lathe(u,base,v,[[r*.26,.914*h],[r*.255,.937*h]],0x81704d,"woven",9);
    block(u,base+h*.44,v-r*.96,r*.96,h*.15,.006,repeat(LABEL,i),"paper");
  };
  const crate = (u: number, base: number, v: number, w: number, d: number, h: number, i: number) => {
    const c = repeat(CRATE,i);
    block(u,base+.024,v,w,.048,d,c,"paint");
    for(const sz of [-1,1])
      block(u,base+h*.51,v+sz*(d/2-.013),w,.82*h,.027,c,"paint");
    for(const sx of [-1,1])
      block(u+sx*(w/2-.012),base+h*.51,v,.024,.82*h,d,c,"paint");
    for (let j=0; j<4; j++) block(u-w*.37+j*w*.25,base+h*.52,v+d/2,w*.047,.91*h,.011,0x53614f,"paint");
    block(u,base+h*.48,v+d/2+.005,w*.22,h*.21,.009,0x9c967d,"paper");
  };
  const leafyProduce = (u: number, v: number, r: number, y: number, i: number) => {
    if (bay.seed % 4 === 0) {
      // Cabbage leaves with alternating silhouettes, not a row of identical spheres.
      for (let j = 0; j < 2; j++) {
        const a = i * .8 + j * 2.63;
        add(new T.SphereGeometry(1, 5, 2).scale(r * .83, r * .39, r)
          .rotateZ(.50 * (j - 1)).rotateY(a), u + Math.cos(a)*r*.27, y + j*.007,
          v + Math.sin(a)*r*.27, repeat([0x889962, 0x647c45, 0x789a57, 0x97a468], i + j), "food", .02,.13);
      }
    } else {
      add(new T.SphereGeometry(1, 6, 2).scale(r * .94, r * .72, r), u, y, v,
        repeat([0x879946, 0x899344, 0xb28d48, 0x718049, 0x958c40], i), "food", i * .23, .17);
      block(u + .011, y + r * .62, v, .021,.021,.014,0x635b38,"wood");
    }
  };

  const s = bay.seed;
  const w = bay.width;
  switch (bay.type) {
    case "ceramic": {
      const porcelain = repeat(PALE,s), rim=repeat(INK,s);
      plateStack(w * -.30,.06,.137 + (s%3)*.014,4+s%4,porcelain,rim);
      plateStack(w * -.07,.083,.094 + (s%2)*.027,4+s%3,repeat(PALE,s+2),rim);
      for (const [i,x] of [w*.14,w*.36].entries())
        vessel(x,0,.076,.105+(i%2)*.016,.073 + (s%3)*.015,repeat(PALE,s+i),rim,true);
      // Upright cups and glazed serving bowls distinguish this from paper case backstock.
      for (const [i,x] of (s%2 ? [-.29,.26] : [-.29,.02,.34]).entries())
        vessel(w*x,.002,-.185,.047+(i%2)*.011,.091+(s+i)%3*.016,repeat(PALE,s+i+1),rim,false);
      if (s % 2 === 0) {
        paperCarton(w*.29,0,-.187,.148,.12,.134,s);
      } else {
        vessel(w*.02,0,-.17,.061,.110,porcelain,rim,false);
      }
      break;
    }
    case "enamel":
      for (const [i, x] of [-.30,-.03,.26].entries()) {
        const tint = repeat([0x718b76, 0xa28a80, 0xa0a487, 0xb0a472], i + s);
        vessel(w*x, 0, .057, .145 + i*.01,.104+i*.014, tint,0xd3c8ae,true);
        if (i!==1) vessel(w*x,.044,.057,.107+i*.004,.078,tint,0xded2b9,true);
        vessel(w*x,0,-.197,.064,.121,repeat(PALE,i),repeat(INK,i),false);
      }
      break;
    case "tea":
      // Low tea-case stacks with three front sample packets displayed as a different silhouette.
      for(const [i,x] of [-.30,.01,.31].entries()) {
        paperCarton(w*x,0,-.135,.306,.183+(i%2)*.034,.266,s+i);
        if ((i+s)%3) paperCarton(w*x+.018,.183+(i%2)*.034,-.126,.265,.113,.235,s+i+3);
        packet(w*x-.07,0,.16,.125,.117+(i%2)*.046,.078,i+s);
        packet(w*x+.068,0,.17,.103,.10,.077,i+s+3);
      }
      break;
    case "spice":
      for(const [i,x] of [-.303,-.006,.296].entries()) {
        const u=w*x;
        crate(u,0,.11,.372,.34,.104,s+i);
        // A deformed opaque pile with multiple tones; no transparent/refraction pass per bin.
        for(let j=0;j<3;j++) {
          const az=j*2.39, r=Math.sqrt(j/3)*.092;
          add(new T.SphereGeometry(1,6,3).scale(.082,.034+(j%3)*.011,.069),
            u + Math.cos(az)*r,.100+(j%3)*.01,.11+Math.sin(az)*r, repeat(DRY,s+i+j%2),"ginger",az,.19);
        }
        packet(u-.051,0,-.181,.109,.21+(s+i)%2*.04,.09,i+s);
        packet(u+.076,0,-.193,.111,.147+(s+i)%3*.028,.092,i+s+3);
      }
      break;
    case "grain":
      for (const [i,x] of [-.292,.02,.325].entries()) {
        sack(w*x,0,-.097,.145,.29+(i+s)%3*.043,s+i);
        packet(w*x+.018,0,.189,.144,.121+(i%2)*.037,.094,s+i);
      }
      break;
    case "pallet":
      // Keep the wholesale cases piled on their existing 2.20 × 2.05 m pallet, not on the gallery.
      for (const [i,[x,z]] of [[-.63,-.48],[.05,-.41],[.64,-.48],[-.53,.40],[.19,.42]].entries()) {
        const h=.297 + (s+i)%3*.031, bw=.51 + i%2*.042, bd=.61 + (s+i)%2*.049;
        paperCarton(x,0,z,bw,h,bd,s+i);
        if ((s+i)%4 !== 0) paperCarton(x+.054,h,z-.033,bw*.91,h*.82,bd*.83,s+i+5);
        if(i===1 && s%3===1) sack(x,h*1.82,z,.19,.28,s+2);
      }
      if (s%3!==0) sack(.67,0,.418,.176,.31,s);
      break;
    case "produce":
      // The outside-light strip is produce only; no synthetic wet stalls inside the hall.
      for(const [i,x] of [-.30,.02,.34].entries()) {
        const u=w*x, d=i===0?.45:.49, b=i===0?- .061:.02;
        crate(u,.0,b,.335,d,.12,s+i);
        for(let j=0;j<7;j++) {
          const px = u -.094 + (j % 3)*.092 + .011 * Math.sin(s+j);
          const pz = b -.130 + Math.floor(j / 3)*.129 + .013 * Math.cos(s + j*3);
          leafyProduce(px,pz,.041+(s+j)%3*.006,.122+ (j % 2)*.005,s+i+j);
        }
        leafyProduce(u+.019,b+.062,.054,.167,s+i+4);
      }
      break;
  }
}

/** Retain one set of texture objects for the counters, wall stock and infill. */
export function createAnnexStock(shift = 0, illuminate = false) {
  const lights = illuminate ? southCounterLights(shift) : [];
  return {
    surface: buildSurface(),
    lights,
    prepareSouth(geometry: T.BufferGeometry) {
      if (shift) geometry.translate(0, 0, shift);
      if (lights.length) lightSouthStock(geometry, lights);
    },
  };
}

const mobileBay = (bay: Bay) => bay.section === "south-housewares" || bay.section === "south-dry-goods" || bay.section === "west-wholesale";

export function mobileBinhTayStock(parent:T.Group, stock:ReturnType<typeof createAnnexStock>, code:string) {
  const number = Number(code.slice(1));
  const index = code.startsWith("E") ? number - 1 : number + 2;
  const bay = BINH_TAY_ANNEX_MERCHANT_BAYS[index];
  if (!bay || !mobileBay(bay)) throw new Error("Missing cart merchandise for " + code);
  const kit = makeMarketMeshBuilder();
  merchAt(kit, {...bay,x:0,z:0,top:.849,depth:.80}, true);
  const mesh = kit.mesh(stock.surface);
  mesh.castShadow=false;
  mesh.geometry.computeBoundingBox();
  parent.add(mesh);
}

/** Creates independently culled opaque zone batches from the same stock palette as the old hall.
 * No colliders, per-frame updates, new downloads, or scenario state are introduced here. */
export function mountBinhTayAnnexMerchants(root: T.Group, shared?: ReturnType<typeof createAnnexStock>, movable=false): void {
  if (root.getObjectByName(KIT_NAME)) return;
  const market = new T.Group();
  market.name = KIT_NAME;
  const stock = shared ?? createAnnexStock();
  const builders = new Map(SECTIONS.map(section => [section, makeMarketMeshBuilder()] as const));
  for (const bay of BINH_TAY_ANNEX_MERCHANT_BAYS)
    if (!movable || !mobileBay(bay)) merchAt(builders.get(bay.section)!, bay, bay.type !== "pallet" && bay.type !== "produce");
  for (const [section, kit] of builders) {
    if (movable && (section.startsWith("south") || section === "west-wholesale")) continue;
    const mesh = kit.mesh(stock.surface);
    mesh.name = `BinhTay-annex-stock-${section}`;
    if (section.startsWith("south")) stock.prepareSouth(mesh.geometry);
    mesh.castShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    market.add(mesh);
  }
  root.add(market);
}

// Reuse the textured old hall stock rather than inventing untextured variants.
export function mountBinhTayInfillMerchants(root:T.Group, bays:readonly InfillMerchBay[], surface=buildSurface()) {
  const stockGroup=new T.Group();
  stockGroup.name="BinhTay-infill-stock";
  const zones=[makeMarketMeshBuilder(),makeMarketMeshBuilder(),makeMarketMeshBuilder()];
  for(const bay of bays) merchAt(zones[bay.z < -150 ? 0 : bay.x < -60 ? 1 : 2],bay);
  for(const kit of zones) {
    const mesh=kit.mesh(surface);
    mesh.castShadow=false;
    mesh.geometry.computeBoundingSphere();
    stockGroup.add(mesh);
  }
  root.add(stockGroup);
}

// Tie the visual stock runs to the same pilaster spacing as the shop rows.
export function binhTayRearStockSpan(slotZ:number, slots:readonly number[], seed:number) {
  const i=slots.indexOf(slotZ);
  if(i<0 || slots.length<2) throw new Error("Unknown Bình Tây stock bay");
  const before=i>0?(slots[i-1]+slotZ)/2:slotZ-(slots[i+1]-slotZ)*.46;
  const after=i<slots.length-1?(slots[i+1]+slotZ)/2:slotZ+(slotZ-slots[i-1])*.46;
  const z0=before+.39+(seed%3)*.12;
  const z1=after-.42-((seed+1)%3)*.16;
  return {z0,z1,width:z1-z0,center:(z0+z1)*.5};
}

// Piled cartons at the west service side and small tabletop samples cannot
// substitute for the vertically dense, varied displays of occupied market
// stalls. This wall stock sits behind the existing counters, entirely inside
// the room created by the solid uprights. One material for both culled wings.
export function mountBinhTayAnnexWallStock(root: T.Group, stock=createAnnexStock(), southShift?: number): RealStockSlot[] {
  const real: RealStockSlot[] = [];
  const candidates: { slot: Omit<RealStockSlot,"fallback">; kit: ReturnType<typeof makeMarketMeshBuilder>; south:boolean }[] = [];
  const byWing = [makeMarketMeshBuilder(),makeMarketMeshBuilder()];
  for(const bay of BINH_TAY_ANNEX_MERCHANT_BAYS) {
    if(bay.section==="west-backstock"||bay.section==="produce-canopy")continue;
    const positive=bay.section==="south-housewares";
    const facade=bay.section==="west-wholesale"?-65.41:bay.x+(positive?-.55:.57);
    const shelfSetback=southShift===undefined?.99:1.47;
    const x=facade+(positive?-shelfSetback:shelfSetback);
    const baseKit = byWing[Number(bay.section.startsWith("west"))];
    const type=bay.type;
    if(southShift === undefined && type!=="pallet" && type!=="produce") addBinhTayWholesaleDisplay(baseKit,applyAtlasUv,{
      ...bay,type,facing:positive?1:-1,
    });
    const slots=bay.section==="west-wholesale"?west.map(z=>z-1.18):[...south].reverse();
    const {center:z,width}=binhTayRearStockSpan(bay.z,slots,bay.seed);
    const westWing=bay.section.startsWith("west");
    // Featured fully stocked shelves use actual textured geometry. Keep the
    // aisle's smaller Vietnamese jars and signs on the original worktop.
    const replaceShelf=southShift!==undefined && !positive && bay.seed%2===0;
    const kit=replaceShelf?makeMarketMeshBuilder():baseKit;
    const shelf=(geo:T.BufferGeometry,y:number,zz:number,color:number,finish:Finish,xoff=0)=>{
      applyAtlasUv(geo,finish);
      kit.add(geo.translate(x+xoff,y,zz),color,.11);
    };
    const shadowBack=.23*(positive?-1:1);
    // A low backing plus rails gives the two sides distinct silhouettes.
    // Above the backing, stock reads against the original plaster wall.
    const rackUpper=positive ? 1.93 : 2.25;
    shelf(new T.BoxGeometry(.063,rackUpper-.3,width),(.3+rackUpper)*.5,z,
      positive?0x706957:0x524f41,"wood",shadowBack);
    for (const d of [-1,1])shelf(new T.BoxGeometry(.36,2.12,.057),1.34,z+d*width*.492,0x666358,"paint");
    for(let row=0;row<4;row++){
      const y=.44+row*(positive?.43:.49)+(bay.seed%2)*.035;
      shelf(new T.BoxGeometry(.38,.053,width),y,z,0x746956,"wood");
      shelf(new T.BoxGeometry(.034,.062,width),y+.004,z,0x4e5a52,"paint",.197*(positive?1:-1));
      for(const {offset,length,lot,column} of planBinhTayShelfLots(width,bay.seed,row)) {
        const pos=z+offset;
        const h=.14+((row*7+lot*3+bay.seed)%6)*.038;
        const c=(row*3+lot*2+bay.seed)%DRY.length;
        const front=positive?1:-1;
        const stagger=front*.042*Math.sin(column+lot*2+bay.seed);
        const packed=(lot+row+bay.seed)%3===1;
        if(positive && !packed && (row > 0 || lot === 0)) {
          const rad=Math.min(.158,length*.46);
          const pts=[new T.Vector2(rad*.62,0),new T.Vector2(rad*.83,h*.28),
            new T.Vector2(rad*.78,h*.38),new T.Vector2(rad*.94,h*.73),
            new T.Vector2(rad,h),new T.Vector2(rad*.61,h*.79),new T.Vector2(0,h*.79)];
          shelf(new T.LatheGeometry(pts,5),y+.028,pos,repeat(PALE,c),"paint",stagger);
        } else {
          const d=packed?.28:.19+(lot%2)*.04;
          const yaw=.07*Math.sin(column*1.77+lot);
          const shape=new T.BoxGeometry(d,h,length).rotateY(yaw);
          const color=packed?repeat(CASE,c):repeat(DRY,c);
          shelf(shape,y+.027+h*.5,pos,color,packed?"paper":"food",stagger);
          const label=new T.BoxGeometry(.009,h*.30,length*.44).rotateY(yaw);
          if (column % 3 !== 2) shelf(label,y+.027+h*.51,pos-front*Math.sin(yaw)*(d/2+.004),repeat(LABEL,c),"paper",stagger+front*Math.cos(yaw)*(d/2+.004));
        }
      }
    }
    const offsetZ=westWing?0:southShift??0;
    if(replaceShelf) candidates.push({
      slot:{id:"shelf-"+bay.section+"-"+bay.seed,kind:"groceries",x:x+.26,y:BINH_TAY_ANNEX_DATUM,z:z+offsetZ,
        width:width-.06,depth:.91,height:2.08,yaw:-Math.PI/2},kit,south:!westWing,
    });
    for (const k of [-1,1]) {
      const zz=z+k*(width*.5-.36);
      const h=positive?.26+(bay.seed%3)*.055:.39+(bay.seed%3)*.047;
      const reserve=new T.BoxGeometry(.28,h,.49,1,2,1);
      if(!positive) {
        const p=reserve.getAttribute("position");
        for(let i=0;i<p.count;i++){
          const end=Math.abs(p.getY(i))>h*.4;
          if(end) p.setXYZ(i,p.getX(i)*.78,p.getY(i),p.getZ(i)*.86);
        }
        reserve.computeVertexNormals();
      }
      const reserveKit=southShift!==undefined?makeMarketMeshBuilder():baseKit;
      const rx=x+.023*(positive?1:-1);
      applyAtlasUv(reserve,positive?"paper":"woven");
      reserveKit.add(reserve.translate(rx,BINH_TAY_ANNEX_DATUM+h/2,zz),positive?repeat(CASE,bay.seed):0xa49976,.11);
      if (reserveKit!==baseKit) candidates.push({
        slot:{id:"reserve-"+bay.section+"-"+bay.seed+"-"+k,kind:positive?"carton":"sack",x:rx,
          y:BINH_TAY_ANNEX_DATUM,z:zz+offsetZ,width:.46,depth:.28,height:h+.05,yaw:positive?Math.PI/2:-Math.PI/2},
        kit:reserveKit,south:!westWing,
      });
    }
  }
  const wallStock=new T.Group();
  wallStock.name="BinhTay-annex-wall-merch";
  for (const kit of byWing) {
    const mesh=kit.mesh(stock.surface);
    if (kit===byWing[0]) stock.prepareSouth(mesh.geometry);
    mesh.castShadow=false;
    mesh.geometry.computeBoundingSphere();
    wallStock.add(mesh);
  }
  root.add(wallStock);
  for(const {slot,kit,south:isSouth} of candidates) {
    const fallback=kit.mesh(stock.surface);
    if(isSouth)stock.prepareSouth(fallback.geometry);
    fallback.castShadow=false;fallback.geometry.computeBoundingSphere();
    fallback.name="BinhTay-stock-fallback-"+slot.id;
    wallStock.add(fallback);
    real.push({...slot,fallback});
  }
  return real;
}
