import { makeRollingShutter, rollingShutterFinish } from "./binhTayRollingShutter";
import * as T from "three";
import { CURB_HEIGHT, rect, type Solid } from "../simulation/boarding";
import { batch, box, label, material, plane } from "../simulation/scene-kit";
import { createWorldFacadePBR } from "./pbrTextures";
import { bindBinhTayTrading } from "./binhTayTrading";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import { buildBinhTayShopfrontStock } from "./binhTayShopfrontStock";
import { buildBinhTayWestInfrastructure } from "./binhTayWestInfrastructure";
import { binhTayWestGalleryX } from "./binhTaySite";

/** One compact stretch outside the memorial court, not a narrowing of the main entrances. */
export const BINH_TAY_FACING = {
  front: binhTayWestGalleryX(-34.97), back: binhTayWestGalleryX(-31.56), z0: -126.08, z1: -114.88, width: 2.8,
  leftStockEdge: binhTayWestGalleryX(-37.63), pathX: binhTayWestGalleryX(-36.23),
  bays: [
    { z: -116.28, code: "C12", sign: "GIÀY DÉP SỈ", schedule: 2, kind: "shoes" },
    { z: -119.08, code: "B5", sign: "THUẬN PHÁT · RAU CỦ", schedule: 7, kind: "produce" },
    { z: -121.88, code: "C14", sign: "MỨT · HẠT KHÔ", schedule: 9, kind: "dry" },
    { z: -124.68, code: "C15", sign: "KHO · HÀNG KHÔ", schedule: null, kind: "store" },
  ],
} as const;
const plan = BINH_TAY_FACING;
const middleX = (plan.front + plan.back) / 2;
export const BINH_TAY_FACING_EDGE = plan.front - .145;
const floor = CURB_HEIGHT + .011;

export function binhTayFacingSolids(): Solid[] {
  // The back bar and three larger counters are furniture, not a barrier in the aisle.
  const boundaries = [plan.z0, plan.z0+plan.width, plan.z0+2*plan.width, plan.z0+3*plan.width, plan.z1];
  return [
    rect(plan.back, (plan.z0+plan.z1)/2, .14, plan.z1-plan.z0),
    ...boundaries.map(z => rect((BINH_TAY_FACING_EDGE+plan.back)/2, z, plan.back-BINH_TAY_FACING_EDGE, .188)),
    ...plan.bays.filter(b => b.kind !== "produce").map(b => rect(plan.front+.53, b.z, 1.02, 2.62)),
  ];
}

export function buildBinhTayFacingAisle(hall:T.Group, solids:Solid[]) {
  solids.push(...binhTayFacingSolids());
  const fixed=new T.Group(), moving=new T.Group();
  fixed.name="BinhTay-facing-aisle-structure";moving.name="BinhTay-facing-aisle-trade";
  moving.userData.binhTayMutable=true;
  hall.add(fixed,moving);
  const plaster=createWorldFacadePBR("painted_plaster_wall","#bdb39d",2.0,.49,.91);
  const frame=createWorldFacadePBR("painted_plaster_wall","#bdb5a1",.64,.55,.92);
  const strip=createWorldFacadePBR("concrete_wall_007","#a69c82",1.1,.63,.94);
  const mint=createWorldFacadePBR("painted_plaster_wall","#71867c",1.1,.47,.92);
  const jamb=material(0x6e7164,.94);
  const soot=material(0x776e5f,.94);
  const awningGreen=material(0x4b685b,.94);
  const awningCream=material(0xc3bba0,.97);
  const ceiling=createWorldFacadePBR("concrete_wall_007","#817f72",1.9,.47,.94);
  const pipe=material(0x7a5148,.84);
  const tube=new T.MeshBasicMaterial({color:0xe7e5d9,toneMapped:false});
  const trim=material(0x535b54,.87,.30);
  const finish=rollingShutterFinish();
  const oxidized=createWorldFacadePBR("painted_plaster_wall","#667c76",.95,.42,.94);
  const oxidizedRib=material(0x7a8c82,.91,.18);
  const kick=material(0x64665a,.96);
  const stockMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,
    emissive:0x8e7b62,emissiveIntensity:.18});
  const bounds=plan.back-plan.front, length=plan.z1-plan.z0, middleZ=(plan.z0+plan.z1)/2;
  box(fixed,[plan.back,floor+1.48,middleZ],[.14,2.96,length],plaster);
  box(fixed,[middleX,floor+2.91,middleZ],[bounds+.22,.188,length],ceiling,false);
  box(fixed,[plan.front-.019,floor+2.82,middleZ],[.215,.214,length],frame,false);
  box(fixed,[plan.front-.105,floor+3.049,middleZ],[.085,.075,length],pipe,false);
  // A common fascia rhythm and posts on both ends keep the new row from looking like separate kiosks.
  const jambWidth = (i: number) => i===0 || i===plan.bays.length ? .24 : .157;
  for(let i=0;i<=plan.bays.length;i++){
    const z=plan.z0+i*plan.width;
    const inset=i===2?.22:i===3?.09:0;
    const frontX=plan.front+inset;
    box(fixed,[middleX+inset*.5,floor+1.41,z],[bounds-inset,2.82,.13],i===3?mint:plaster,false);
    // Carry each recessed jamb back to the common guide plane. This closes
    // the sideways slit behind the produce stand without moving its partition.
    box(fixed,[plan.front+inset*.5-.019,floor+1.36,z],[.18+inset,2.72,jambWidth(i)],frame,false);
    box(fixed,[frontX-.045,floor+.435,z],[.211,.87,i%2===0?.218:.188],i===2?mint:strip,false);
    box(fixed,[frontX-.043,floor+.072,z],[.216,.144,.237],soot,false);
    if(i===1||i===3)box(fixed,[frontX-.039,floor+1.70,z+.091],[.14,.86,.026],jamb,false);
  }
  for(const [i,bay] of plan.bays.entries()) {
    const z=bay.z;
    const fronts = [
      { width:2.33,h:.335,y:2.84,bg:"#ded2ad",ink:"#842c24",name:"HIỆP TÍN",tip:"GIÀY DÉP • BÁN SỈ" },
      { width:1.87,h:.219,y:2.81,bg:"#e1d7b7",ink:"#395b4a",name:"THUẬN PHÁT",tip:"RAU CỦ" },
      { width:2.24,h:.309,y:2.823,bg:"#ded5b6",ink:"#873b2e",name:"PHÚC KÝ",tip:"MỨT • HẠT KHÔ" },
      { width:1.55,h:.166,y:2.77,bg:"#74766a",ink:"#ebe0bd",name:"KHO HÀNG KHÔ",tip:"" },
    ] as const;
    const f=fronts[i];
    const sign=label(512,94,ctx=>{
      ctx.fillStyle=f.bg;ctx.fillRect(0,0,512,94);
      ctx.strokeStyle=f.ink;ctx.strokeRect(4,4,504,86);
      // Mask the shine with aged paint variation, not a flat UI tile.
      for(let k=0;k<26;k++){
        const a=Math.sin(k*1.79)*251+253,b=(k*37)%91;
        ctx.fillStyle=k%2?"#63584212":"#ffedc123";
        ctx.fillRect(a,b,10+(k%9)*4,1+(k%4));
      }
      ctx.fillStyle=f.ink;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="bold 27px sans-serif";ctx.fillText(bay.code,50,48);
      ctx.fillRect(88,15,2,64);
      ctx.font=i===0||i===2?"bold 42px serif":"bold 33px sans-serif";
      ctx.fillText(f.name,297,f.tip?38:49);
      if(f.tip){ctx.font="bold 17px sans-serif";ctx.fillText(f.tip,300,72);}
    });
    plane(fixed,[plan.front-.134,floor+f.y,z+(i===3?.19:0)],[f.width,f.h],sign,-Math.PI/2);

    const panel=bay.kind==="produce"?plan.front+.03:plan.front+.015;
    // Labels run in descending Z, while the posts were built in ascending Z.
    const post = plan.bays.length-1-i;
    const left = plan.z0+plan.width*post+jambWidth(post)/2;
    const right = plan.z0+plan.width*(post+1)-jambWidth(post+1)/2;
    const blindZ = (left+right)/2, span = right-left;
    const blindName=`BinhTay-facing-blind-${bay.code}`;
    if(bay.schedule===null) {
      const blind=new T.Group();
      blind.name=blindName;
      moving.add(blind);
      blind.position.set(panel,floor+2.66,blindZ);
      box(blind,[0,-1.33,0],[.09,2.66,span],oxidized,false);
      for(let r=0;r<23;r++){
        const y=-.063-r*.114;
        box(blind,[-.054,y,0],[.029,.025,span-.01],r%5===0?trim:oxidizedRib,false);
      }
      box(blind,[-.058,-2.572,0],[.021,.14,span-.01],kick,false);
      for(const u of [-1.18,1.18])box(blind,[-.069,-1.35,u],[.039,2.58,.043],jamb,false);
      box(blind,[-.077,-2.34,.40],[.032,.068,.23],trim,false);
      const wear=new T.Group();
      const marks=makeMarketMeshBuilder();
      for(let w=0;w<31;w++){
        const u=Math.sin(w*11.23)*1.12, y=-2.45+Math.pow((w*17%23)/23,3)*.83;
        marks.block(-.076,y,u,.006,.009+w%4*.004,.024+w%6*.021,w%3?0x7d7869:0xad9b7c,.02*Math.cos(w));
      }
      wear.add(marks.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));
      blind.add(wear);
      batch(blind);
    } else {
      const cartGoods=new T.Group();
      cartGoods.name=`BinhTay-facing-stock-${bay.code}`;
      const { mesh: blind, setDrop }=makeRollingShutter(span,2.66,new T.Color(0x657168),finish,i);
      blind.name=blindName;
      blind.position.set(panel,floor+2.66,blindZ);
      blind.rotation.y=-Math.PI/2;
      moving.add(cartGoods,blind);
      box(cartGoods,[plan.front+.22,floor+2.59,z],[.075,.039,2.03],tube,false);
      if (bay.kind === "shoes" || bay.kind === "dry") {
        const goods=buildBinhTayShopfrontStock(bay.kind,hall);
        goods.position.set(plan.front,floor,z);
        // Positive local depth is into the bay, away from the central aisle.
        goods.rotation.y=Math.PI/2;
        cartGoods.add(goods);
        const valance=new T.Group();
        valance.name="BinhTay-striped-awning";
        const fabric=makeMarketMeshBuilder();
        for(let stripe=0;stripe<16;stripe++){
          const along=z-1.15+stripe*.153, tint=stripe%2?0x4e6e60:0xc3bba0;
          fabric.add(new T.BoxGeometry(.49,.019,.154).rotateZ(.27)
            .translate(plan.front-.257,floor+2.49,along),tint,.13);
          box(valance,[plan.front-.495,floor+2.397,along],[.024,.129,.154],
            stripe%2?awningGreen:awningCream,false);
        }
        const cover=fabric.mesh(stockMaterial);
        cover.receiveShadow=false;
        valance.add(cover);
        batch(valance);
        cartGoods.add(valance);
      }
      bindBinhTayTrading(hall,bay.schedule,open=>{
        cartGoods.visible=open>0;
        setDrop(2.66*(1-open*.935));
      });
    }
  }
  batch(fixed);
  buildBinhTayWestInfrastructure(hall);
}
