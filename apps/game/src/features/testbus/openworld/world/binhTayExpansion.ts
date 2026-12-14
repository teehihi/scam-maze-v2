import { mountStallCart } from "./binhTayStallCarts";
import { binhTayMerchantRole } from "./binhTayMerchantRoster";
import { makeIndoorStall, makeIndoorStallRuntime, reserveBinhTayCollider } from "./binhTayIndoorStalls";
import * as T from "three";
import { rect, type Solid } from "../simulation/boarding";
import { batch, box, label, material, plane } from "../simulation/scene-kit";
import { createWorldFacadePBR, injectTropicalWeathering } from "./pbrTextures";
import type { AnnexMeatBay } from "./binhTayAnnexMeat";
import { buildBinhTayHipRoof } from "./binhTayMarket";
import { binhTayShedHeight, buildBinhTayStreetCanopy, decorateBinhTayArcade } from "./binhTayStreetArchitecture";
import { BINH_TAY } from "./binhTaySite";
import { BINH_TAY_FRESH_BAYS, BINH_TAY_FRESH_BENCH_X, BINH_TAY_SUPPORT_BAYS } from "./binhTayVendorLayout";
import { binhTayDryFloorTint, BINH_TAY_FLOOR_AGE_GLSL } from "./binhTayAnnexFloor";
import { BINH_TAY_FLOOR_REPEAT_METRES } from "./binhTayAisleLight";
import { SOUTH_BEAMS } from "./binhTaySouthLight";
import { createAnnexStock, mountBinhTayAnnexMerchants, mountBinhTayAnnexWallStock, mobileBinhTayStock, mountBinhTayInfillMerchants, type InfillMerchBay } from "./binhTayAnnexMerchants";
import {
  BINH_TAY_SOUTH_BAYS,
  type BinhTayLayout, BINH_TAY_ANNEX_DATUM, BINH_TAY_ANNEX_INDOORS, BINH_TAY_ENTRY_BLEND_Z, binhTayAnnexProfileY, subtractMarketFloor, BINH_TAY_INFILL, BINH_TAY_NEW_COURT, BINH_TAY_ANNEX_EAST_PASSAGE, BINH_TAY_EXPANSION_PARCELS, BINH_TAY_EXPANSION_WINGS, BINH_TAY_TON_THAT_TUNG_ENTRY, BINH_TAY_SOUTH_HALL_ENTRY, BINH_TAY_SOUTH_TRADE_ROWS,
} from "./binhTayExpansionPlan";

const GROUND = .021;
// Generated pedestrian paving reaches curb height and otherwise covers the
// annex floor. Keep the raised material inside the market, off public roads.
// The daylight multiplier also follows the market clock. The stone color is
// baked into a tiny repeatable atlas, leaving one draw call for the whole court.
const SLAB_X=.52, SLAB_Z=.34;
function courtyardFinish() {
  const walk=new T.MeshStandardMaterial({color:0xa3aaae,side:T.DoubleSide,roughness:.86});
  const stone=walk.clone();
  for (const material of [walk,stone]) {
    material.userData.saigonGround = true;
    injectTropicalWeathering(material, "floor", .78);
  }
  const size=128;
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=y<64?0:1;
    const u=(x+row*32)%size;
    const v=y%64;
    const slab=Math.floor(u/64)+row*2;
    const joint=u%64<2||v<2;
    let n=Math.imul(x+1,73856093)^Math.imul(y+1,19349663);
    n^=n>>>13;
    const mottling=Math.round(3*Math.sin(x*.19+y*.13)+2*Math.cos(x*.31-y*.27));
    const gray=joint?128+(n&7):[167,173,162,170][slab]+mottling+(n&7)-3;
    pixels.set([gray-4,gray+2,gray+4,255],(y*size+x)*4);
  }
  const map=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  stone.map=map;
  stone.name="BinhTay-annex-grey-stone";
  const twilightTint=new T.Color(0xb5a89e);
  // Leave most of the falloff to the same skylight and artificial sources as the hall.
  const nightTone=new T.Color(0x90989e);
  const daylightWalk=new T.Color(0xa3aaae);
  const daylightStone=new T.Color(0xffffff);
  function setPavingHour(hour:number) {
    const sun=Math.max(0,Math.sin((hour-6)*Math.PI/12));
    const twilight=4*sun*(1-sun);
    walk.color.copy(nightTone).lerp(daylightWalk,Math.sqrt(sun)).lerp(twilightTint,twilight*.12);
    stone.color.copy(nightTone).lerp(daylightStone,Math.sqrt(sun)).lerp(twilightTint,twilight*.12);
  }
  setPavingHour(12);
  return {walk,stone,setPavingHour};
}

function buildStaggeredCourt(material:T.MeshStandardMaterial) {
  const geo=stoneGeometry(BINH_TAY_NEW_COURT);
  const pos=geo.getAttribute("position"),uv=geo.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/(2*SLAB_X),-pos.getZ(i)/(2*SLAB_Z));
  const court=new T.Mesh(geo,material);
  court.name="BinhTay-annex-court-pavers";
  court.userData.keepDraftNative = true;
  court.receiveShadow = true;
  // This single slab is already gated by district streaming.
  court.frustumCulled=false;
  court.renderOrder=999;
  return court;
}

function stoneGeometry({x0,x1,z0,z1}:{x0:number;x1:number;z0:number;z1:number}, y=BINH_TAY_ANNEX_DATUM){
  const blendEdge=BINH_TAY_ENTRY_BLEND_Z;
  const geometry = new T.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/2.3),z0<blendEdge&&z1>blendEdge?2:1);
  geometry.rotateX(-Math.PI/2);
  geometry.translate((x0+x1)/2,y,(z0+z1)/2);
  const pos=geometry.getAttribute("position");
  for(let i=0;i<pos.count;i++){
    let z=pos.getZ(i);
    if(z0<blendEdge&&z1>blendEdge&&Math.abs(z-(z0+z1)/2)<1e-4){z=blendEdge;pos.setZ(i,z);}
    pos.setY(i,binhTayAnnexProfileY(z));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const WING_HEIGHT = 4.42;

export function buildBinhTayExpansion(root: T.Group, solids: Solid[], tiles: T.Material, indoorFloor: T.MeshStandardMaterial, layout?: BinhTayLayout) {
  const indoors = layout?.indoors ?? BINH_TAY_ANNEX_INDOORS;
  const southShift = layout?.southShift ?? 0;
  // The old clock-gate hall still owns the story; these are the publicly walkable annexes.
  const paving = new T.Group();
  paving.name = "BinhTay-market-expansion-paving";
  root.add(paving);
  const {walk,stone,setPavingHour}=courtyardFinish();
  const cuts=[{x0:BINH_TAY.x0,x1:BINH_TAY.x1,z0:BINH_TAY.z0,z1:BINH_TAY.z1},...indoors,BINH_TAY_NEW_COURT];
  const outdoor=cuts.reduce((areas,cut)=>areas.flatMap(r=>subtractMarketFloor(r,cut)),[...BINH_TAY_EXPANSION_PARCELS] as Array<{x0:number;x1:number;z0:number;z1:number}>);
  for (const parcel of outdoor) {
    const slab = new T.Mesh(stoneGeometry(parcel),walk);
    slab.receiveShadow = true;
    paving.add(slab);
  }
  // Only the approved inner square and its immediate walking margin sit above
  // the generated pavement. Keep the cross street to the north and the open
  // edges of the parcel at their surveyed heights.
  root.add(buildStaggeredCourt(stone));

  // Reuse the old hall's terrazzo texture at physical scale, but the annex
  // gets its own darker stall-side wear and never mutates the story hall floor.
  const indoorTiles=indoors.flatMap((r,i)=>
    indoors.slice(0,i).reduce((areas,cut)=>areas.flatMap(tile=>subtractMarketFloor(tile,cut)),[r] as Array<{x0:number;x1:number;z0:number;z1:number}>));
  const marketWorn = typeof location === "undefined" || new URLSearchParams(location.search).get("marketFinish") !== "0";
  const annexTerrazzo = marketWorn ? indoorFloor.clone() : indoorFloor;
  if (marketWorn) {
    const weather = indoorFloor.onBeforeCompile;
    annexTerrazzo.customProgramCacheKey = () => "binh-tay-aged-terrazzo-v2";
    annexTerrazzo.onBeforeCompile = (shader, renderer) => {
      weather.call(annexTerrazzo, shader, renderer);
      shader.vertexShader = "varying vec2 vBinhTayFloorXZ;\n" + shader.vertexShader.replace(
        "#include <project_vertex>", "#include <project_vertex>\nvBinhTayFloorXZ=(modelMatrix*vec4(transformed,1.)).xz;");
      shader.fragmentShader = "varying vec2 vBinhTayFloorXZ;\n"+BINH_TAY_FLOOR_AGE_GLSL+shader.fragmentShader.replace(
        "#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=marketOldTerrazzo(vBinhTayFloorXZ,diffuseColor.rgb);");
    };
  }
  for (const { x0,x1,z0,z1 } of indoorTiles) {
    const floor=new T.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/1.0),Math.ceil((z1-z0)/1.45));
    floor.rotateX(-Math.PI/2);
    floor.translate((x0+x1)/2,BINH_TAY_ANNEX_DATUM,(z0+z1)/2);
    const pos=floor.getAttribute("position"), uv=floor.getAttribute("uv");
    const color=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      color.set(binhTayDryFloorTint(x,z,layout?.south),i*3);
      uv.setXY(i,x/BINH_TAY_FLOOR_REPEAT_METRES,-z/BINH_TAY_FLOOR_REPEAT_METRES);
    }
    floor.setAttribute("color",new T.BufferAttribute(color,3));
    const mesh=new T.Mesh(floor,annexTerrazzo);
    mesh.receiveShadow=true;
    paving.add(mesh);
  }

  const wings = new T.Group();
  wings.name = "BinhTay-market-expansion-wings";
  root.add(wings);
  const plaster = createWorldFacadePBR("painted_plaster_wall", "#c6a678", 2.35, .56, .93);
  const pier = createWorldFacadePBR("painted_plaster_wall", "#d8c6a5", 2.35, .49, .94);
  const base = createWorldFacadePBR("concrete_wall_007", "#9c9988", 1.9, .58, .96);
  const jade = material(0x4c655c, .89, .12);
  const gray = material(0x696b61, .86, .18);
  const iron = material(0x484a42, .82, .23);
  const trim = material(0xa18859, .94);
  const soot = material(0x796b56, .98);
  const timber = material(0x645443, .92);
  const carton = material(0xa68b60, .95);
  const paper = material(0x8d775f, .97);
  const tarp = material(0x65746a,.97);
  const canvas = material(0x857b62,.97);
  const bins = [material(0x595f47, .91), material(0x7f594a, .93), material(0x63665b, .91)];
  const part = (p: [number, number, number], size: [number, number, number], mat: T.Material, collides = false) => {
    const shape = box(wings, p, size, mat);
    if (collides) solids.push(rect(p[0], p[2], size[0], size[2]));
    return shape;
  };

  const roofEdge = material(0x9d784d, .83);
  const roofRidge = material(0x724834, .91);
  const timberCeiling = material(0x695745, .92);
  const ventilator = material(0x4f4637, .94);
  const transom = material(0xaf8858, .93);
  const meatBays: AnnexMeatBay[] = [];
  const stallBoards: { x: number; z: number; y: number; w: number; yaw: number; name: string; code: string }[] = [];
  const traces = new T.Group();
  traces.name = "BinhTay-expansion-wayfinding";
  root.add(traces);
  const tubeGlass = new T.MeshStandardMaterial({
    color: 0xd3cfc1, emissive: 0xdcd1b3, emissiveIntensity: 1.20, roughness: .73,
  });

  // Match the old hall's authentic silhouette: hipped, gently lifted tile eaves
  // and separate high vent roofs. Tile scale, material and curvature are shared.
  function hip(x0: number, x1: number, z0: number, z1: number, low: number, rise: number, upturn=.26, ventZ?: readonly [number, number]) {
    buildBinhTayHipRoof(wings, (x0+x1)/2, (z0+z1)/2, x1-x0, z1-z0,
      low, rise, upturn, tiles, roofEdge, roofRidge, { castShadow:true, ventZ });
  }

  // The stepped top tier protects real open transom slots against rain.
  // Its warm dark trim is an architectural air shaft, not a strip of shiny glass.
  function raisedVent(x: number, z0: number, z1: number, bottom: number, roof: number) {
    const width=3.44, run=z1-z0, z=(z0+z1)/2;
    for (const px of [x-width/2+.30,x+width/2-.30]) {
      part([px,bottom,z],[.15,.16,run-.23],timberCeiling);
      part([px,roof-.08,z],[.16,.17,run-.23],timberCeiling);
      const rows=Math.ceil(run/1.85);
      for(let i=0;i<rows;i++) {
        const pos=z0+.76+i*(run-1.52)/(rows-1);
        part([px,(bottom+roof)/2,pos],[.14,roof-bottom,.19],transom);
        part([px,(bottom+roof)/2,pos+.39],[.065,(roof-bottom)*.71,.09],ventilator);
      }
    }
    hip(x-width/2,x+width/2,z0,z1,roof,.69,.205);
  }

  // Draw the visible masonry ring, never put a collider through the opening.
  // The entry's plan width and supporting piers stay where the parcel test put them.
  function arch(x: number, y: number, z: number, half: number, rise: number, thickness: number, depth: number, surface: T.Material) {
    const shape=new T.Shape();
    for(let i=0;i<=14;i++) {
      const a=i*Math.PI/14, px=Math.cos(a)*(half+thickness), py=Math.sin(a)*(rise+thickness);
      if(i===0)shape.moveTo(px,py);else shape.lineTo(px,py);
    }
    for(let i=14;i>=0;i--) {
      const a=i*Math.PI/14;
      shape.lineTo(Math.cos(a)*half,Math.sin(a)*rise);
    }
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1,curveSegments:2});
    geo.translate(x,y,z-depth/2);
    const mesh=new T.Mesh(geo,surface);
    mesh.receiveShadow=true;
    mesh.castShadow=true;
    wings.add(mesh);
  }
  function marketWayfinding(text: string, subtitle: string) {
    return label(768, 152, ctx => {
      ctx.fillStyle="#56382b"; ctx.fillRect(0,0,768,152);
      ctx.strokeStyle="#bda575"; ctx.lineWidth=3; ctx.strokeRect(8,8,752,136);
      ctx.textAlign="center"; ctx.fillStyle="#eee1c1";
      ctx.font="bold 62px Georgia, serif"; ctx.fillText(text,384,86,704);
      ctx.font="bold 25px sans-serif"; ctx.fillText(subtitle,384,124,685);
    });
  }
  function wall(x0: number, x1: number, z: number, mat = plaster) {
    const w = x1 - x0, center = (x0 + x1) / 2;
    part([center, GROUND + WING_HEIGHT / 2, z], [w,WING_HEIGHT,.32], mat, true);
    part([center, GROUND + .30, z], [w,.60,.39], base);
  }
  const xWall = (x: number, z0: number, z1: number) => {
    const d = z1 - z0, mid = (z0 + z1) / 2;
    part([x, GROUND + WING_HEIGHT / 2, mid], [.32,WING_HEIGHT,d], plaster, true);
    part([x, GROUND + .30, mid], [.38,.6,d], base);
  };
  const column = (x: number, z: number, thick = .46) => {
    part([x, GROUND + WING_HEIGHT / 2, z], [thick,WING_HEIGHT,thick], pier, true);
    part([x, GROUND + .28, z], [thick+.09,.56,thick+.09], base);
    part([x, WING_HEIGHT-.24, z], [thick+.12,.19,thick+.12], trim);
  };
  function stock(x: number, z: number, n: number, detailed=false, indoors=false, tradeFront=0) {
    // Reused boxes and produce bins sit in the bay, never the travel spine.
    const w = 1.36 + (n % 2) * .23, d = .69 + (n % 3) * .084;
    const top=indoors?.849:.491;
    part([x,top-.045,z], [w,.09,d], timber, true);
    if(indoors && tradeFront) {
      // Pilot the south aisle seen in the review photo, not the distant north
      // infill. Furniture becomes a built-in selling counter at the same edge.
      // All additions stay in the original counter collision rectangle.
      const floor=BINH_TAY_ANNEX_DATUM, sill=.071;
      const front=x+tradeFront*(w/2-.039);
      if(n%3===1){
        part([x,floor+.28,z],[w-.15,.56,d-.11],jade);
        for(const v of [-.27,.24]){
          part([front,floor+.30,z+d*v],[.032,.49,d*.44],gray);
          part([front+tradeFront*.017,floor+.465,z+d*v],[.014,.022,d*.20],iron);
        }
      }else{
        part([x-tradeFront*.215,floor+.289,z],[w-.43,.578,d-.078],timber);
        part([front,floor+.13,z],[.052,.22,d-.095],soot);
        part([front,floor+.46,z],[.049,.154,d-.092],n%2?gray:jade);
        part([front-tradeFront*.17,floor+.243,z],[.348,.037,d-.09],trim);
        for(const v of [-1,1])part([x,floor+.29,z+v*(d/2-.022)],[w-.014,.58,.038],timber);
      }
      part([x,floor+sill/2,z],[w-.066,sill,d-.071],iron);
      part([front,top-.06,z],[.039,.064,d-.029],trim);
    } else if(indoors) {
      for(const dx of [-w*.43,w*.43])for(const dz of [-d*.40,d*.40])
        part([x+dx,(top-.08)/2,z+dz],[.064,top-.08,.056],iron);
      part([x,.284,z],[w*.86,.053,d*.89],trim);
      part([x,top-.133,z],[w+.021,.095,d+.014],soot);
    } else {
      for (const dx of [-w*.39,w*.39])
        part([x+dx,.21,z], [.076,.42,d*.75], iron);
    }
    if (!detailed) {
      part([x+w*.25,.63,z-.075], [.59,.284,.40], n % 2 ? bins[n % bins.length] : carton);
      part([x-w*.29,.62,z+.064], [.42,.257,.39], bins[(n+1) % bins.length]);
      if (n % 3) part([x+w*.25,.87,z-.069], [.47,.23,.34], carton);
    }
    if (n % 2 === 0) {
      part([x+.42,.12,z+.37], [.56,.23,.51],paper,true);
      part([x+.41,.29,z+.36], [.48,.13,.43],carton);
      part([x+.44,.366,z+.36], [.12,.027,.43],timber);
    }
  }
  function publicPortal(x: number, half: number, z: number, street: boolean) {
    for (const side of [-1,1]) {
      const px = x + side*(half+.21);
      column(px,z,.52);
      part([px,2.83,z],[.73,.19,.68],pier);
      part([px,3.00,z],[.65,.14,.62],trim);
    }
    arch(x,2.97,z,half,.58,.265,.56,pier);
    part([x,4.06,z],[half*2+.62,.49,.45],plaster);
    part([x,4.29,z],[half*2+.78,.12,.59],trim);
    if (!street) return;
    // The side gate keeps the one original clock tower unique. It borrows its
    // plaster arch, shaded capitals and stacked âm-dương eaves, not the clock.
    hip(x-half-.84,x+half+.84,z-1.40,z+1.38,4.51,1.21,.36);
    const xPanel=half*2+.34;
    part([x,5.33,z-.04],[xPanel,.43,.42],plaster);
    part([x,5.56,z+.02],[xPanel+.15,.13,.51],pier);
    hip(x-half-.34,x+half+.34,z-.83,z+.83,5.62,.65,.265);
    plane(traces,[x,4.045,z+.232],[4.16,.69],
      marketWayfinding("CHỢ BÌNH TÂY","CỬA BÊN · TÔN THẤT TÙNG")).name="BinhTay-TonThatTung-side-door-sign";
  }

  // Overhead structure is grouped with the wing, preserving the collision plan.
  // Each bay has concrete beams, a warm fluorescent tube and a services run.
  function marketAisleCeiling(x0: number, x1: number, z0: number, z1: number, step: number, y: number) {
    for(let z=z0;z<z1;z+=step) {
      part([(x0+x1)/2,y,z],[x1-x0,.30,.27],pier);
      part([(x0+x1)/2,y-.19,z],[1.94,.085,.15],iron);
      part([(x0+x1)/2,y-.232,z],[1.76,.032,.063],tubeGlass);
    }
    part([x0+.46,y-.06,(z0+z1)/2],[.088,.075,z1-z0],roofRidge);
    part([x1-.53,y-.18,(z0+z1)/2],[.036,.036,z1-z0],iron);
  }
  // Keep modular trade stalls attached to one continuous house structure.
  // Flush pilasters and dimensional shutters read as market shopfronts, leaving
  // the goods at their original support positions and preserving the walking lane.
  const interiorColours=[material(0xb49069,.94),material(0x9c9882,.94),material(0x8e9483,.96)];
  const rollingStalls = layout ? makeIndoorStallRuntime(root, solids, BINH_TAY_ANNEX_DATUM, [jade, gray, iron]) : undefined;
  function indoorShopRow(x: number, frontDirection: number, slots: readonly number[], variant: "south" | "west") {
    const finishes=layout && marketWorn && variant==="south" ? [plaster,base,pier] : interiorColours;
    const count=slots.length, first=slots[0]-(slots[1]-slots[0])*.46;
    const last=slots[count-1]+(slots[count-1]-slots[count-2])*.46;
    const back=x-frontDirection*2.13;
    const along = (a: number, b: number, y: number, h: number, side: number, depth: number, mat: T.Material) =>
      part([side,y,(a+b)/2],[depth,h,b-a],mat);
    const front=x+frontDirection*.15;
    const openSigns = variant === "west"
      ? frontDirection>0 ? ["ĐÓNG KIỆN","KHO THÙNG","LẤY HÀNG","HÀNG SỈ"] : ["HÀNG KHÔ","MỨT · TRÀ","GIA VỊ","HẠT KHÔ"]
      : frontDirection>0 ? ["GIA DỤNG","ĐỒ BẾP","CHÉN DĨA","ĐỒ MEN"] : ["TRÀ KHÔ","GIA VỊ","HẠT KHÔ","BÁNH · MỨT"];
    along(first,last,1.433,2.78,back,.135,finishes[frontDirection>0?0:1]);
    solids.push(rect(back,(first+last)/2,.135,last-first));
    along(first,last,2.89,.18,front,.20,trim);
    along(first,last,3.043,.092,front+frontDirection*.055,.129,roofRidge);
    const pierWidth = .195;
    const pierZ = (i: number) => i===0 ? first : i===count ? last : (slots[i-1]+slots[i])*.5;
    for(let i=0;i<=count;i++){
      const z=pierZ(i);
      part([front,1.40,z],[.22,2.8,pierWidth],pier,true);
      part([front-frontDirection*.79,1.44,z],[1.50,2.38,.135],finishes[i%3],true);
      if (variant==="south" && layout && marketWorn)
        part([front-frontDirection*.79,.352,z],[1.50,.365,.146],base);
      part([front, .41,z],[.26,.81,.217],base);
    }
    for(const [i,z] of slots.entries()) {
      const spacing=i+1<count?slots[i+1]-z:z-slots[i-1];
      // Occupied rear shelf volumes remain behind the selling counter.
      if (variant === "south" || frontDirection < 0) {
        const offset=rollingStalls?1.47:.98;
        solids.push(rect(front-frontDirection*offset,z-.12,.39,2.68));
      }
      const code = `${variant === "west" ? "D" : "E"}${String(i + 1 + (frontDirection > 0 ? 0 : count)).padStart(2, "0")}`;
      stallBoards.push({
        x:front+frontDirection*.12,y:2.734,z:z-.12,w:1.44+i%3*.2,yaw:frontDirection*Math.PI/2,
        name: (layout && binhTayMerchantRole(code)?.sign) || openSigns[(i+(frontDirection>0?0:2))%openSigns.length],
        code,
      });
      // Less than a third of stalls have a partly lowered entrance. The
      // cooler used-metal colors let stocked/open bays look visibly different.
      const lowered=i%3===1, zWidth=Math.min(3.8,spacing-.93);
      const blindHeight=lowered?.66:.19, blindY=2.69-blindHeight*.5;
      if (rollingStalls) {
        const category = variant === "west" ? (frontDirection > 0 ? "backstock" : "wholesale")
          : (frontDirection > 0 ? "housewares" : "dry-goods");
        // The counter is not the midpoint of an asymmetric opening. Keep all
        // trading anchors and signs, but seat the hood and guides on both posts.
        const left = pierZ(i) + pierWidth/2, right = pierZ(i+1) - pierWidth/2;
        const opening = { z: (left+right)/2, width: right-left };
        rollingStalls.register(makeIndoorStall(code, category, i, frontDirection, front, z, zWidth), i, opening);
        part([front,2.72,opening.z],[.139,.083,opening.width],i%2?gray:jade);
      } else {
        part([front,blindY,z],[.075,blindHeight,zWidth],i%2?gray:jade);
        const rows=lowered?8:2;
        for(let j=0;j<rows;j++)part([front+frontDirection*.05,2.67-j*.080,z],[.026,.016,zWidth],iron);
        part([front+frontDirection*.032,2.69-blindHeight,z],[.105,.043,zWidth],jade);
      }
      if ((i + Number(frontDirection < 0)) % 3 === 0) {
        // Fold-flat fabric at selected stalls; the billboard and the shutter
        // remain readable and the next unit need not look like a clone.
        const shadeWidth=Math.min(2.68,zWidth-.15);
        for(let k=0;k<13;k++){
          const pz=z+(k-6)*shadeWidth/13;
          const stripe=k%2 ? canvas : (variant==="west"?tarp:jade);
          const slant=part([front+frontDirection*.271,2.42,pz],[.54,.041,shadeWidth/13],stripe);
          slant.rotation.z=frontDirection*-.16;
          part([front+frontDirection*.528,2.325,pz],[.046,.115,shadeWidth/13],stripe);
        }
      }
    }
  }

  const { west, canopy } = BINH_TAY_EXPANSION_WINGS;
  const south = layout?.south ?? BINH_TAY_EXPANSION_WINGS.south;
  const entry = BINH_TAY_TON_THAT_TUNG_ENTRY;
  xWall(south.x0,south.z0,south.z1);
  const eastPassage = BINH_TAY_ANNEX_EAST_PASSAGE;
  xWall(south.x1,south.z0,eastPassage.z0);
  xWall(south.x1,eastPassage.z1,south.z1);
  part([south.x1,3.91,(eastPassage.z0+eastPassage.z1)/2],
    [.42,1.03,eastPassage.z1-eastPassage.z0],pier);
  for (const z of [south.z1,south.z0]) {
    wall(south.x0,entry.x-entry.half,z);
    wall(entry.x+entry.half,south.x1,z);
    publicPortal(entry.x,entry.half,z,z===south.z1);
  }
  // A deep shaded arcade reads at pedestrian height, with stone plinths
  // and recessed shop doors instead of a sheet-metal warehouse frontage.
  const streetZ=south.z1;
  const arcadeBays=[-73.4,-68.6,-54.3,-49.0];
  for (const [i,x] of arcadeBays.entries()) {
    column(x-1.69,streetZ+.18,.31);
    column(x+1.69,streetZ+.18,.31);
    part([x,1.42,streetZ+.182],[3.16,2.68,.11],soot);
    part([x,1.39,streetZ+.239],[2.83,2.32,.102],i%2===0?jade:gray);
    for (let j=0;j<14;j++)
      part([x,.31+j*.162,streetZ+.295],[2.82,.022,.026],iron);
    arch(x,2.43,streetZ+.284,1.46,.43,.16,.20,pier);
    part([x,3.17,streetZ+.194],[1.85,.35,.05],soot);
    for(let l=0;l<8;l++)
      part([x+(l-3.5)*.224,3.17,streetZ+.226],[.087,.35,.058],transom);
    part([x,3.40,streetZ+.271],[2.06,.075,.17],trim);
  }
  decorateBinhTayArcade(wings,streetZ,arcadeBays,{lintel:pier,recess:soot,slats:jade,sill:trim});
  for (const [a,b] of [[south.x0,entry.x-entry.half-.52], [entry.x+entry.half+.52,south.x1]]) {
    hip(a-.28,b+.09,streetZ-.32,streetZ+1.52,3.43,.61,.20);
    part([(a+b)/2,4.29,streetZ+.206],[b-a,.17,.24],pier);
    part([(a+b)/2,3.67,streetZ+.214],[b-a,.14,.22],trim);
  }
  hip(south.x0-.44,south.x1+.47,south.z0-.44,south.z1+.53,4.48,2.43,.42,[south.z0+6.6,south.z1-6.3]);
  raisedVent(entry.x,south.z0+5.8,south.z1-5.5,6.1,7.29);
  // Broad two-way walk stays centered, with moderately narrow shutter spans
  // on the parallel trade fronts instead of tables set against blank walls.
  const southSlots=BINH_TAY_SOUTH_BAYS.map(z=>z+southShift).reverse();
  const runs=BINH_TAY_SOUTH_TRADE_ROWS;
  const wares=createAnnexStock(southShift, !!layout && marketWorn);
  indoorShopRow(runs.housewares-.7,1,southSlots,"south");
  indoorShopRow(runs.dry+.72,-1,southSlots,"south");
  marketAisleCeiling(runs.housewares-.7,runs.dry+.72,
    south.z0+SOUTH_BEAMS.offset,south.z1-SOUTH_BEAMS.end,SOUTH_BEAMS.step,3.89);
  // Brackets above the shutter carry narrow diffusers over the actual worktops.
  // Use the existing iron and tube batches, including on the software renderer.
  if (layout && marketWorn) {
    // Seat each formerly floating crossbeam on the row headers. The exposed
    // iron knees stop above the signs and leave the vent slot clear.
    for (let z=south.z0+SOUTH_BEAMS.offset; z<south.z1-SOUTH_BEAMS.end; z+=SOUTH_BEAMS.step) {
      for (const [x,facing] of [[runs.housewares-.55,1],[runs.dry+.57,-1]]) {
        part([x,3.41,z],[.195,.71,.19],pier);
        const brace=part([x+facing*.35,3.48,z],[.92,.064,.082],iron);
        brace.rotation.z=facing*.64;
        part([x+facing*.07,3.68,z],[.39,.13,.26],base);
      }
    }
    for (const {x,y,z,length,facing} of wares.lights) {
      for (const end of [-1,1]) {
        const anchor=z+end*length*.39;
        part([x-facing*.45,2.94,anchor],[.94,.032,.034],iron);
        part([x,(2.94+y)/2,anchor],[.014,2.94-y,.014],iron);
        part([x,y,z+end*(length/2+.014)],[.10,.067,.032],iron);
      }
      part([x,y+.041,z],[.124,.042,length+.05],gray);
      part([x,y,z],[.068,.048,length],tubeGlass);
    }
  }
  const sackShape=marketWorn?new T.LatheGeometry([
    new T.Vector2(.0,0),new T.Vector2(.35,.015),new T.Vector2(.51,.115),new T.Vector2(.50,.42),
    new T.Vector2(.42,.68),new T.Vector2(.36,.78),new T.Vector2(.14,.90),new T.Vector2(.12,.98),
    new T.Vector2(.20,1.04),new T.Vector2(0,1.025),
  ],9):null;
  const sackMat=marketWorn?createWorldFacadePBR("concrete_wall_007","#91876c",.7,.31,.97):null;
  const crateRim=material(0x4c5d55,.91);
  const reserveStock=(x:number,z:number,face:number,seed:number)=>{
    // Empty cartons in a display window are not the scene: these are stock
    // ready to sell or replenish, within each stall’s own side boundary.
    const y=BINH_TAY_ANNEX_DATUM;
    if(face<0 && sackShape && sackMat) {
      for(let j=0;j<2+(seed%2);j++){
        const h=.38+((seed+2*j)%4)*.079, wx=.43+.035*(j%2);
        const b=new T.Mesh(sackShape.clone(),sackMat);
        b.scale.set(wx,h,.44);
        b.rotation.set(.06*Math.cos(j+seed),.24*j+.05*seed,.059*Math.sin(3*j+seed));
        b.position.set(x+(j%2)*.14,y,z+j*.412);
        wings.add(b);
      }
      solids.push(rect(x+.04,z+.20,.50,.87+.32*(seed%2)));
    } else {
      for(let j=0;j<2;j++){
        const cz=z+j*.45, h=.27+.14*(seed%2);
        part([x,y+h/2,cz],[.49,h,.414],j%2?jade:gray,true);
        part([x,y+h+.044,cz],[.50,.065,.42],crateRim);
        for(let q=0;q<3;q++){
          const dx=(q%2-.5)*.151, dz=(q-1)*.102;
          part([x+dx,y+h+.088+.015*q,cz+dz],[.125,.108,.107],(q+seed)%2?paper:carton);
        }
      }
    }
  };
  const newFronts=!rollingStalls&&marketWorn&&typeof location!=="undefined" && new URLSearchParams(location.search).get("stallFrontMix")==="1";
  const shutterBlue=createWorldFacadePBR("concrete_wall_007","#546260",1.15,.22,.92);
  const shutterGrey=createWorldFacadePBR("concrete_wall_007","#7f7e70",1.05,.23,.92);
  for (const [i,z] of [...southSlots].reverse().entries()) {
    const pilot = i < 2 &&
      (typeof location==="undefined" || new URLSearchParams(location.search).get("marketFront")!=="0");
    if (!rollingStalls) {
      stock(runs.housewares,z,i,true,true,pilot?1:0);
      stock(runs.dry,z,i+4,true,true,pilot?-1:0);
    }
    if(marketWorn && !rollingStalls){
      // Occupied wholesale bays have a side worktop joining front and back.
      // Keep its outside edge behind the counter and leave the other side open.
      const linked=[
        [runs.housewares,1,i,i%2===0?-.46:.43],
        [runs.dry,-1,i+4,i%2===0?.48:-.44],
      ] as const;
      for(const [x,face,seed,dz] of linked){
        if(newFronts && ((face===1&&i===1)||(face===-1&&i===2))){
          // Corrugated door comes down ahead of the merchandise, not through it.
          // The outer edge stays aligned with the existing counter footprint.
          const edge=x+face*(.70+(seed%2)*.10);
          const shutterWidth=face===1?3.1:2.72;
          const floor=BINH_TAY_ANNEX_DATUM, low=floor+.025, high=2.57;
          const panel=new T.PlaneGeometry(shutterWidth,high-low,9,80);
          const pos=panel.getAttribute("position");
          for(let k=0;k<pos.count;k++){
            const y=pos.getY(k),u=pos.getX(k);
            pos.setZ(k,.010*Math.cos((y-low)*90)+.006*Math.sin(u*9+y*6));
          }
          panel.rotateY(face*Math.PI/2);
          panel.translate(edge,(high+low)/2,z);
          panel.computeVertexNormals();
          const shutter=new T.Mesh(panel,face===1?shutterBlue:shutterGrey);
          shutter.receiveShadow=true;
          wings.add(shutter);
          for(const end of [-1,1]){
            part([edge-face*.022,(high+low)/2,z+end*(shutterWidth/2+.022)],[.15,high-low,.055],iron,true);
            // Side returns conceal recessed stock without dividing the public aisle.
            part([edge-face*.51,(high+low)/2,z+end*(shutterWidth/2+.052)],[.93,high-low,.079],interiorColours[face===1?1:2]);
          }
          solids.push(rect(edge,z,.095,shutterWidth));
          part([edge+face*.012,low+.038,z],[.082,.073,shutterWidth+.09],iron);
          part([edge+.012*face,low+.108,z-.13],[.052,.065,.19],trim);
          continue;
        }
        if(newFronts && (i===0||i===1||i===2)){
          // A frame fixed within the side of the booth carries quick-pick stock.
          // One side remains open for the vendor and the customer edge does not move.
          const xx=x-face*.52, zz=z+(dz>0?1.20:-1.21), half=.52;
          const g=BINH_TAY_ANNEX_DATUM;
          for(const end of [-1,1])part([xx,g+.80,zz+end*half],[.38,1.60,.052],iron,true);
          for(let row=0;row<3;row++){
            const yy=g+.29+row*.49;
            part([xx,yy,zz],[.45,.035,half*2+.04],seed%3?gray:timber);
            part([xx+face*.222,yy+.011,zz],[.028,.053,half*2+.04],jade);
            for(let j=0;j<4+(seed+row)%2;j++){
              const h=.124+.043*((j*3+row+seed)%5);
              const pp=part([xx+Math.sin(j+seed)*.027,yy+.018+h/2,zz+(j-1.8)*.183],[.16,h,.14],(j+seed+row)%3===0?paper:((j+row)%2?carton:trim));
              pp.rotation.y=.13*Math.sin(j*2+row+seed);
            }
          }
          solids.push(rect(xx,zz,.45,half*2+.03));
        }
        const width=1.36+(seed%2)*.23;
        reserveStock(x-face*.54,z+(dz>0?1.05:-1.51),face,seed);
        const back=x-face*1.53;
        const near=x-face*(width/2-.11);
        const far=back+face*.18;
        const span=Math.abs(near-far), center=(near+far)/2;
        const y=BINH_TAY_ANNEX_DATUM;
        part([center,.805,z+dz],[span,.056,.39],seed%3?timber:gray,true);
        part([center,y+.16,z+dz],[span-.02,.042,.32],jade);
        for (const end of [near,far]) part([end,y+.31,z+dz],[.045,.62,.31],iron);
        if(seed%2){
          part([center,.964,z+dz+.032],[.39,.26,.279],carton);
          part([center-face*.031,1.113,z+dz+.025],[.22,.039,.19],paper);
        }else{
          part([center,.875,z+dz+.032],[.43,.083,.286],jade);
          for(let k=0;k<3;k++)part([center+face*(k-1)*.10,.947+(.021*(k%2)),z+dz],[.068,.063,.21],k%2?paper:trim);
        }
        // High overhead rail stops at each shutter; unobstructed headroom in aisle.
        part([near-face*.16,2.19,z],[.034,.052,Math.min(2.23,1.57+(seed%4)*.19)],iron);
        if(seed%3!==2)for(let k=0;k<4+(seed%3);k++){
          const zz=z+(k-2)*.219+Math.sin(k*2+seed)*.055;
          const h=.17+((k+seed)%4)*.061;
          const packet=part([near-face*.16,2.11-h/2,zz],[.115,h,.137],(k+seed)%3?paper:carton);
          packet.rotation.x=.10*Math.sin(k+seed);
        }
      }
    }

  }

  hip(west.x0-.38,west.x1+.48,west.z0-.36,west.z1+.45,4.48,2.22,.38,[west.z0+7.2,west.z1-7.8]);
  raisedVent((west.x0+west.x1)/2,west.z0+6.4,west.z1-7.0,5.9,7.04);
  marketAisleCeiling(-72.45,-63.44,west.z0+4.0,west.z1-.8,6.3,3.86);
  const westSlots=[-153.5,-147.1,-140,-133.8,-126.5,-120.2,-113.3];
  indoorShopRow(-72.04,1,westSlots,"west");
  indoorShopRow(-65.26,-1,westSlots.map(z=>z-1.18),"west");
  xWall(west.x0,west.z0+.1,west.z1-.1);
  wall(west.x0,west.x1,west.z0,pier);
  // Open east gallery; keep both ends connected to the public market path.
  for (const [i,z] of westSlots.entries()) {
    column(west.x1,z,.36);
    if (!rollingStalls) stock(west.x1-4.72,z-1.18,i+8,true,true);
    const bay=west.x0+3.08;
    part([bay,.42,z+.27],[2.2,.84,2.05],timber,true);
  }
  part([west.x1,4.37,(west.z0+west.z1)/2],[.32,.31,west.z1-west.z0],pier);
  part([west.x1+.04,4.23,(west.z0+west.z1)/2],[.39,.095,west.z1-west.z0],trim);
  const openWestBays=[-153.5,-147.1,-140,-133.8,-126.5,-120.2,-113.3];
  for(let i=1;i<openWestBays.length;i++) {
    const mid=(openWestBays[i-1]+openWestBays[i])/2;
    const half=(openWestBays[i]-openWestBays[i-1])/2-.18;
    // Side-facing arch (curve in the XZ gallery's vertical Z/Y section).
    const g=new T.Group();
    g.position.set(west.x1,3.00,mid);
    g.rotation.y=-Math.PI/2;
    const before=wings.children.length;
    arch(0,0,0,half,.66,.19,.35,pier);
    g.add(wings.children[before]);
    wings.add(g);
  }
  // Connect the market's two former standalone wings along its inner courtyard.
  // Roof and fascia bridge the gap continuously; posts occupy only the western
  // plaza margin and all travel stays on the existing (unchanged) site paving.
  const cloister={x0:-76.4,x1:-69.35,z0:west.z1-.42,z1:south.z0+.42};
  hip(cloister.x0-.18,cloister.x1+.33,cloister.z0,cloister.z1,3.87,1.23,.27);
  for(let z=cloister.z0+2.2;z<cloister.z1-1;z+=5.7) {
    for(const x of [cloister.x0+.38,cloister.x1-.28]) {
      part([x,1.91,z],[.33,3.82,.33],pier,true);
      part([x,.24,z],[.43,.48,.43],base);
    }
  }
  part([cloister.x1-.25,3.82,(cloister.z0+cloister.z1)/2],[.27,.19,cloister.z1-cloister.z0],trim);

  // Gates between expansion and legacy hall already exist; light overhead and
  // an architectural eyebrow make the route along the courtyard discoverable.
  const interior = BINH_TAY_SOUTH_HALL_ENTRY;
  const oldHallZ = BINH_TAY.z1;
  const link={x0:west.x1-.36,x1:interior.x-2.41,z0:oldHallZ-.62,z1:oldHallZ+2.28};
  hip(link.x0,link.x1,link.z0,link.z1,3.46,.91,.24);
  for(let x=link.x0+2.6;x<link.x1-.9;x+=4.7) {
    part([x,1.73,link.z1-.36],[.32,3.46,.32],pier,true);
    part([x,.23,link.z1-.36],[.44,.46,.44],base);
  }
  part([(link.x0+link.x1)/2,3.42,link.z1-.36],[link.x1-link.x0,.23,.22],trim);
  hip(interior.x-2.47,interior.x+2.47,oldHallZ+.06,oldHallZ+2.01,3.45,.76,.24);
  plane(traces,[interior.x,3.05,oldHallZ+.37],[2.65,.52],
    marketWayfinding("NHÀ LỒNG","LỐI VÀO KHU BÁN SỈ")).name="BinhTay-original-hall-wayfinding";


  // Analog of the fresh-food strip behind Bình Tây on Phan Văn Khỏe.
  // In-game parcel/roads are unchanged; leave the western side fully walkable.
  buildBinhTayStreetCanopy(wings,BINH_TAY_FRESH_BAYS.map(({z})=>z),tubeGlass);
  const zinc=material(0x777b72,.92,.14), rim=material(0x94978b,.84,.17);
  // Small repeatable wear map: long scuffs in the zinc and ingrained dirt,
  // not baked highlights. All three fish counters still share the material.
  const zincPixels=new Uint8Array(128*64*4);
  for(let v=0;v<64;v++)for(let u=0;u<128;u++){
    const hash=(Math.imul(u+19,374761393)^Math.imul(v+3,668265263))>>>0;
    const stain=Math.max(0,Math.sin(u*Math.PI/64+.6)*Math.cos(v*Math.PI/32-1.3));
    const scuff=.5+.5*Math.sin(v*Math.PI/8+Math.sin(u*Math.PI/64)*3.8);
    const g=Math.round(246-stain*62-scuff*11-((hash^(hash>>>11))&15));
    zincPixels.set([g,g,Math.max(0,g-4),255],(v*128+u)*4);
  }
  const zincFinish=new T.DataTexture(zincPixels,128,64,T.RGBAFormat);
  zincFinish.colorSpace=T.SRGBColorSpace;
  zincFinish.wrapS=zincFinish.wrapT=T.RepeatWrapping;
  zincFinish.magFilter=T.LinearFilter;
  zincFinish.minFilter=T.LinearMipmapLinearFilter;
  zincFinish.generateMipmaps=true;
  zincFinish.needsUpdate=true;
  zinc.map=zincFinish;
  const dark=material(0x494c42,.96), foam=material(0xb2ad97,.98);
  const fishSkin=[0x636e69,0x96998b,0x777d72].map(c=>material(c,.78,.12));
  const baskets=[material(0x414e45,.94),material(0x71634a,.94),material(0x6b4943,.96)];
  const blocks=material(0x854441,.92), meatCuts=material(0xac6558,.87), fat=material(0xb49277,.91);
  const eggs=[material(0xb89a77,.96), foam];
  const gutterBed=material(0x30342d,.96), grate=material(0x5c5d52,.86,.22);
  const washHose=material(0x4c6350,.92), washWater=material(0x46574c,.34,.08);
  const crushedIce=material(0xabb8b5,.48,.06), frost=material(0xc3cbc4,.60,.03);
  const fishGeometry=new T.SphereGeometry(1,9,5);
  const tailGeometry=new T.BufferGeometry();
  tailGeometry.setAttribute("position",new T.Float32BufferAttribute([0,0,0,-1,.12,-.72,-.82,0,0,0,0,0,-.82,0,0,-1,.12,.72],3));
  tailGeometry.computeVertexNormals();
  const fishTail=material(0x636e69,.84);
  fishTail.side=T.DoubleSide;
  const tubShell=new T.CylinderGeometry(.50,.39,1,16,1,true);
  const tubFloor=new T.CylinderGeometry(.41,.40,1,16);
  const tubRim=new T.TorusGeometry(.49,.017,4,16);
  tubRim.rotateX(-Math.PI/2);
  const mesh=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,s:[number,number,number],rot=0)=>{
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z); m.scale.set(...s); m.rotation.y=rot;
    wings.add(m);
  };
  const tubSides=baskets.map(b=>{const m=b.clone();m.side=T.DoubleSide;return m;});
  const tub=(x:number,y:number,z:number,w:number,d:number,h:number,i:number)=>{
    mesh(tubShell,tubSides[i],x,y+h/2,z,[w,h,d]);
    mesh(tubFloor,dark,x,y+.015,z,[w,.027,d]);
    mesh(tubRim,baskets[i],x,y+h,z,[w,1,d]);
  };
  const ground=BINH_TAY_ANNEX_DATUM;
  // Chips sit below the fish bellies; most of the ice is in one vendable
  // basin, with a few remaining chips scattered in the other trays.
  const iceChip=new T.DodecahedronGeometry(1);
  const putCrushedIce=(x:number,y:number,z:number,seed:number,count:number,spread:number)=>{
    for(let k=0;k<count;k++){
      const a=k*2.39996+seed, r=spread*Math.sqrt((k+.5)/count);
      const scale=.018+.014*((k*7+seed)%13)/12;
      mesh(iceChip,k%5===0?frost:crushedIce,x+r*Math.cos(a),y+.02*(k%3),z+r*.72*Math.sin(a),
        [scale*1.34,scale*.62,scale*.91],a);
    }
  };
  // The drain is built flush with the finished floor. The low dark insert
  // reads as the void between worn grate bars without changing step height
  // or casting a new district shadow.
  const addWashDrain=(x:number,z:number,wet:boolean)=>{
    const width=wet?.25:.19, length=wet?.56:.38;
    part([x,ground+.001,z],[width,.006,length],gutterBed);
    for(const side of [-1,1]){
      part([x+side*(width/2-.014),ground+.005,z],[.028,.010,length],grate);
      part([x,ground+.005,z+side*(length/2-.014)],[width,.010,.028],grate);
    }
    const bars=wet?8:5;
    for(let j=0;j<bars;j++)
      part([x,ground+.004,z+(j-(bars-1)/2)*(length-.06)/bars],[width-.052,.009,.021],grate);
    if(wet) {
      // Each wash bay sends water toward its own drain, not through the aisle.
      const run=1.22;
      part([x,ground+.0015,z+length/2+run/2],[.104,.004,run],gutterBed);
      for(const side of [-1,1])part([x+side*.054,ground+.002,z+length/2+run/2],[.022,.004,run],grate);
      part([x-.009,ground+.004,z+length/2+run*.39],[.024,.003,run*.66],washWater);
    }
  };
  const contactPos:number[]=[];
  const contactColor:number[]=[];
  const contact=(x:number,z:number,rx:number,rz:number,opacity:number,seed:number)=>{
    const point=(j:number,k:number)=>{
      const angle=j*Math.PI/8;
      const r=k*(1+.09*Math.sin(j*Math.PI/4+seed)+.06*Math.cos(j*3*Math.PI/8+seed));
      contactPos.push(x+Math.cos(angle)*rx*r,ground+.003,z+Math.sin(angle)*rz*r);
      contactColor.push(.14,.135,.112,k===0?opacity:k<1?opacity*.53:0);
    };
    for(let j=0;j<16;j++){
      point(j,0);point(j+1,.55);point(j,.55);
      point(j,.55);point(j+1,.55);point(j+1,1);
      point(j,.55);point(j+1,1);point(j,1);
    }
  };
  const bin=(x:number,z:number,y:number,w:number,d:number,h:number,mat:T.Material,closed=false)=>{
    part([x,y+.025,z],[w,.05,d],mat);
    for(const dx of [-1,1]) part([x+dx*(w-.05)/2,y+h/2,z],[.05,h,d],mat);
    for(const dz of [-1,1]) part([x,y+h/2,z+dz*(d-.05)/2],[w-.09,h,.05],mat);
    if(closed) part([x+.013,y+h,z],[w+.025,.042,d+.025],mat);
  };
  const bench=(x:number,z:number,w:number,d:number,top:number,mat:T.Material)=>{
    part([x,top-.038,z],[w,.076,d],mat,true);
    const h=top-ground-.06;
    for(const dx of [-1,1])for(const dz of [-1,1])
      part([x+dx*(w-.13)/2,ground+h/2,z+dz*(d-.18)/2],[.047,h,.045],iron);
    part([x,ground+.21,z],[w-.10,.045,d-.14],dark);
    contact(x,z,w*.87,d*.70,.56,z);
  };
  const freshStockStart=wings.children.length;
  const weatherCloth=[material(0x74705c,.99),material(0x8c7d68,.99),material(0x546366,.99)];
  // Mottle each sheet in fabric space so the tarp does not read as a solid
  // painted wall. Add faded woven stripes and hems rather than glossy noise.
  const clothW=128,clothH=64,clothPixels=new Uint8Array(clothW*clothH*4);
  for(let j=0;j<clothH;j++)for(let i=0;i<clothW;i++){
    const u=i/clothW,v=j/clothH;
    const hash=Math.imul(i+41,149417)^Math.imul(j+7,101297);
    const fade=.5+.5*Math.sin(u*42.5+.69*Math.sin(v*12.6))*.49+.18*Math.sin(u*14.7+v*9.5);
    const band=u>.24&&u<.265||u>.74&&u<.767?28:0;
    const hem=v<.047||v>.953?21:0;
    const g=Math.round(188+fade*50+band-hem-(hash&11)-(i%2===0?7:0));
    clothPixels.set([g,g,Math.max(0,g-5),255],(j*clothW+i)*4);
  }
  const wornFabric=new T.DataTexture(clothPixels,clothW,clothH,T.RGBAFormat);
  wornFabric.colorSpace=T.SRGBColorSpace;
  wornFabric.magFilter=T.LinearFilter;
  wornFabric.minFilter=T.LinearMipmapLinearFilter;
  wornFabric.generateMipmaps=true;
  wornFabric.needsUpdate=true;
  for(const cloth of weatherCloth)cloth.map=wornFabric;
  const shrimpShell=[material(0x776e5a,.91),material(0x9d8f77,.91),material(0x777d6f,.93)];
  const shrimpSegments=new T.SphereGeometry(1,6,4);
  const shrimpPile=(x:number,y:number,z:number,spread:number,seed:number)=>{
    for(let k=0;k<42;k++){
      const a=k*2.39996+seed, r=spread*Math.sqrt((k+.5)/42);
      const u=x+r*Math.cos(a),v=z+r*.77*Math.sin(a), height=y+.025*(1-r/spread)+.009*(k%3);
      const shell=shrimpShell[k%3], heading=a*1.7;
      for(let j=0;j<3;j++){
        const t=heading+j*.56, reach=.022+j*.012;
        mesh(shrimpSegments,shell,u+Math.cos(t)*reach,height+j*.004,v+Math.sin(t)*reach,
          [.021-j*.004,.010-j*.001,.011-j*.001],-t);
      }
    }
  };
  const dullBasin=material(0x83817a,.62,.16);
  const basinLip=material(0x8f9085,.53,.22);
  const brownShrimp=[material(0x766254,.73),material(0xa3886d,.71),material(0x7c8072,.72)];
  const headColor=material(0x69574a,.77);
  const curledShrimp=new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-.044,0,.027),new T.Vector3(-.023,0,.002),new T.Vector3(.008,.003,-.012),
    new T.Vector3(.033,.004,.008),new T.Vector3(.030,.006,.029),
  ]),6,.009,4,false);
  const shrimpAnt=new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-.039,.004,.025),new T.Vector3(-.061,.009,.040),new T.Vector3(-.073,.008,.058),
  ]),3,.00165,3,false);
  const ladenShrimp=(x:number,y:number,z:number,wx:number,dz:number,seed:number)=>{
    for(let k=0;k<85;k++){
      const a=k*2.399963+seed, r=Math.sqrt((k+.55)/85);
      const theta=a*1.712+Math.sin(k*7.391)*.49;
      const px=x+wx*r*Math.cos(a), pz=z+dz*r*Math.sin(a);
      const height=y+.034*(1-r*r)+.015*Math.sin(k*6.71);
      const size=.72+.52*(.5+.5*Math.sin(k*11.37+seed));
      mesh(curledShrimp,brownShrimp[(k+seed)%3],px,height,pz,[size,1,size],theta);
      const hX=(-.040*Math.cos(theta)+.026*Math.sin(theta))*size;
      const hZ=(.040*Math.sin(theta)+.026*Math.cos(theta))*size;
      mesh(shrimpSegments,brownShrimp[(k+seed+1)%3],px+hX,height+.003,pz+hZ,[.015*size,.011,.009*size],theta-.51);
      if(k%3===1)mesh(shrimpAnt,headColor,px,height+.004,pz,[size,1,size],theta);
    }
  };
  // The fish row is a working strip, with cold stock and washing gear behind
  // the displays. Leave the through lane and the cross passage to the street clear.
  for(const [i,{z,d,kind}] of BINH_TAY_FRESH_BAYS.entries()){
    if(kind!==0)continue;
    const back=-30.92,cz=z+.68;
    const cladding=new T.PlaneGeometry(d+.51,2.31,Math.ceil(d*26),7);
    const v=cladding.getAttribute("position");
    for(let j=0;j<v.count;j++){
      const u=v.getX(j),y=v.getY(j);
      if(i===1){
        v.setZ(j,(.023+.021*(.5-y/2.31))*Math.sin(u*21)+.012*Math.sin(u*35+y*5));
        v.setY(j,y+.036*Math.sin(u*12+.3)*Math.max(0,-y));
      }else{
        v.setZ(j,.021*Math.cos(u*82)+.016*Math.sin(u*7.+i)*Math.sin(y*3.6));
      }
    }
    cladding.computeVertexNormals();
    mesh(cladding,i===1?weatherCloth[2]:zinc,back,1.38,cz,[1,1,1],-Math.PI/2);
    part([back-.075,2.51,cz],[.10,.086,d+.49],iron);
    part([back-.11,.38,cz],[.13,.11,d+.22],dark);
    const shelfY=ground+.56;
    part([back-.38,shelfY,cz],[.57,.052,d*.80],timber);
    for(const dz of [-d*.36,d*.36])
      part([back-.52,ground+.28,cz+dz],[.049,.56,.05],iron);
    for(let j=0;j<3;j++){
      const rz=cz+(j-1)*d*.24;
      if(j===0){
        tub(back-.38,shelfY+.031,rz,.38,.36,.28,(i+1)%3);
        part([back-.38,shelfY+.31,rz],[.38,.037,.36],dark);
      }else{
        bin(back-.36,rz,shelfY+.026,.46,.47,.23+j*.044,foam,true);
      }
    }
    const lx=back-.14,lz=cz-d*.36;
    for(let j=0;j<3;j++){
      const pts=[];
      for(let k=0;k<=12;k++){
        const a=k*Math.PI/12;
        pts.push(new T.Vector3(lx-.02-j*.014,1.40-j*.13-Math.sin(a)*(.13+j*.03),lz+Math.cos(a)*(.14+j*.03)));
      }
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.009,4,false),washHose,0,0,0,[1,1,1]);
    }
  }
  // A few awning drops follow the stall fronts like a market, not a continuous
  // curtain across the whole exterior walkway. Batched with the rest of the roof.
  for(const [i,{z,d}] of BINH_TAY_FRESH_BAYS.entries()){
    if(i===4) continue;
    const span=i===1?2.20:1.19;
    const g=new T.PlaneGeometry(d+.81,span,18,7);
    const v=g.getAttribute("position");
    for(let j=0;j<v.count;j++){
      const u=v.getX(j),h=v.getY(j), t=.5+h/span;
      v.setZ(j,-.34*(1-t)-Math.sin(t*Math.PI)*.25+Math.sin(u*14+i)*.035);
    }
    g.rotateX(-Math.PI/2);
    g.computeVertexNormals();
    const mat=weatherCloth[i%3];
    mat.side=T.DoubleSide;
    mesh(g,mat,BINH_TAY_FRESH_BENCH_X+.22,2.64+(i%3)*.13,z+.55,[1,1,1],Math.PI/2);
  }
  for(const [i,{z,d,kind,top}] of BINH_TAY_FRESH_BAYS.entries()){
    for(const x of [canopy.x0+.19,canopy.x1-.19]){
      const cap=binhTayShedHeight(x)-.065;
      part([x,(ground+cap)/2,z],[.17,cap-ground,.17],iron,true);
      part([x,ground+.095,z],[.27,.19,.27],base);
    }
    const x=BINH_TAY_FRESH_BENCH_X, fz=z+.53;
    const benchMat=kind===1?timber:kind===2?jade:zinc;
    const meatFallbackStart = kind === 1 && layout ? wings.children.length : -1;
    bench(x,fz,.92,d,top,benchMat);
    // Keep the display within the bay and the through aisle and door clear.
    const back=x+.89;
    solids.push(rect(back,fz-d*.36,.71,.48),rect(back,fz+d*.34,.69,.45));
    contact(back,fz,.52,d*.59,.35,i);
    if(kind===0){
      // Vary what each seller actually works on: a large mixed silver-fish
      // basin, a shrimp sorting basin with ice, or smaller dark river fish.
      // Keep all stock on its original counter.
      const trays=i===1 ? [
        {u:-.035,v:-.19,w:.73,l:.88,kind:"shrimp",n:0},
        {u:.04,v:.27,w:.63,l:.69,kind:"silver",n:15},
      ] : i===5 ? [
        {u:-.035,v:-.20,w:.76,l:.81,kind:"river",n:10},
        {u:.045,v:.23,w:.55,l:.64,kind:"river",n:7},
      ] : [
        {u:-.035,v:-.18,w:.77,l:.95,kind:"silver",n:18},
        {u:.035,v:.24,w:.56,l:.63,kind:"silver",n:9},
      ];
      for(const [j,display] of trays.entries()){
        const tx=x+display.u,tz=fz+display.v*d;
        const trayY=.12+(j%2)*.018;
        if(display.kind==="shrimp" && marketWorn) {
          const {w,l}=display;
          const inner=dullBasin;
          inner.side=T.DoubleSide;
          mesh(tubShell,inner,tx,top+trayY/2,tz,[w,trayY,l]);
          mesh(tubFloor,inner,tx,top+.023,tz,[w,.035,l]);
          mesh(tubRim,basinLip,tx,top+trayY,tz,[w,1,l]);
          putCrushedIce(tx-.12,top+.037,tz+.14,3,7,.10);
          ladenShrimp(tx,top+.074,tz,w*.34,l*.34,4);
          continue;
        }
        tub(tx,top,tz,display.w,display.l,trayY,(i+j)%3);
        if(display.kind==="shrimp"){
          putCrushedIce(tx,top+.034,tz,i*3+j,24,.26);
          shrimpPile(tx,top+.071,tz,.28,4.61);
          continue;
        }
        if(display.kind==="silver")putCrushedIce(tx,top+.033,tz,3+i+j,7+j*5,.21);
        for(let k=0;k<display.n;k++){
          const theta=k*2.399963+i*.78+j*1.56, r=Math.sqrt(k/Math.max(1,display.n-1));
          const fx=tx+Math.cos(theta)*r*display.w*.30, fz2=tz+Math.sin(theta)*r*display.l*.33;
          const y=top+.064+(k%3)*.018;
          const heading=display.kind==="river"?1.31+Math.sin(k*2.21)*.48:theta*.89;
          const len=(display.kind==="river"?.105:.071)+.018*((k+j)%4);
          mesh(fishGeometry,fishSkin[display.kind==="river"?2:(k+j)%3],fx,y,fz2,[len,.013+(k%2)*.009,.025+(k%3)*.005],heading);
          mesh(tailGeometry,fishTail,fx-Math.cos(heading)*len*.77,y,fz2+Math.sin(heading)*len*.77,[len*.64,.026,.037],heading);
        }
      }
      if(i===0||i===1||i===5){
        // Low retail baskets stand on the wet side, in front of taller sorting benches.
        const tx=x-.99, tz=fz-d*.26+.07*i;
        const yy=ground+.275;
        const mat=baskets[(i+2)%3];
        part([tx,yy-.028,tz],[.68,.065,.55],mat);
        for(const u of [-1,1]) for(const v of [-1,1])
          part([tx+u*.268,ground+.122,tz+v*.195],[.064,.245,.06],mat);
        tub(tx,yy,tz,.78,.69,.15,(i+1)%3);
        if(marketWorn){
          putCrushedIce(tx+.06,yy+.034,tz-.10,16+i,8,.13);
          ladenShrimp(tx,yy+.080,tz,.273,.218,i);
        }else{
          putCrushedIce(tx,yy+.036,tz,16+i,20,.26);
          shrimpPile(tx,yy+.065,tz,.258,i);
        }
        solids.push(rect(tx,tz,.79,.70));
        contact(tx,tz,.54,.48,.33,i+6);
      }
      const bucketX=x-.62,bucketZ=fz+d*.41;
      tub(bucketX,ground,bucketZ,.50,.49,.30,(i+1)%3);
      mesh(tubFloor,washWater,bucketX,ground+.168,bucketZ,[.485,.006,.475]);
      solids.push(rect(bucketX,bucketZ,.49,.48));
      contact(x-.57,fz+d*.37,.62,.75,.37,i+4);
      if(i===1){
        // Coiled wash hose on a hook at the counter apron. Vertical coil and
        // its nozzle read from the shopper side; the loose end never crosses
        // the walking lane.
        const hx=x-.53,hz=fz+d*.215,hy=ground+.233;
        const points=[new T.Vector3(hx+.105,ground+.406,hz+.095)];
        for(let k=0;k<=48;k++){
          const a=k/48*5.15*Math.PI,r=.106+.024*k/48;
          points.push(new T.Vector3(hx-.038*k/48,hy+Math.cos(a)*r,hz+Math.sin(a)*r*1.27));
        }
        points.push(new T.Vector3(hx-.062,ground+.044,hz+.073),
          new T.Vector3(hx-.167,ground+.031,hz+.215));
        const path=new T.CatmullRomCurve3(points);
        mesh(new T.TubeGeometry(path,57,.018,5,false),washHose,0,0,0,[1,1,1]);
        part([hx+.012,ground+.423,hz+.095],[.24,.025,.03],grate);
        part([hx-.166,ground+.034,hz+.213],[.036,.044,.082],grate).rotation.y=-.34;
      }
      // A few scales, a leaf and stray ice follow each fish drain, not the
      // dry egg counter or central passage.
      const drainEdge=fz-d*.48+.36;
      putCrushedIce(x-.72,ground+.009,drainEdge,4+i,5,.12);
      part([x-.86,ground+.012,drainEdge+.21],[.076,.009,.036],baskets[0]).rotation.y=.8;
    }else if(kind===1){
      mesh(tubFloor,timber,x-.09,top+.041,fz+.55,[.77,.082,.70]);
      part([x+.03,top+.035,fz-d*.26],[.62,.07,.61],zinc);
      for(let k=0;k<9;k++){
        const px=x-.22+(k%3)*.19,pz=fz-d*.34+Math.floor(k/3)*.20;
        const cut=part([px,top+.11,pz],[.158+(k%2)*.029,.09+(k%3)*.02,.18],k%3?meatCuts:blocks);
        cut.rotation.y=.24*Math.sin(k*1.9+i);
        part([px-.02,top+.153+(k%3)*.01,pz],[.063,.022,.16],fat).rotation.y=cut.rotation.y;
      }
      tub(x+.08,ground+.25,fz+.40,.64,.62,.19,2);
    }else{
      for(const dz of [-.65,0,.65]){
        part([x,top+.031,fz+dz],[.68,.063,.56],paper);
        for(let k=0;k<20;k++)
          mesh(fishGeometry,eggs[k%6===0?1:0],x-.235+(k%5)*.117,top+.088,fz+dz-.187+Math.floor(k/5)*.124,[.039,.051,.038]);
      }
      bin(x, fz,ground+.24,.69,.73,.39,carton,true);
    }
    // Matt edge strip and offset price cards instead of a second small roof.
    part([x-.45,top-.04,fz],[.037,.095,d-.11],kind===0?rim:benchMat);
    if(kind===0){
      const name=i===1?"CÁ • TÔM TƯƠI":i===5?"CÁ ĐỒNG":"CÁ BIỂN";
      stallBoards.push({x:x-.475,z:fz+(i===1?.69:-.49),y:top+.082,w:i===1?.59:.43,yaw:-Math.PI/2,name,code:`T0${i+1}`});
      part([x-.464,top+.072,fz+(i===1?.69:-.49)],[.035,.288,i===1?.60:.44],timber);
    }else{
      part([x-.45,2.11,fz],[.038,.048,1.76],iron);
      stallBoards.push({x:x-.49,z:fz+(i%2?.28:-.29),y:2.05,w:1.49,yaw:-Math.PI/2,name:kind===1?"HÀNG THỊT":"TRỨNG",code:`T0${i+1}`});
    }
    if (meatFallbackStart >= 0) {
      // Keep the fixed collision footprint. Detach only this bay's visual
      // placeholders before batching the rest of the market.
      const fallback = new T.Group();
      fallback.name = `BinhTay-annex-meat-fallback-${i + 1}`;
      fallback.add(...wings.children.slice(meatFallbackStart));
      batch(fallback);
      root.add(fallback);
      meatBays.push({ x, z: fz, y: ground, depth: d, fallback });
    }
    if(kind!==2) addWashDrain(x-.77,fz-d*.48,kind===0);
  }
  // Secondary sorting stations fill long empty stretches without blocking
  // the aisle. Alternate foam stock, a low fish display and raised prep trays.
  const clothFinishes=[material(0x757c6a,.99),material(0x586e77,.99),material(0x867754,.99)];
  for(const [i,{z,d,kind}] of BINH_TAY_SUPPORT_BAYS.entries()){
    const x=BINH_TAY_FRESH_BENCH_X+(i%2?.08:-.13);
    const top=kind==="fish"?.49:kind==="prep"?.74:kind==="eggs"?.67:.57;
    bench(x,z,1.01,d,top,kind==="prep"?timber:zinc);
    solids.push(rect(BINH_TAY_FRESH_BENCH_X+.89,z+.35,.71,.45));
    contact(BINH_TAY_FRESH_BENCH_X+.89,z+.35,.47,.36,.45,i+13);
    const hDrop=.22+(i%3)*.052;
    const fabric=new T.PlaneGeometry(d*(i%2?.88:.72)+.06,hDrop,20,4);
    const v=fabric.getAttribute("position");
    for(let j=0;j<v.count;j++){
      const u=v.getX(j),h=v.getY(j);
      const loose=.5-h/hDrop;
      v.setZ(j,(.010+loose*.054)*(Math.sin(u*21+i)+.68*Math.sin(u*35+h*5)));
      v.setY(j,h-loose*.029*Math.cos(u*4+i));
    }
    fabric.computeVertexNormals();
    const facing=clothFinishes[i%3]; facing.side=T.DoubleSide;
    mesh(fabric,facing,x-.515,top-hDrop/2-.026,z+(i%2?.07:-.20),[1,1,1],-Math.PI/2);
    for(let j=0;j<2;j++){
      const tz=z+(j-.5)*d*.51;
      if(kind==="eggs"){
        part([x-.02,top+.031,tz],[.67,.055,.54],paper);
        for(let k=0;k<20;k++)
          mesh(fishGeometry,eggs[(k+j)%8===0?1:0],x-.25+(k%5)*.116,top+.081,tz-.18+Math.floor(k/5)*.119,[.038,.046,.033]);
      }else if(kind==="fish"){
        tub(x-.04,top,tz,.79,.67,.145,j);
        putCrushedIce(x-.04,top+.040,tz,9+j,18,.225);
        for(let k=0;k<12;k++){
          const theta=k*2.39996,r=.23*Math.sqrt(k/12);
          mesh(fishGeometry,fishSkin[(k+j)%3],x-.04+r*Math.cos(theta),top+.08+.019*(k%4),
            tz+r*.76*Math.sin(theta),[.075+.011*(k%4),.022,.032],theta);
        }
      }else if(kind==="prep"){
        mesh(tubFloor,timber,x-.10,top+.047,tz,[.77,.087,.68]);
        const scraps=[[.10,.08],[-.11,.11],[.17,-.14]];
        for(const [k,[u,w]] of scraps.entries())
          part([x-.13+u,top+.11,tz+w],[.11,.055,.094],k%2?meatCuts:blocks).rotation.y=u*4;
      }else{
        bin(x, tz,top,.64,.52,.17,foam);
        for(let k=0;k<7;k++) mesh(fishGeometry,fishSkin[k%3],x-.19+(k%4)*.12,top+.123,
          tz-.096+Math.floor(k/4)*.168,[.074,.024,.028],-.25+k*.38);
      }
    }
  }
  const floorContact=new T.BufferGeometry();
  floorContact.setAttribute("position",new T.Float32BufferAttribute(contactPos,3));
  floorContact.setAttribute("color",new T.Float32BufferAttribute(contactColor,4));
  const marks=new T.Mesh(floorContact,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  marks.name="BinhTay-fresh-contact";
  wings.add(marks);
  const freshDisplay= new T.Group();
  freshDisplay.name="BinhTay-fresh-market";
  // Keep a named anchor for inspecting this row; the main geometry is batched.
  freshDisplay.position.set(canopy.x1-1.47,0,-72);
  root.add(freshDisplay);
  freshDisplay.userData.fixtureCount=wings.children.length-freshStockStart;
  // Built infill: the new court stays open to the sky, while the stock,
  // shop bays and circulation sit under the same tiled eaves as the old hall.
  const { north, northLink, westLink, west: tradeWest, hallLink, east, south: tradeSouth } = layout?.infill ?? BINH_TAY_INFILL;
  const tradePiers = (r: { x0:number; x1:number; z0:number; z1:number }, step:number) => {
    const alongZ = r.z1-r.z0 > r.x1-r.x0;
    if(alongZ) {
      for(let z=r.z0+1.35;z<r.z1-.9;z+=step)
        for(const x of [r.x0+.30,r.x1-.30]) column(x,z,.34);
      for(const x of [r.x0+.30,r.x1-.30])
        part([x,4.28,(r.z0+r.z1)/2],[.34,.31,r.z1-r.z0],trim);
    } else {
      for(let x=r.x0+1.35;x<r.x1-.9;x+=step)
        for(const z of [r.z0+.30,r.z1-.30]) column(x,z,.34);
      for(const z of [r.z0+.30,r.z1-.30])
        part([(r.x0+r.x1)/2,4.28,z],[r.x1-r.x0,.31,.34],trim);
    }
  };
  for(const r of [north,tradeWest,east,tradeSouth]) {
    const tall=r===north ? 2.08 : r===tradeWest ? 1.61 : 1.33;
    const ridgeY=4.52+tall;
    const roofZ0=r.z0-.25, roofZ1=r.z1+.25;
    const isLong=r.z1-r.z0 > 20;
    const vent=isLong ? [r.z0+3.9,r.z1-3.9] as const : undefined;
    hip(r.x0-.21,r.x1+.19,roofZ0,roofZ1,4.52,tall,.29,vent);
    if(r===north) {
      const cx=(r.x0+r.x1)/2, cz=(r.z0+r.z1)/2;
      for(const sign of [-1,1]){
        const z=cz+sign*.67;
        part([cx,ridgeY-.08,z],[27,.34,.11],ventilator);
        for(let i=0;i<21;i++) part([cx+(i-10)*1.29,ridgeY-.065,z],[.115,.39,.18],transom);
      }
      hip(cx-14,cx+14,cz-1.18,cz+1.18,ridgeY+.11,.61,.23);
    }
    if(vent) raisedVent((r.x0+r.x1)/2,vent[0],vent[1],ridgeY-.72,ridgeY+.27);
    tradePiers(r,r===north ? 5.3 : 5.7);
  }
  for(const r of [northLink,westLink,hallLink]) {
    // A low rain gallery meets the upper roof at the edge, leaving a clear
    // ground-floor route. No centre columns or walls across existing doors.
    hip(r.x0,r.x1,r.z0,r.z1,4.48,.94,.20);
    tradePiers(r,5.2);
  }
  // Repeated stock bays reuse the existing table, lighting and sign kit. Open
  // towards the walking spine; no fixtures are placed in the skylit court.
  const infillStock: InfillMerchBay[] = [];
  function aisleStock(x:number,z:number,axis:"x"|"z",name:string,code:string,n:number) {
    const long=axis==="x";
    stock(x,z,n,true,true);
    const type = name === "TRÁI CÂY" || name === "RAU CỦ" ? "produce"
      : name === "CHÉN DĨA" || name === "GIA DỤNG" ? "ceramic"
      : name.startsWith("TRÀ") ? "tea" : name === "GIA VỊ" ? "spice" : "grain";
    infillStock.push({x,z,top:.849,width:1.36+(n%2)*.23,depth:.69+(n%3)*.084,seed:n,type});
    part([x,2.72,z],[long ? 2.6 : .18,.16,long ? .18 : 2.6],trim);
    part([x,2.44,z],[long ? 2.38 : .13,.043,long ? .13 : 2.38],tubeGlass);
    stallBoards.push({ x:x+(long ? 0 : .12),z:z+(long ? .105 : 0),y:2.72,
      w:1.76,yaw:long ? 0 : Math.PI/2,name,code });
  }
  wall(north.x0+.31,north.x1-.28,north.z0+.28);
  for(let i=0;i<8;i++){
    const x=north.x0+3.1+i*(north.x1-north.x0-6.2)/7;
    aisleStock(x,north.z0+2.15,"x",["TRÀ · MỨT","GIA VỊ","ĐỒ KHÔ","HẠT KHÔ"][i%4],`F${i+1}`,i+20);
  }
  xWall(tradeWest.x0+.27,tradeWest.z0+1.82,tradeWest.z1-2.1);
  for(let i=0;i<5;i++){
    const z=tradeWest.z0+3.73+i*5.7;
    aisleStock(tradeWest.x0+2.04,z,"z",["HÀNG SỈ","GIA DỤNG","CHÉN DĨA"][i%3],`G${i+1}`,i+29);
  }
  // Produce remains near the outer canopy; this leaves the inner walking
  // route from the south wing to the old hall unobstructed.
  for(let i=0;i<6;i++){
    const z=east.z0+4.1+i*6.3;
    aisleStock(east.x0+1.61,z,"z",["TRÁI CÂY","RAU CỦ","HÀNG KHÔ"][i%3],`H${i+1}`,i+36);
  }
  for(const [i,x] of [-41.3,-37.6,-34].entries())
    aisleStock(x,tradeSouth.z0+2.16,"x",["BÁNH · MỨT","TRÁI CÂY","GIA VỊ"][i],`K${i+1}`,i+43);
  marketAisleCeiling(hallLink.x0+.6,hallLink.x1-.6,hallLink.z0+2.25,hallLink.z1-1,5.5,3.96);
  marketAisleCeiling(east.x0+.7,east.x1-.7,east.z0+2.9,east.z1-2.1,6.3,3.96);

  // Small tarps and handover counters stay at the side of the central court.
  // Keep the public travel spine and the original hall's secondary door free.
  for (const [i,{x,z}] of [{x:-30.45,z:-99.2}].entries()) {
    const d = 3.1 + .43*(i%2);
    for(const dx of [-1.68,1.68]) for(const dz of [-d*.42,d*.42])
      part([x+dx,1.39-dz*.026,z+dz],[.065,2.78-dz*.052,.065],iron,true);
    const awning = part([x,2.79,z],[3.67,.055,d],i%2 ? canvas : tarp);
    awning.rotation.x=.052;
    stock(x+.45,z+.32,i+12);
    stock(x-.71,z-.73,i+16);
  }
  // Repeated signboards have one opaque atlas (rather than one material and
  // render call per vendor). Insets keep UVs clear of adjacent signs at mip 0.
  const boardGeos=new T.Group(), cellW=384, cellH=93, cols=4, rows=Math.ceil(stallBoards.length/cols);
  boardGeos.name="BinhTay-annex-shopboards";
  traces.add(boardGeos);
  const boardsMat=label(cellW*cols,cellH*rows,ctx=>{
    const backing=["#e4d9bd","#d9dec8","#e7dcc5"];
    const inks=["#8b3028","#35534b","#74361e"];
    stallBoards.forEach(({name,code},i)=>{
      const x=i%cols*cellW,y=Math.floor(i/cols)*cellH;
      const fresh=code.startsWith("T0");
      const card=fresh && ["CÁ BIỂN","CÁ • TÔM TƯƠI","CÁ ĐỒNG"].includes(name);
      if(card){
        ctx.fillStyle="#b9a88b";
        ctx.fillRect(x,y,cellW,cellH);
        ctx.fillStyle="#494d43";
        ctx.textAlign="center";
        ctx.font="bold 56px sans-serif";
        ctx.fillText(name,x+cellW/2,y+66,cellW-28);
        return;
      }
      ctx.fillStyle=fresh?"#e0d3a5":backing[i%3];
      ctx.fillRect(x,y,cellW,cellH);
      ctx.fillStyle=inks[i%3];
      ctx.fillRect(x,y,cellW,9);
      ctx.fillRect(x+14,y+23,63,54);
      ctx.fillStyle=backing[i%3];
      ctx.textAlign="center";
      ctx.font="700 25px sans-serif";
      ctx.fillText(code,x+45,y+58,56);
      ctx.fillStyle=inks[i%3];
      ctx.font="700 37px sans-serif";
      ctx.fillText(name,x+227,y+55,280);
      ctx.font="600 12px sans-serif";
      if(!fresh)ctx.fillText("BÁN SỈ · BÁN LẺ",x+227,y+77);
    });
  });
  for (const [i,{x,y,z,w,yaw, name}] of stallBoards.entries()) {
    const geo=new T.PlaneGeometry(w,name.startsWith("CÁ")&&w<.70?.148:.284);
    const uv=geo.getAttribute("uv");
    const u0=(i%cols*cellW+3)/(cols*cellW),v0=1-((Math.floor(i/cols)+1)*cellH-3)/(rows*cellH);
    for(let j=0;j<uv.count;j++)uv.setXY(j,u0+uv.getX(j)*(cellW-6)/(cols*cellW),v0+uv.getY(j)*(cellH-6)/(rows*cellH));
    geo.rotateY(yaw);
    geo.translate(x,y,z);
    const item=new T.Mesh(geo,boardsMat);
    item.receiveShadow=true;
    boardGeos.add(item);
  }
  batch(boardGeos);
  batch(paving);
  for(const mesh of paving.children) {
    if(mesh instanceof T.Mesh){
      mesh.name=mesh.material===walk?"BinhTay-annex-paved-walk":"BinhTay-annex-terrazzo";
      if(mesh.material===walk)mesh.renderOrder=998;
      else mesh.userData.keepDraftNative=true;
    }
  }
  batch(wings);
  mountBinhTayAnnexMerchants(wings,wares,!!rollingStalls);
  const tickCarts = rollingStalls?.stalls().filter(stall => stall.merchantId).map(stall =>
    mountStallCart(root,solids,stall,BINH_TAY_ANNEX_DATUM,
      {wood:timber,frame:iron,trim:gray,wheel:soot},
      cart=>mobileBinhTayStock(cart,wares,stall.id)));
  const updateAnnexTrading = rollingStalls && ((hour:number,x:number,z:number,secondsPerHour?:number) => {
    tickCarts?.forEach(tick=>tick(hour,secondsPerHour));
    rollingStalls.update(hour,x,z);
  });
  const realIndoorStock=mountBinhTayAnnexWallStock(wings,wares,layout?southShift:undefined);
  mountBinhTayInfillMerchants(wings,infillStock,wares.surface);
  for (const slot of realIndoorStock) {
    if(slot.kind!=="groceries")continue;
    slot.collider=reserveBinhTayCollider("stock");
    solids.push(slot.collider);
  }
  rollingStalls?.update(10, Infinity, Infinity);
  return { paving, wings, annexTerrazzo, setPavingHour, rollingStalls, updateAnnexTrading, meatBays, realIndoorStock };
}
