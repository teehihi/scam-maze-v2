import * as T from "three";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";
import type { makeMarketMeshBuilder } from "./binhTayMerchandise";

type Kit = ReturnType<typeof makeMarketMeshBuilder>;
type Finish = "woven" | "rubber" | "wood" | "paper" | "paint" | "ginger" | "nuts" | "food";
type DryDisplay = "ceramic" | "enamel" | "tea" | "spice" | "grain";
export type WholesaleDisplay = {
  type: DryDisplay;
  x: number;
  z: number;
  top: number;
  width: number;
  depth: number;
  seed: number;
  /** Points from the stall to the pedestrian aisle. */
  facing: -1 | 1;
};

const PACK = [0xa14635, 0x52765d, 0xd9ad57, 0xae7e46, 0x797053, 0xa77861];
const FOOD = [0xa66e43, 0xd0a15a, 0x985538, 0x685041, 0xb2a170, 0xb5905c];
const POT = [0xc6b69d, 0x919a8e, 0x876457, 0x859983, 0xaaa98f];
const ENAMEL = [0xc9c9b2, 0xd2c6aa, 0xb9bab1, 0xd2bb99];
const STOOL = [0x8e5040, 0x546b65, 0x4c6176];
const KRAFT = [0xb79d74, 0xa78b67, 0xc7ac83];
const PICK = [0xa86a43, 0xaead7c, 0xc1a475, 0x8e945e];
const PAPER_LABEL = 0xd4c7a0;
const INK = 0x4b4433;
const GALVANIZED = 0x90988e;

type Atlas = (geometry: T.BufferGeometry, finish: Finish) => void;

/**
 * Condensed display silhouettes found in Bình Tây's inner wholesale aisles:
 * hanging bags above stacked stock, presentation jars/trays towards the aisle,
 * and packed reserve goods instead of empty space below the counters.
 * This emits geometry into the caller's existing two culled wholesale draws.
 * All coordinates stay on or behind the existing support, out of the walk spine.
 */
export function addBinhTayWholesaleDisplay(kit: Kit, atlas: Atlas, bay: WholesaleDisplay) {
  const { type, top, width, depth, seed, facing, x, z } = bay;
  const centerY = BINH_TAY_ANNEX_DATUM;
  const pick = (xs: number[], i: number) => xs[(seed + i) % xs.length];
  const add = (geo: T.BufferGeometry, u: number, y: number, v: number, tint: number, finish: Finish, yaw = 0) => {
    atlas(geo, finish);
    kit.add(geo.rotateY(yaw * facing).translate(x + u * facing, y, z + v), tint, .11);
  };
  const block = (u: number,y: number,v: number,dx: number,dy: number,dz: number,c: number,f: Finish,yaw=0) =>
    add(new T.BoxGeometry(dx,dy,dz),u,y,v,c,f,yaw);
  const profile = (u: number, y: number, v: number, points: readonly (readonly [number,number])[],
    color: number, mat: Finish, count=9) =>
    add(new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a,b)),count),u,y,v,color,mat);

  // A tag is folded over the rim or tied into the packet seal, never floating at aisle height.
  const tag = (u: number, y: number, v: number, wide: number, tall: number, line: number) => {
    const face = new T.PlaneGeometry(wide,tall).rotateY(facing * Math.PI / 2);
    add(face,u,y,v,PAPER_LABEL,"paper");
    for(let j=0;j<3;j++){
      const shift=(j%2===0?.22:.29)*wide;
      const len=wide*(.08+.025*((line+j*3)%4));
      add(new T.PlaneGeometry(len,tall*.12).rotateY(facing*Math.PI/2),u+.0015,y+tall*(j===1?.18:-.15),
        v-wide*.28+j*shift,INK,"paint",facing*.025*(j-1));
    }
  };
  const carton = (u: number, y: number, v: number, w: number, h: number, d: number, i: number) => {
    block(u,y+h/2,v,w,h,d,pick(KRAFT,i),"paper",.04*Math.sin(i));
    block(u,y+h+.002,v+.026,w*.92,.007,d*.14,0x977c59,"paper");
    tag(u+w*.5+.002,y+h*.56,v-.023,d*.46,h*.29,i);
  };
  const sack = (u:number,y:number,v:number,r:number,h:number,i:number) => {
    profile(u,y,v,[[0,0],[r*.77,0],[r*.98,h*.13],[r,h*.38],[r*.93,h*.66],
      [r*.74,h*.85],[r*.36,h*.95],[r*.28,h],[0,h]],pick(KRAFT,i),"woven",8);
    profile(u,y+h*.945,v,[[r*.34,0],[r*.295,h*.02],[r*.30,h*.04]],0x797059,"rubber",8);
    const strip = new T.PlaneGeometry(r*.91,h*.31).rotateY(facing*Math.PI/2);
    add(strip,u+r*.918,y+h*.49,v,0x765745,"paper");
  };
  const reserveColor = pick(STOOL,1);
  // Existing counter has a middle shelf occupying y=.258–.310. Use that for
  // smaller packs and keep taller sacks on the seller side, behind the shelf.
  if(type==="ceramic" || type==="enamel") {
    const tubX=-Math.min(.20,width*.17), tubZ=depth*.19;
    profile(tubX,.315,tubZ,[[0,0],[.17,0],[.19,.021],[.205,.127],
      [.211,.13],[.20,.139],[.193,.128],[.178,.032],[0,.032]],reserveColor,"paint",12);
    for(const i of [0,1,2])
      profile(tubX,.325+i*.036,tubZ,[[0,0],[.157,0],[.173,.019],[.175,.029],[.168,.033]],
        pick(ENAMEL,i),"paint",12);
    carton(.09,.313,-depth*.20,.34,.23,.31,seed);
  } else {
    for(const i of [0,1]) carton(-.048+(i%2)*.13,.313,(i-.5)*depth*.50,.39,.24+(i%2)*.036,.292,seed+i);
    const behind=-width*.48-.30;
    sack(behind,centerY,depth*.32,.187,.63+seed%3*.045,1);
    sack(behind-.25,centerY,-depth*.29,.188,.48+seed%2*.07,4);
  }


  // Place taller opaque stock at the seller-side ends of selected counters.
  // Closed cartons and nested bowls add shoulder-height silhouettes but
  // don't extend the footprint or introduce another material pass.
  if (type === "ceramic" || type === "enamel") {
    const end = depth*.27*(seed%2 ? -1 : 1);
    const r=.101+seed%3*.009;
    const base=top+.005;
    profile(-width*.30,base,end,[[0,0],[r*.64,0],[r*.70,.09],
      [r,.16],[r*.985,.167],[r*.83,.138]],pick(ENAMEL,seed),"paint",8);
    for(let i=0;i<5+(seed%3);i++) profile(-width*.30,base+.139+i*.024,end,
      [[r*.75,0],[r*.97,.023],[r*.99,.029],[r*.89,.033]],pick(i%3===0?POT:ENAMEL,i+2),"paint",8);
  } else {
    const end = depth*.26*(seed%2 ? -1 : 1);
    const rear=-width*.31;
    const widths=[.346,.306,.252], heights=[.097,.085,.073];
    let y=top+.006;
    for(let i=0;i<(seed%3===2?2:3);i++) {
      carton(rear+i*.019,y,end-i*.023,widths[i],heights[i],.24-i*.021,seed+i);
      y+=heights[i];
    }
    if (seed%2===0) {
      profile(rear+.018,y,end,[[0,0],[.066,0],[.079,.015],[.083,.089],
        [.075,.113],[.055,.125],[0,.126]],pick(PACK,seed),"paper",9);
    }
  }

  // A second display depth; low objects sit on the aisle side, tall product
  // silhouettes stay behind the existing samples and don't obscure the aisle.
  const facingX=width*.40-.075;
  if(type==="ceramic" || type==="enamel") {
    for(const i of [0,1,2]){
      const v=(i-1)*depth*.291;
      const r=.089+i*.011, height=.105+(seed+i)%4*.043;
      const col=pick(type==="enamel"?POT:ENAMEL,i);
      profile(facingX,top+.004,v,[[0,0],[r*.74,0],[r*.76,.015],[r*.97,height*.82],[r,height],
        [r*.92,height+.004],[r*.89,height*.86],[r*.69,.026],[0,.026]],col,"paint",12);
      if(type==="enamel"){
        const handle = new T.TorusGeometry(r*.285,.010,4,8).rotateY(Math.PI/2).rotateX(.14);
        add(handle,facingX,top+height*.74,v-r*.98,GALVANIZED,"paint");
        const other=new T.TorusGeometry(r*.285,.010,4,8).rotateY(Math.PI/2).rotateX(-.14);
        add(other,facingX,top+height*.74,v+r*.98,GALVANIZED,"paint");
        if(i===1){
          profile(facingX,top+height+.006,v,[[0,.022],[r*.61,.014],[r*.99,.001],[r,0]],col,"paint",12);
          block(facingX,top+height+.032,v,.036,.020,.023,0x656052,"rubber");
        }
      }else{
        for(const j of [1,2,3]) profile(facingX,top+.008+j*.031,v,
          [[r*.75,0],[r*.93,.024],[r*.98,.033],[r*.92,.037]],j%2?col:pick(ENAMEL,j),"paint",12);
        profile(facingX,top+height-.036,v,[[r*.94,.011],[r,.014],[r*.96,.018]],
          pick(STOOL,2+i),"paint",12);
      }
    }
    return;
  }

  if (type==="spice" || type==="grain") {
    for (const i of [0,1,2]) {
      const v=(i-1)*depth*.292, r=.073+i*.003, h=.13+((seed+i)%3)*.024;
      // Ribbed, broad-sided jars approximate amber contents in a milky jar
      // without an independently sorted transparent glass pass for each item.
      const filled=pick(FOOD,i+3);
      profile(facingX,top+.004,v,[[0,0],[r*.8,0],[r,.023],[r,h*.44],[r*.97,h*.78],
        [r*.84,h*.92],[r*.74,h],[0,h]],filled,"food",10);
      profile(facingX,top+h-.01,v,[[0,0],[r*.79,0],[r*.82,.009],[r*.83,.021],[r*.78,.027],[0,.027]],
        i%2?0xb5ae96:0x96674c,"paint",10);
      tag(facingX+r*.994,top+h*.48,v,.071,.039,i);
    }
  }else{
    for (const i of [0,1,2]) {
      const v=(i-1)*depth*.287;
      const r=.074+(i%2)*.012, h=.145+(i%2)*.028;
      profile(facingX,top+.005,v,[[0,0],[r*.86,0],[r,.016],[r,h-.008],[r*.97,h],[0,h]],
        pick(PACK,i),"paper",9);
      tag(facingX+r*.98,top+h*.52,v,.081,.065,i);
      profile(facingX,top+h-.004,v,[[r*.95,0],[r*1.02,.007],[r*1.01,.015],[r*.98,.017]],
        0xbfa86b,"paint",9);
    }
  }

  // Behind the front tins, open stacked snack tubs cover the left or right
  // side of the counter. Use nested opaque shells and low payload mounds.
  for(const i of [0,1]) {
    const u=-width*.34, v=depth*(i-.5)*.45, rr=.108+((seed+i)%2)*.025;
    const hh=.104+(i%2)*.042;
    profile(u,top+.007,v,[[0,0],[rr*.74,0],[rr*.83,.029],[rr,hh],[rr*.954,hh],
      [rr*.89,hh-.015],[rr*.75,.033],[0,.033]],i%2?0xb6ae92:0xa59981,"paint",11);
    for(const k of [0,1,2,3]){
      const a=k*2.39996+seed, radius=rr*.39*Math.sqrt(k/3);
      add(new T.SphereGeometry(1,6,4).scale(rr*.44,hh*.21,rr*.39),u+Math.cos(a)*radius,
        top+hh*.88+k*.004,v+Math.sin(a)*radius,pick(PICK,i+k),"nuts");
    }
  }

  // Hanging strips are seller-side, in sight between the ironwork and jars.
  // Original merchandising photos show distinct clusters, not a full curtain.
  const hangX = -width*.53 - .17;
  const hangSide=seed%2===0?1:-1;
  const hangZ=hangSide*.66;
  const railY=2.378-(seed%3)*.054;
  block(hangX,railY,hangZ,.026,.026,1.20,0x655b47,"wood");
  for (let col=0;col<5;col++){
    const v=hangZ+(col-2)*.182+.021*Math.sin(col*7+seed);
    let floor=railY-.04;
    const strips=col===2?2:(seed+col)%3===0?4:3;
    for(let row=0;row<strips;row++){
      const y=floor-.076,rowW=.127-(row%2)*.016;
      block(hangX,y+.077,v,.012,.035,.018,0x8f7e55,"woven");
      const g=new T.BoxGeometry(.070,.145,rowW,1,3,2);
      const p=g.getAttribute("position");
      for(let k=0;k<p.count;k++){
        const yy=p.getY(k), edge=Math.pow(Math.abs(yy)/.074,3);
        p.setX(k,p.getX(k)*(1-edge*.75)+yy*.11);
        p.setZ(k,p.getZ(k)*(1-edge*.06));
      }
      g.computeVertexNormals();
      add(g,hangX,y,v,pick(PACK,col+row),"paper",Math.sin(col*.68)*.18);
      tag(hangX+.035,y+.004,v,rowW*.57,.063,col+row);
      floor -= .159+(row%2)*.012;
    }
  }
}
