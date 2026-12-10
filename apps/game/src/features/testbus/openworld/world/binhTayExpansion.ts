import * as T from "three";
import { rect, type Solid } from "../simulation/boarding";
import { batch, box, label, material, plane } from "../simulation/scene-kit";
import { createWorldFacadePBR } from "./pbrTextures";
import { buildBinhTayHipRoof } from "./binhTayMarket";
import { BINH_TAY } from "./binhTaySite";
import { BINH_TAY_FLOOR_REPEAT_METRES } from "./binhTayAisleLight";
import { mountBinhTayAnnexMerchants, mountBinhTayAnnexWallStock } from "./binhTayAnnexMerchants";
import {
  BINH_TAY_EXPANSION_PARCELS, BINH_TAY_EXPANSION_WINGS, BINH_TAY_TON_THAT_TUNG_ENTRY, BINH_TAY_SOUTH_HALL_ENTRY, BINH_TAY_SOUTH_TRADE_ROWS,
} from "./binhTayExpansionPlan";

const GROUND = .021;
const WING_HEIGHT = 4.42;

export function buildBinhTayExpansion(root: T.Group, solids: Solid[], tiles: T.Material, pavers: T.Material, indoorFloor: T.Material) {
  // The old clock-gate hall still owns the story; these are the publicly walkable annexes.
  const paving = new T.Group();
  paving.name = "BinhTay-market-expansion-paving";
  root.add(paving);
  for (const { x0, x1, z0, z1 } of BINH_TAY_EXPANSION_PARCELS) {
    const geometry = new T.PlaneGeometry(x1-x0,z1-z0);
    geometry.rotateX(-Math.PI/2);
    geometry.translate((x0+x1)/2,GROUND,(z0+z1)/2);
    const position=geometry.getAttribute("position"), uv=geometry.getAttribute("uv");
    // Share the original gray setts, with the same physical repeat and seams
    // across the stepped parcel edges; do not stretch one texture over a lot.
    for(let i=0;i<uv.count;i++) uv.setXY(i,position.getX(i)/4.8,-position.getZ(i)/4.8);
    const slab = new T.Mesh(geometry,pavers);
    slab.receiveShadow = true;
    paving.add(slab);
  }

  // Indoors take the exact old hall's mottled terrazzo at its physical scale;
  // the former large gray exterior setts remain solely under the sky.
  for (const { x0,x1,z0,z1 } of [BINH_TAY_EXPANSION_WINGS.south,BINH_TAY_EXPANSION_WINGS.west]) {
    const floor=new T.PlaneGeometry(x1-x0,z1-z0,8,16);
    floor.rotateX(-Math.PI/2);
    floor.translate((x0+x1)/2,GROUND+.009,(z0+z1)/2);
    const pos=floor.getAttribute("position"), uv=floor.getAttribute("uv");
    const color=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const tint=.79+.07*Math.sin(x*.56+z*.34)+.045*Math.cos(x*.8-z*.29);
      color.set([tint,tint*.979,tint*.938],i*3);
      uv.setXY(i,x/BINH_TAY_FLOOR_REPEAT_METRES,-z/BINH_TAY_FLOOR_REPEAT_METRES);
    }
    floor.setAttribute("color",new T.BufferAttribute(color,3));
    const mesh=new T.Mesh(floor,indoorFloor);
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
  function stock(x: number, z: number, n: number, detailed=false, indoors=false) {
    // Reused boxes and produce bins sit in the bay, never the travel spine.
    const w = 1.36 + (n % 2) * .23, d = .69 + (n % 3) * .084;
    const top=indoors?.849:.491;
    part([x,top-.045,z], [w,.09,d], timber, true);
    if(indoors) {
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
  function indoorShopRow(x: number, frontDirection: number, slots: readonly number[], variant: "south" | "west") {
    const count=slots.length, first=slots[0]-(slots[1]-slots[0])*.46;
    const last=slots[count-1]+(slots[count-1]-slots[count-2])*.46;
    const back=x-frontDirection*2.13;
    const along = (a: number, b: number, y: number, h: number, side: number, depth: number, mat: T.Material) =>
      part([side,y,(a+b)/2],[depth,h,b-a],mat);
    const front=x+frontDirection*.15;
    const openSigns = variant === "west"
      ? frontDirection>0 ? ["ĐÓNG KIỆN","KHO THÙNG","LẤY HÀNG","HÀNG SỈ"] : ["HÀNG KHÔ","MỨT · TRÀ","GIA VỊ","HẠT KHÔ"]
      : frontDirection>0 ? ["GIA DỤNG","ĐỒ BẾP","CHÉN DĨA","ĐỒ MEN"] : ["TRÀ KHÔ","GIA VỊ","HẠT KHÔ","BÁNH · MỨT"];
    along(first,last,1.433,2.78,back,.135,interiorColours[frontDirection>0?0:1]);
    solids.push(rect(back,(first+last)/2,.135,last-first));
    along(first,last,2.89,.18,front,.20,trim);
    along(first,last,3.043,.092,front+frontDirection*.055,.129,roofRidge);
    for(let i=0;i<=count;i++){
      const z=i===0?first:i===count?last:(slots[i-1]+slots[i])*.5;
      part([front,1.40,z],[.22,2.8,.195],pier,true);
      part([front-frontDirection*.79,1.44,z],[1.50,2.38,.135],interiorColours[i%3],true);
      part([front, .41,z],[.26,.81,.217],base);
    }
    for(const [i,z] of slots.entries()) {
      const spacing=i+1<count?slots[i+1]-z:z-slots[i-1];
      // Occupied rear shelf volumes remain behind the selling counter.
      if (variant === "south" || frontDirection < 0) {
        const offset=.98;
        solids.push(rect(front-frontDirection*offset,z-.12,.39,2.68));
      }
      stallBoards.push({
        x:front+frontDirection*.12,y:2.734,z:z-.12,w:1.44+i%3*.2,yaw:frontDirection*Math.PI/2,
        name:openSigns[(i+(frontDirection>0?0:2))%openSigns.length],
        code:`${variant === "west"?"D":"E"}${String(i+1+(frontDirection>0?0:count)).padStart(2,"0")}`,
      });
      // Less than a third of stalls have a partly lowered entrance. The
      // cooler used-metal colors let stocked/open bays look visibly different.
      const lowered=i%3===1, zWidth=Math.min(3.8,spacing-.93);
      const blindHeight=lowered?.66:.19, blindY=2.69-blindHeight*.5;
      part([front,blindY,z],[.075,blindHeight,zWidth],i%2?gray:jade);
      const rows=lowered?8:2;
      for(let j=0;j<rows;j++)part([front+frontDirection*.05,2.67-j*.080,z],[.026,.016,zWidth],iron);
      part([front+frontDirection*.032,2.69-blindHeight,z],[.105,.043,zWidth],jade);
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

  const { south, west, canopy } = BINH_TAY_EXPANSION_WINGS;
  const entry = BINH_TAY_TON_THAT_TUNG_ENTRY;
  xWall(south.x0,south.z0,south.z1);
  xWall(south.x1,south.z0,south.z1);
  for (const z of [south.z1,south.z0]) {
    wall(south.x0,entry.x-entry.half,z);
    wall(entry.x+entry.half,south.x1,z);
    publicPortal(entry.x,entry.half,z,z===south.z1);
  }
  // A deep shaded arcade reads at pedestrian height, with stone plinths
  // and recessed shop doors instead of a sheet-metal warehouse frontage.
  const streetZ=south.z1;
  for (const [i,x] of [-73.4,-68.6,-54.3,-49.0].entries()) {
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
  for (const [a,b] of [[south.x0,entry.x-entry.half-.52], [entry.x+entry.half+.52,south.x1]]) {
    hip(a-.28,b+.09,streetZ-.32,streetZ+1.52,3.43,.61,.20);
    part([(a+b)/2,4.29,streetZ+.206],[b-a,.17,.24],pier);
    part([(a+b)/2,3.67,streetZ+.214],[b-a,.14,.22],trim);
  }
  hip(south.x0-.44,south.x1+.47,south.z0-.44,south.z1+.53,4.48,2.43,.42,[south.z0+6.6,south.z1-6.3]);
  raisedVent(entry.x,south.z0+5.8,south.z1-5.5,6.1,7.29);
  // Broad two-way walk stays centered, with moderately narrow shutter spans
  // on the parallel trade fronts instead of tables set against blank walls.
  const southSlots=[-71.7,-66.2,-58.7,-50.9,-44.2];
  const runs=BINH_TAY_SOUTH_TRADE_ROWS;
  indoorShopRow(runs.housewares-.7,1,southSlots,"south");
  indoorShopRow(runs.dry+.72,-1,southSlots,"south");
  marketAisleCeiling(runs.housewares-.7,runs.dry+.72,south.z0+3.9,south.z1-2.7,5.7,3.89);
  for (const [i,z] of [-44.2,-50.9,-58.7,-66.2,-71.7].entries()) {
    stock(runs.housewares,z,i,true,true);
    stock(runs.dry,z,i+4,true,true);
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
    stock(west.x1-4.72,z-1.18,i+8,true,true);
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


  // A much lighter produce canopy goes along the tapered edge, not a third solid wall.
  hip(canopy.x0-.26,canopy.x1+.26,canopy.z0-.26,canopy.z1+.25,3.61,1.26,.19);
  for (const [i,z] of [-87.7,-80.1,-72.3,-64.2,-56.6,-51.5].entries()) {
    // Canopy posts are physically solid, but not the pedestrian aisle under the roof.
    for (const x of [canopy.x0+.19,canopy.x1-.19]) part([x,1.815,z],[.17,3.63,.17],iron,true);
    if(i%2===0)stock(canopy.x1-1.28,z+1.1,i+2,true);
  }
  // Small tarps and handover counters stay at the side of the central court.
  // Keep the public travel spine and the original hall's secondary door free.
  for (const [i,{x,z}] of [{x:-71.7,z:-93.5},{x:-70.6,z:-83.5},{x:-30.45,z:-99.2}].entries()) {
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
    const backing=["#d8caad","#bdbca0","#dad0b9"];
    const inks=["#674538","#3d5249","#635742"];
    stallBoards.forEach(({name,code},i)=>{
      const x=i%cols*cellW,y=Math.floor(i/cols)*cellH;
      ctx.fillStyle=backing[i%3];
      ctx.fillRect(x,y,cellW,cellH);
      ctx.fillStyle=inks[i%3];
      ctx.strokeStyle=inks[i%3];
      ctx.lineWidth=2;
      ctx.strokeRect(x+8,y+8,cellW-16,cellH-16);
      ctx.fillRect(x+18,y+16,63,61);
      ctx.fillStyle=backing[i%3];
      ctx.textAlign="center";
      ctx.font="700 25px sans-serif";
      ctx.fillText(code,x+49,y+55,56);
      ctx.fillStyle=inks[i%3];
      ctx.font="700 37px Georgia, serif";
      ctx.fillText(name,x+228,y+59,270);
    });
  });
  for (const [i,{x,y,z,w,yaw}] of stallBoards.entries()) {
    const geo=new T.PlaneGeometry(w,.284);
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
  batch(wings);
  mountBinhTayAnnexMerchants(wings);
  mountBinhTayAnnexWallStock(wings);
  return { paving, wings };
}
