import * as T from "three";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import albedoUrl from "./assets/binh-tay-stock-albedo.webp";
import normalUrl from "./assets/binh-tay-stock-normal.webp";
import roughnessUrl from "./assets/binh-tay-stock-roughness.webp";

const finish = { woven:0, rubber:1, wood:2, paper:3, paint:4, ginger:5, nuts:6, food:7 } as const;
type Finish = keyof typeof finish;
const stockSurfaces = new WeakMap<T.Group,T.MeshStandardMaterial>();
function materialForStock(hall:T.Group) {
  const cached=stockSurfaces.get(hall);
  if (cached) return cached;
  const loader = new T.TextureLoader();
  const map = loader.load(albedoUrl), normalMap = loader.load(normalUrl), roughnessMap = loader.load(roughnessUrl);
  map.colorSpace = T.SRGBColorSpace;
  for(const texture of [map,normalMap,roughnessMap])texture.anisotropy=4;
  const stockSurface = new T.MeshStandardMaterial({
    vertexColors:true,map,normalMap,roughnessMap,roughness:1,
    normalScale:new T.Vector2(.37,.37),metalness:0,
    emissive:0x665e52,emissiveIntensity:.075,
  });
  stockSurface.name="BinhTay-shared-stock-atlas";
  stockSurfaces.set(hall,stockSurface);
  return stockSurface;
}
function makeStockKit() {
  const kit=makeMarketMeshBuilder();
  const add=(geo:T.BufferGeometry,color:number,grain=.065,material:Finish="paint",frontOnly=false)=>{
    const uv=geo.attributes.uv;
    const front=frontOnly ? new Set<number>() : null;
    if(front && geo.index){
      // BoxGeometry's sixth face is -Z. Use its indices, not the deformed normals,
      // so a crease never sends adjacent vertices of one triangle to separate tiles.
      const face=geo.groups[5];
      for(let i=face.start;i<face.start+face.count;i++)front.add(geo.index.getX(i));
    }
    for(let i=0;i<uv.count;i++){
      const tile=front && !front.has(i) ? finish.paper : finish[material];
      // Guard the borders so oblique views don't sample a neighboring finish.
      uv.setXY(i,(tile%4+.031+.938*uv.getX(i))/4,
        (1-Math.floor(tile/4)+.031+.938*uv.getY(i))/2);
    }
    kit.add(geo,color,grain);
  };
  const block=(u:number,y:number,v:number,w:number,h:number,d:number,c:number,a=0,m:Finish="paint")=>
    add(new T.BoxGeometry(w,h,d).rotateY(a).translate(u,y,v),c,.065,m);
  return {add,block,mesh:kit.mesh};
}
type Kit = ReturnType<typeof makeStockKit>;
const trim = 0x555952;
const rubber = [0x2b3039, 0x333635, 0x403333, 0xc3bba6, 0x384b61, 0x69534a];
const uppers = [0x942f4d, 0x789b75, 0x245e8d, 0xba7623, 0x342f36, 0xd5ac9f, 0x625070, 0xc8c4af];
const packets = [0xab392c, 0xce8a34, 0x53774c, 0xaa603d, 0xb9a374, 0x793d3b, 0xbeaa7e];

/** Display local space: +Z goes into the bay; (0,0,0) is the shutter centerline at floor height. */
export function buildBinhTayShopfrontStock(kind: "shoes" | "dry",hall:T.Group) {
  const kit = makeStockKit();
  if (kind === "shoes") addFootwear(kit);
  else addPreserves(kit);
  const mesh = kit.mesh(materialForStock(hall));
  mesh.name = `BinhTay-display-${kind}`;
  return mesh;
}

function addFootwear(kit: Kit) {
  // Open sample rack in front of backstock; crates sit on the same plinth as the rack.
  kit.block(0, .059, .53, 2.48, .118, .96, 0x726856,0,"wood");
  for (const u of [-1.16, 1.16]) kit.block(u, 1.1, 1.66, .054, 2.2, .048, trim);
  for (let r=0;r<4;r++) {
    const y=.27+r*.485;
    kit.block(0,y,1.66,2.32,.04,.48,0x83735f,0,"wood");
    for(let i=0;i<7;i++) {
      if((r+i*3)%11===0)continue;
      const u=-.96+i*.316;
      for(let j=0;j<1+(r+i*3)%3;j++) {
        const v=1.66+Math.sin(i*3+j)*.04;
        kit.block(u,y+.075+j*.105,v,.288,.101,.345,[0x827963,0x746559,0x827c6a,0xa28f69][(r+i+j)%4],.1*Math.cos(r+i+j),"paper");
        kit.block(u+.052,y+.077+j*.105,v-.174,.098,.048,.008,0xbaae8e);
      }
    }
  }
  for (const u of [-1.22, .28, 1.2]) kit.block(u, 1.14, .20, .041, 2.2, .044, trim);
  for (let row = 0; row < 7; row++) {
    const height = .41 + row * .266;
    kit.block(0, height - .037, .194 + row * .012, 2.39, .028, .028, trim);
    for (let col = 0; col < 13; col++) {
      if ((row * 13 + col * 7) % 29 < 2) continue;
      const u = -1.09 + col * .18 + Math.sin(row * 3 + col) * .015;
      const i = row * 13 + col;
      const tone = uppers[(Math.floor(col/2) * 3 + row) % uppers.length];
      const sole = rubber[(i * 7) % rubber.length];
      const w = .033 + (i % 5) * .003;
      const h = .104 + (i % 4) * .011;
      const angle = Math.sin(i * 2.23) * .19;
      // The toe, heel and raised strap read as a sandal, even at walking distance.
      const face = .139 + row * .011 + Math.sin(i*3) * .031;
      const hang = height + .022*Math.sin(i*3.72);
      const part = (g: T.BufferGeometry, color: number,tex:Finish) => kit.add(
        g.rotateY(Math.sin(i*1.8)*.20).rotateZ(angle).translate(u,hang,face),color,.13,tex);
      // Cylindrical construction keeps the outsole flat. The silhouette tapers at the heel
      // and mirrors an instep instead of looking like a vertically stretched sphere.
      const foot = (width:number,length:number,depth:number) => {
        const g=new T.CylinderGeometry(1,.985,depth,12).rotateX(Math.PI/2);
        const p=g.attributes.position;
        for(let vertex=0;vertex<p.count;vertex++){
          const along=p.getY(vertex), x=p.getX(vertex);
          const arch=.16*Math.exp(-Math.pow((along+.24)/.48,2));
          const sign=i%2?1:-1;
          p.setXY(vertex,width*(x*(.87+.15*along-arch)+sign*.11*(1-along)),length*along);
        }
        g.computeVertexNormals();
        return g;
      };
      part(foot(w,h,.024),sole,"rubber");
      part(foot(w*.89,h*.91,.004).translate(0,0,-.013),i%4===0?0xb4956d:sole,"rubber");
      if(i%3===0){
        // A broad webbed slide strap with open ends, not a bulb pasted on the toe.
        for(let n=0;n<5;n++){
          const stride=w*.36, x=(n-2)*stride;
          const arch=.034-.013*Math.abs(n-2);
          part(new T.BoxGeometry(stride*1.09,.059,.011).rotateY((n-2)*.30)
            .translate(x,h*.30,-.015-arch),tone,"woven");
        }
      }else{
        for(const dir of [-1,1]){
          part(new T.BoxGeometry(.015,h*.68,.010).rotateZ(dir*.52).rotateX(.26)
            .translate(dir*w*.44,h*.29,-.035),tone,i%3===1?"woven":"rubber");
        }
      }
      part(new T.BoxGeometry(.009,.027,.029).translate(0,h*.97,.008),0x77746a,"paint");

    }
  }
  for (const [i, u] of [-.88, -.24, .41, 1.02].entries()) {
    const c = [0x465b6c, 0x775042, 0x4c6658, 0x514e42][i];
    kit.block(u, .153, .57, .56, .08, .49, c,0,"wood");
    for (const s of [-1, 1]) kit.block(u+s*.26,.253,.57,.035,.22,.49,c,0,"wood");
    for(const zz of [.35,.79])for(let slat=0;slat<3;slat++)kit.block(u,.201+slat*.072,zz,.52,.045,.024,c,0,"wood");
    for (let r=0;r<3;r++) for (let j=0;j<4;j++) {
      const y=.21+r*.055, x=u-.17+j*.112, z=.50+(j%2)*.095;
      kit.add(new T.SphereGeometry(1, 8, 4).scale(.048,.023,.18).rotateY(Math.sin(j+r)*.24)
        .translate(x,y,z), rubber[(i+r+j)%rubber.length], .11,"rubber");
      kit.block(x,y+.029,z-.035,.078,.026,.07,uppers[(i*3+r+j)%uppers.length], .10*Math.sin(j),"woven");
    }
  }
}

function addPreserves(kit: Kit) {
  // Open-topped containers of mứt and nuts at the counter; stock in bags high behind it.
  kit.block(0, .74, .53, 2.56, .08, .99, 0x907758,0,"wood");
  kit.block(0, .39, .52, 2.43, .75, .87, 0x716f60);
  kit.block(0, .10, .08, 2.42, .18, .028, 0x4d5249);
  kit.block(0, .67, .074, 2.42, .035, .02, 0x969487);
  for (const u of [-1.02, .06, 1.02]) kit.block(u,.39,.076,.028,.53,.021,0x5c655a);
  for (let j = 0; j < 9; j++) for (let row = 0; row < 2; row++) {
    const u = -1.13+j*.28, v = .245+row*.29, h = .105+(j%3)*.034;
    const fill = packets[(j*3+row)%packets.length];
    kit.block(u, .794+h*.34, v, .235, h*.68, .238, fill, .025*Math.sin(j),"food");
    for (const d of [-1,1]) {
      kit.block(u, .815+h*.47, v+d*.119, .244,h*.83,.012,0xaba798);
      kit.block(u+d*.116, .815+h*.47, v, .012,h*.83,.239,0xb3ab93);
    }
    kit.block(u, .824+h*.42, v-.130, .126,.053,.007,0xe6deb9,.04*Math.sin(j));
    for (let n=0;n<3;n++) kit.block(u-.037+n*.036,.822+h*.43,v-.135,.019,.009,.004,0x5e463c);
    for(let n=0;n<6;n++){
      const x=u+Math.sin(n*2.399)*(.026+n*.012), z=v+Math.cos(n*2.399)*(.026+n*.012);
      kit.add(new T.SphereGeometry(1, 5, 2).scale(.026,.014,.034).rotateY(n)
        .translate(x,.8+h*.72+(n%3)*.013,z),fill,.27,"food");
    }
  }
  for (let row=0;row<4;row++){
    const y=[.675,1.092,1.626,2.018][row];
    kit.block(0,y,1.72,2.53,.041,.48,0x63736a);
    for(let col=0;col<10;col++){
      const u=-1.11+col*.247+Math.sin(col*1.9+row*3.8)*.027;
      const h=.200+((col+row*5)%6)*.036, v=1.64+Math.sin(col*row+3)*.055;
      if ((row*3+col*7)%23 === 1) continue;
      const a=.19*Math.sin(col*3.6+row);
      const tint=[0xd2b987,0xd6c498,0xb1ad8d,0xcbab82,0xb5a583][(row*3+col)%5];
      const w=.18+(col%4)*.013, d=.141+(col%2)*.032;
      const bag = new T.BoxGeometry(w,h,d,3,4,1);
      const p=bag.attributes.position;
      for(let vert=0;vert<p.count;vert++){
        const x=p.getX(vert)/w, y=p.getY(vert)/h, z=p.getZ(vert)/d;
        const pinch=1-.64*Math.pow(Math.abs(y)*2,6);
        const bulge=1-.32*Math.pow(Math.abs(x)*2,3);
        p.setXYZ(vert,w*x*(.94+.06*Math.sin(row+col+y*8)),h*y+.010*Math.sin(x*8+col),
          d*z*pinch*bulge+.008*Math.sin(x*11+y*13+col+row));
      }
      bag.computeVertexNormals();
      kit.add(bag.rotateZ(a).rotateY(Math.sin(col*3+row)*.28)
        .translate(u,y+h*.5+.024,v),tint,.16,(row+col)%3?"ginger":"nuts",true);
      kit.block(u,y+h+.026,v,w*.97,.015,.031,tint,a,"paper");

    }
  }
  // A hanging strip of sample packs frames the opening, without an extra material or draw.
  kit.block(-1.06,2.24,.50,.30,.024,.036,trim);
  for(let i=0;i<7;i++){
    const y=2.14-i*.117, u=-1.06+Math.sin(i)*.023;
    kit.block(u,y,.489,.141,.101,.043,0xdfc0a0,.09*Math.sin(i),i%2?"nuts":"ginger");

  }
}
