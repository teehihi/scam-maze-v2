import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CURB_HEIGHT } from "../simulation/boarding";

export const marketPalette = {
  paper: 0xb8946b, twine: 0xa18d61, metal: 0x69716b,
  rack: 0x68635b, cloth: [0xa53f43,0x413e64,0xc38d43,0x4e776a,0xb59191,0x9c9b65,0xd4c4a8,0x5f6481],
  dried: [0x9e6747,0x9b8759,0xa1663e,0x6f5241,0xc68d50,0xb1a978],
};

export function makeMarketMeshBuilder() {
  const pieces: T.BufferGeometry[] = [];
  const add = (geo: T.BufferGeometry, color: number, grain = .065) => {
    const p = geo.getAttribute("position"), values = new Float32Array(p.count * 3), c = new T.Color(color);
    for (let i=0; i<p.count; i++) {
      const m = 1 + grain * (Math.sin(p.getX(i)*47+p.getY(i)*53) * .55 + Math.cos(p.getZ(i)*37)*.45);
      values.set([c.r*m,c.g*m,c.b*m],i*3);
    }
    geo.setAttribute("color", new T.BufferAttribute(values,3)); pieces.push(geo);
  };
  const block = (u:number,y:number,v:number,w:number,h:number,d:number,c:number,a=0) =>
    add(new T.BoxGeometry(w,h,d).rotateY(a).translate(u,y,v),c);
  const bowl = (u:number,y:number,v:number,width:number,h:number,c:number,contents:number) => {
    const r=width*.5;
    // Open rim and the uneven mound are one opaque material batch; no clear-plastic rendering pass.
    const path=[new T.Vector2(0,0),new T.Vector2(r*.69,0),new T.Vector2(r*.91,h*.72),new T.Vector2(r,h),
      new T.Vector2(r*.88,h),new T.Vector2(r*.68,h*.19),new T.Vector2(0,h*.19)];
    add(new T.LatheGeometry(path,16).translate(u,y,v),c,.15);
    for(let k=0;k<9;k++){
      const a=k*2.39996, rad=r*.62*Math.sqrt(k/9);
      add(new T.SphereGeometry(1,6,4).scale(r*.34,h*.36,r*.38).rotateY(a)
        .translate(u+Math.cos(a)*rad,y+h*(.87-k*.025),v+Math.sin(a)*rad),contents,.18);
    }
  };
  const bundle = (u:number,y:number,v:number,w:number,h:number,d:number,c:number,seed:number) => {
    // A lumpy, squared-off parcel wrapping with a pinched seam, inspired by paper-wrapped wholesale goods.
    const r=new T.BoxGeometry(w,h,d,2,2,2), p=r.getAttribute("position");
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const edge=Math.min(1,(Math.abs(x)/w+Math.abs(y)/h+Math.abs(z)/d)*.64);
      const creases=Math.sin(x*95+seed)*Math.cos(z*93-y*102)*.035;
      p.setXYZ(i,x*(1-edge*.09+creases),y*(1-edge*.16+creases),z*(1-edge*.11-creases));
    }
    r.computeVertexNormals();
    const a=.11*Math.sin(seed*2.8);
    add(r.rotateY(a).translate(u,y+h*.5,v),c,.13);
    block(u,y+h*.54,v+d*.49,.012,h*.87,.008,marketPalette.twine,a);
    block(u,y+h*.962,v,.013,.009,d*.95,marketPalette.twine,a);
    block(u+w*.22,y+h*.75,v+d*.49,w*.17,h*.22,.014,seed%3===0?0x778b92:0xdad1b6,a);
  };
  const drape = (u:number,y:number,v:number,w:number,h:number,idx:number) => {
    // Folded cloth hanging below the sample rail; bands and selvages share the same mesh.
    const cloth = new T.PlaneGeometry(w,h,7,9), p=cloth.getAttribute("position");
    const colors=new Float32Array(p.count*3), c=new T.Color(marketPalette.cloth[idx%marketPalette.cloth.length]);
    const edge=new T.Color(0xe2d1b3), pale=c.clone().lerp(edge,.37);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),a=p.getY(i), ux=x/w+.5, vy=a/h+.5;
      const wave=Math.sin(ux*15+idx)*(.021+(1-vy)*.025);
      p.setXYZ(i,x+u,a+y-h/2,v+wave);
      const col=(ux<.125||ux>.875)?pale:idx%3===0&&Math.floor(vy*17)%5===2?pale:c;
      colors.set([col.r,col.g,col.b], i*3);
    }
    cloth.computeVertexNormals();
    cloth.setAttribute("color",new T.BufferAttribute(colors,3));
    pieces.push(cloth);
  };
  const mesh = (surface: T.Material) => {
    const merged=mergeGeometries(pieces);
    for(const g of pieces)g.dispose();
    if (!merged) throw new Error("Bình Tây stock geometry is not mergeable");
    const m=new T.Mesh(merged,surface);
    m.receiveShadow=true;
    return m;
  };
  return { add,block,bowl,bundle,drape,mesh };
}

type MarketStall = { id: string; x: number; z: number; yaw: number; width: number; depth: number };
export const FOREGROUND_MERCH_STALLS = ["A4","A5","B5"] as const;
export function mountBinhTayForegroundMerch(stalls: T.Group, plan: readonly MarketStall[]) {
  if(stalls.getObjectByName("BinhTay-market-merchandise"))return;
  const row=new T.Group(); row.name="BinhTay-market-merchandise";
  const cloth = new T.MeshStandardMaterial({ vertexColors:true, roughness:.94, side:T.DoubleSide });
  const opaque = new T.MeshStandardMaterial({ vertexColors:true, roughness:.87 });
  for(const id of FOREGROUND_MERCH_STALLS) {
    const slot=plan.find(s=>s.id===id);
    if(!slot)continue;
    const kit=makeMarketMeshBuilder();
    if(id==="A4") {
      // The rear set hangs against the wall; the short fold table stays inside the existing A4 footprint.
      kit.block(0,2.45,-2.07,2.39,.059,.061,marketPalette.rack);
      for(let j=0;j<11;j++) {
        const u=-1.09+j*.217;
        kit.drape(u,2.43+(j%2)*.014,-2.04+(j%3)*.027,.226+(j%3)*.015,1.17+(j%5)*.122,j+2);
      }
      kit.block(0,.78,-1.04,.92,.055,.48,0x68635a);
      for(const u of [-.39,.39])for(const v of [-1.246,-.834])kit.block(u,.372,v,.048,.75,.049,0x68635a);
      for(let j=0;j<5;j++)for(let k=0;k<4+j%3;k++){
        const c=marketPalette.cloth[(j*3+k+2)%marketPalette.cloth.length];
        kit.block(-.36+j*.18+Math.sin(k)*.012,.834+k*.063,-1.06,.18,.057,.37,c,Math.sin(j+k)*.07);
      }
      kit.block(0,.797,.413,2.36,.063,.51,0x726453);
      for(const u of [-1.08,1.08])for(const v of [.19,.63])kit.block(u,.382,v,.048,.762,.049,0x68635a);
      for(let j=0;j<8;j++)for(let k=0;k<3+(j*7)%5;k++){
        const c=marketPalette.cloth[(j+k*3+4)%marketPalette.cloth.length];
        const u=-1.015+j*.288+Math.sin(k*4+j)*.025;
        const v=.382+Math.cos(j*2+k)*.027;
        kit.block(u,.85+k*.065,v,.253+(j%3)*.013,.061,.401-(k%3)*.025,c,Math.sin(j+k)*.10);
        if (k===2 && j%3===0) kit.block(u,.858+k*.065,v+.194,.24,.018,.012,0xb6a18a);
      }
      for(let j=0;j<3;j++) {
        const u=-.89+j*.82;
        kit.drape(u,.87,.667,.37,.43+j*.066,j+5);
      }
    } else if(id==="A5") {
      // Bulk samples on the counter opposite the existing row of jars, with sealed takeaway packets.
      kit.bowl(.76,1.17,.18,.30,.072,0x8e6946,0xb47b4a);
      kit.bowl(.45,1.17,.23,.249,.060,0xa67b53,0x92684a);
      kit.bowl(.91,1.17,-.12,.227,.066,0x866844,0xce9a58);
      kit.bundle(.57,1.17,-.16,.28,.15,.22,0xb19368,3);
      kit.bundle(.25,1.17,-.21,.20,.21,.20,0xc1a172,8);
      kit.bundle(.28,1.388,-.22,.23,.12,.19,0xbd9b67,6);
      kit.bundle(.73,1.325,-.20,.31,.097,.22,0xc6a274,5);
      kit.block(.75,1.241,.335,.42,.118,.019,0xbeb1a0,-.065);
      kit.block(.75,1.257,.347,.31,.012,.003,0x594838,-.065);
    } else {
      // Sorting/packing supplies rest on the vendor side, not in the customer walking lane.
      const u=.98,v=-.66;
      kit.block(u,.13,v,.48,.12,.44,0x435950);
      for(const d of [-.208,.208])kit.block(u,.198,v+d,.48,.231,.021,0x526b5d);
      for(const d of [-.227,.227])kit.block(u+d,.198,v,.022,.231,.431,0x526b5d);
      kit.bundle(u,.18,v,.411,.31,.375,0xb28f6a,1);
      kit.bundle(u-.06,.493,v-.015,.34,.24,.314,0xc2a27a,2);
      kit.bowl(u-.64,.02,v+.15,.45,.10,0x82796d,0x829062);
      kit.block(u-.28,.705,v-.10,.234,.134,.22,0x536555,-.07);
      kit.bowl(u-.28,.776,v-.10,.281,.043,0x888d83,0x8c934e);
    }
    const geo=kit.mesh(id==="A4"?cloth:opaque);geo.name=`BinhTay-merch-${id}`;
    geo.position.set(slot.x,CURB_HEIGHT+.014,slot.z);
    geo.rotation.y=slot.yaw;row.add(geo);
  }
  stalls.add(row);
  return row;
}
