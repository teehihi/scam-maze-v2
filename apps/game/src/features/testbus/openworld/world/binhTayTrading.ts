import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CURB_HEIGHT } from "../simulation/boarding";
import { batch, box, label, material, plane } from "../simulation/scene-kit";
import { makeMarketMeshBuilder, marketPalette } from "./binhTayMerchandise";
import { buildBinhTayShopfrontStock } from "./binhTayShopfrontStock";
import { BINH_TAY, BINH_TAY_WEST_SHUTTERS } from "./binhTaySite";

type Stock = "dry" | "cloth" | "sacks";
type Bay = { index: number; kind: Stock; title: string; opens: number; closes: number };
// Game schedule inspired by reported dawn trading and staggered 18:00–18:30 closings.
// Unlisted bays are storerooms; the quest stall A3 is not part of this schedule.
export const BINH_TAY_TRADING_BAYS: readonly Bay[] = [
  { index: 0, kind: "dry", title: "TRÀ · BÁNH MỨT", opens: 348, closes: 1091 },
  { index: 2, kind: "sacks", title: "NẤM · ĐỒ KHÔ", opens: 333, closes: 1080 },
  { index: 3, kind: "cloth", title: "VẢI SỢI", opens: 380, closes: 1102 },
  { index: 5, kind: "dry", title: "BÁNH KẸO SỈ", opens: 358, closes: 1098 },
  { index: 7, kind: "cloth", title: "VẢI · PHỤ LIỆU", opens: 394, closes: 1110 },
  { index: 9, kind: "dry", title: "MỨT · TRÁI CÂY SẤY", opens: 365, closes: 1087 },
  { index: 11, kind: "sacks", title: "TẠP HÓA · ĐỒ KHÔ", opens: 345, closes: 1106 },
];
const bayByIndex = new Map(BINH_TAY_TRADING_BAYS.map(bay => [bay.index, bay]));
export const isBinhTayTradingBay = (index: number) => bayByIndex.has(index);

const travel = 7; // in-game minutes to roll a slat; display changes only as a door opens.
export function binhTayTradingOpen(index: number, minute: number): number {
  const bay = bayByIndex.get(index);
  if (!bay || !Number.isFinite(minute)) return 0;
  const t = ((minute % 1440) + 1440) % 1440;
  return T.MathUtils.clamp(Math.min(t - bay.opens, bay.closes - t) / travel, 0, 1);
}

type Apply = (open: number) => void;
const runtime = new WeakMap<T.Group, { minute: number; hooks: { index: number; apply: Apply; open: number }[] }>();
function stateFor(hall: T.Group) {
  let state = runtime.get(hall);
  if (!state) { state = { minute: 540, hooks: [] }; runtime.set(hall, state); }
  return state;
}
export function bindBinhTayTrading(hall: T.Group, index: number, apply: Apply) {
  const state = stateFor(hall), open = binhTayTradingOpen(index, state.minute);
  state.hooks.push({ index, apply, open });
  apply(open);
}
export function updateBinhTayTrading(hall: T.Group, hour: number) {
  if (!Number.isFinite(hour)) return;
  const state = stateFor(hall), minute = Math.floor(hour * 60 + 1e-8);
  if (minute === state.minute) return;
  state.minute = minute;
  for (const hook of state.hooks) {
    const open = binhTayTradingOpen(hook.index, minute);
    if (open !== hook.open) { hook.open = open; hook.apply(open); }
  }
}

const floor = CURB_HEIGHT + .011, face = BINH_TAY.x0 + .435;

// The rack is inset behind the continuous wall collider. Neither state changes the public path.
export function buildBinhTayTradingBays(hall: T.Group) {
  const recessMat = material(0x3a352c, .95);
  const tubeMat = new T.MeshBasicMaterial({ color: 0xf3edd6, toneMapped: false });
  const displayMat = new T.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: .91,
    emissive: 0x8d8068, emissiveIntensity: .23 });
  const shutMat = material(0x586057, .82, .29);
  const slatMat = material(0x444b44, .86, .32);
  const signMat = label(768, 64 * BINH_TAY_TRADING_BAYS.length, (ctx) => {
    for (const [i, bay] of BINH_TAY_TRADING_BAYS.entries()) {
      const top = i * 64;
      ctx.fillStyle = i % 3 ? "#e3ddc9" : "#d8d9c7";
      ctx.fillRect(0, top, 768, 64);
      ctx.strokeStyle = "#a78763";
      ctx.strokeRect(4, top + 4, 760, 56);
      ctx.fillStyle = i % 3 ? "#8b342a" : "#394e49";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`D${String(bay.index + 1).padStart(2, "0")}   ·   ${bay.title}`, 384, top + 34);
    }
  });
  const signGroup = new T.Group();
  signGroup.name = "BinhTay-trading-signs";
  hall.add(signGroup);
  for (const [i, bay] of BINH_TAY_TRADING_BAYS.entries()) {
    const z = BINH_TAY_WEST_SHUTTERS[bay.index], dims: [number, number] = [2.46, .235];
    const sign = plane(signGroup, [face + .180, floor + 3.04, z], dims, signMat, Math.PI / 2);
    sign.geometry = sign.geometry.clone(); // The scene-kit quad is shared by the whole world.
    const uv = sign.geometry.getAttribute("uv"), row = BINH_TAY_TRADING_BAYS.length - 1 - i;
    for (let v = 0; v < uv.count; v++) uv.setY(v, (row + .04 + uv.getY(v) * .92) / BINH_TAY_TRADING_BAYS.length);

    const frame = new T.Group();
    const stock = new T.Group();
    const blind = new T.Group();
    frame.userData.binhTayMutable = true;
    frame.name = `BinhTay-trading-bay-${bay.index}`;
    stock.name = `BinhTay-trading-stock-${bay.index}`;
    blind.name = `BinhTay-trading-blind-${bay.index}`;
    hall.add(frame); frame.add(stock, blind);
    box(frame, [BINH_TAY.x0 + .022, floor + 1.36, z], [.045, 2.72, 3.18], recessMat, false);
    box(stock, [face - .055, floor + 2.59, z], [.085, .04, 2.12], tubeMat, false);
    const top = floor + 2.72;
    blind.position.y = top;
    box(blind, [face + .04, -1.36, z], [.048, 2.72, 3.15], shutMat, false);
    for (let n = 0; n < 15; n++) box(blind, [face + .068, -.12 - .174 * n, z],
      [.022, .019, 3.14], slatMat, false);
    batch(blind);

    if (bay.index === 9) {
      // The west recess is shallower than the facing units; the front of the stock stays behind its shutter.
      const display=buildBinhTayShopfrontStock("dry",hall);
      display.position.set(face+.022,floor,z);
      display.rotation.y=-Math.PI/2;
      display.scale.z=.204;
      stock.add(display);
      bindBinhTayTrading(hall,bay.index,open=>{
        stock.visible=open>0;
        blind.scale.y=1-open*.93;
        blind.updateMatrix();
      });
      continue;
    }

    const pieces: T.BufferGeometry[] = [];
    const tintPart = (g: T.BufferGeometry, tint: number) => {
      const c = new T.Color(tint), a = new Float32Array(g.attributes.position.count*3);
      for(let j = 0; j < a.length; j += 3) a.set([c.r,c.g,c.b], j);
      g.setAttribute("color", new T.BufferAttribute(a,3)); pieces.push(g);
    };
    const part = (x: number,y: number,u: number,w: number,h: number,d: number, tint: number, round = false) => {
      const g = (round ? new T.CylinderGeometry(w/2, d/2, h, 8)
        : new T.BoxGeometry(w,h,d)).translate(BINH_TAY.x0+x, floor+y, z+u);
      tintPart(g, tint);
    };
    const colors = bay.kind === "dry" ? [0xa96d33,0xb49854,0x8b4239,0x686d49,0xc6b89a]
      : bay.kind === "cloth" ? [0x827f99,0xb77c7c,0x778e83,0x89734f,0xc9bda5]
      : [0x867d60,0x9b8c6a,0xc2b192,0x8a6952,0xadb599];
    for (const u of [-1.32, 0, 1.32]) part(.13,1.14,u,.10,2.26,.045,0x524e41);
    const bulk = bay.kind === "sacks";
    for (const [r, y] of [0.21,.73,1.30,1.88,2.37].entries()) {
      if (bulk && r < 2) continue;
      part(.21,y,0,.36,.038,2.76,0x767260);
      for (let j=0;j<9;j++) {
        if (bulk) continue;
        if ((j * 3 + r * 5 + bay.index) % 7 === 0 || bay.kind === "sacks" && r < 2) continue;
        const u = -1.21 + j * .30 + Math.sin(j + r * 2) * .023;
        const tin = bay.kind === "dry" && (j + r) % 3 === 0;
        const h = bay.kind === "cloth" ? .09 + (j+r)%4*.038 : .16 + (j+r)%3*.055;
        part(.22,y+h/2+.02,u,tin ? .22 : .28,h,.20+((j+r)%3)*.02,colors[(r*3+j+bay.index)%5],tin);
        if (bay.kind === "cloth" && r % 2 === 0) part(.24,y+h+.045,u,.25,.045,.21,colors[(j+2)%5]);
        if (tin) part(.22,y+h+.033,u,.232,.025,.232,0xa7885e,true);
        else if (bay.kind === "dry") part(.366,y+h*.53+.02,u,.008,.055,.145,0xd5c7a4);
      }
    }
    if (bulk) {
      // Several wrapped bundles and open rattan trays instead of another perfectly spaced shelf.
      const depot = makeMarketMeshBuilder();
      for(let r=0;r<3;r++)for(let j=0;j<6;j++){
        const u=-1.12+j*.45+Math.sin(j+r*5)*.046;
        const y=1.333+r*.535;
        const h=.24+((r*3+j+bay.index)%4)*.072;
        depot.bundle(u,y,.195,.35+(j%2)*.055,h,.325,colors[(j+r)%5],r*6+j);
        if((r+j)%4===0)depot.bundle(u+.017,y+h,.20,.299,.093,.285,colors[(j+2)%5],j+3);
      }
      depot.block(-.19,.51,.17,2.20,.052,.415,0x6e5440);
      for (const u of [-1.20,.83]) for(const v of [.05,.34])
        depot.block(u,.245,v,.047,.49,.045,0x78604b);
      for(let j = 0; j < 4; j++) {
        const u = -.94 + j*.459;
        const h = .32 + (j % 3)*.055;
        depot.bundle(u,.535,.187,.40,h,.337,[0xb1906a,0xc1a17b,0xa68764,0xc1a988][(j+bay.index)%4],j+bay.index);
        if(j===0||j===2)depot.bundle(u+.02,.54+h,.20,.369,.193,.298,0xb69971,j+2);
      }
      depot.bowl(1.08,.04,.207,.328,.101,0x856540,marketPalette.dried[bay.index%marketPalette.dried.length]);
      depot.bowl(.70,.04,.198,.275,.073,0xa68053,0x965f3c);
      const fill = depot.mesh(displayMat);
      fill.geometry.rotateY(Math.PI/2).translate(BINH_TAY.x0,floor,z);
      pieces.push(fill.geometry);
    } else if (bay.kind === "cloth") {
      // Rows of fabric rolls and short loose ends taped over the top rail.
      for (let j = 0; j < 6; j++) {
        const u = -1.10 + j * .43;
        const length = .29 + j % 3 * .10;
        const fabric = new T.BoxGeometry(.025, length, .32 + j % 2 * .045)
          .rotateZ(-.13 - j % 3 * .06).rotateX(j % 2 ? -.08 : .06)
          .translate(BINH_TAY.x0 + .370, floor + 2.30 - length/2, z + u);
        tintPart(fabric, colors[(j+2)%5]);
        part(.389, 2.34-length, u, .012, .025, .29, colors[(j+1)%5]);
      }
    }
    const goods = new T.Mesh(mergeGeometries(pieces), displayMat);
    stock.add(goods);
    for (const piece of pieces) piece.dispose();
    bindBinhTayTrading(hall, bay.index, open => {
      stock.visible = open > 0;
      blind.scale.y = 1 - open * .93;
      blind.updateMatrix(); // Static district matrices can be frozen.
    });
  }
  batch(signGroup);
}
