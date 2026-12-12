import * as T from "three";
import { box, material } from "../simulation/scene-kit";
import { BINH_TAY_EXPANSION_WINGS } from "./binhTayExpansionPlan";

const CANOPY=BINH_TAY_EXPANSION_WINGS.canopy;
const STEEL_RIB_SPACING=.15;
const STEEL_SHEET_WIDTH=1.05;
const CANOPY_SHADOW_FLOOR=2.75;
const COLUMN_TOP_WEST=3.60;
const COLUMN_TOP_EAST=3.19;
const ROOF_X0=CANOPY.x0-.22;
const ROOF_X1=CANOPY.x1+.29;
const GUTTER_X=ROOF_X1-.01;

/** 2006-era perimeter sheds set below the original tile eaves, not a tiled
 * hall stretched over the fresh-food row. Roof shape is model space in metres. */
export function binhTayShedHeight(x:number) {
  const u=(x-CANOPY.x0)/(CANOPY.x1-CANOPY.x0);
  return T.MathUtils.lerp(COLUMN_TOP_WEST,COLUMN_TOP_EAST,u);
}

function beam(wings:T.Group,a:T.Vector3,b:T.Vector3,w:number,h:number,m:T.Material) {
  const d=b.clone().sub(a);
  const mesh=box(wings,a.clone().lerp(b,.5).toArray(),[w,d.length(),h],m);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  return mesh;
}

export function buildBinhTayStreetCanopy(wings:T.Group,postZ:readonly number[],tubeGlass:T.Material) {
  const iron=material(0x414843,.87,.25);
  const gutter=material(0x706c58,.89,.14);
  const holder=new T.Group();
  holder.name="BinhTay-PhanVanKhoe-steel-shed";
  wings.add(holder);

  // Use real ribs, not alternating painted bands. All sheets are one indexed
  // mesh with vertex variation; no added texture fetch or reflection pass.
  const sheetMaterial=new T.MeshStandardMaterial({
    color:0xffffff,vertexColors:true,roughness:.87,metalness:.24,side:T.DoubleSide,
  });
  const zStart=CANOPY.z0-.18,zEnd=CANOPY.z1+.19;
  const points:number[]=[], indices:number[]=[], colors:number[]=[];
  const xGrid=[ROOF_X0,ROOF_X0+.20,CANOPY.x0+1.50,CANOPY.x0+3.20,
    CANOPY.x0+4.75,ROOF_X1-.24,ROOF_X1];
  const scratch=new T.Color();
  const colorsBySheet=[0x979589,0x9b9c90,0x85887f,0xa6a196,0x8e9083,0x9b9989,0x8d8b77];
  let sheet=0;
  for(let z=zStart; z<zEnd-.001; z+=STEEL_SHEET_WIDTH){
    const end=Math.min(z+STEEL_SHEET_WIDTH,zEnd);
    const n=Math.ceil((end-z)/STEEL_RIB_SPACING)*4;
    const p0=points.length/3;
    scratch.setHex(colorsBySheet[(sheet*3+Math.floor(sheet/4))%colorsBySheet.length]);
    for(let ix=0;ix<xGrid.length;ix++)for(let iz=0;iz<=n;iz++){
      const px=xGrid[ix], pz=T.MathUtils.lerp(z,end,iz/n);
      const fold=.021*(1-Math.cos((pz-zStart)/STEEL_RIB_SPACING*2*Math.PI));
      const overlap=iz===0?.016:0;
      const sag=.022*Math.sin((px-ROOF_X0)/(ROOF_X1-ROOF_X0)*Math.PI);
      points.push(px,binhTayShedHeight(px)+fold+overlap-sag,pz);
      const shading=(ix===0||ix===xGrid.length-1?.85:1)-.065*Math.sin(pz*3.93+ix);
      colors.push(scratch.r*shading,scratch.g*shading,scratch.b*shading);
    }
    for(let ix=0;ix<xGrid.length-1;ix++)for(let iz=0;iz<n;iz++){
      const a=p0+ix*(n+1)+iz, b=a+n+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
    sheet++;
  }
  const shellGeo=new T.BufferGeometry();
  shellGeo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  shellGeo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  // Keep a common attribute set with the scene kit's indexed static batch.
  shellGeo.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
  shellGeo.setIndex(indices);
  shellGeo.computeVertexNormals();
  const shell=new T.Mesh(shellGeo,sheetMaterial);
  shell.castShadow=true;
  shell.receiveShadow=true;
  holder.add(shell);
  const span=zEnd-zStart,mid=(zStart+zEnd)/2;
  for(const x of [CANOPY.x0+.18,CANOPY.x0+2.1,CANOPY.x1-2.14,CANOPY.x1-.18]){
    box(holder,[x,binhTayShedHeight(x)-.115,mid],[.081,.082,span],iron);
  }

  // Exposed triangular frames align to the existing column centres. The aisle
  // stays open at eye level; fixings, wiring and gutters hang above it only.
  for(const [i,z] of postZ.entries()){
    const x0=CANOPY.x0+.19,x1=CANOPY.x1-.19;
    const y0=binhTayShedHeight(x0)-.24,y1=binhTayShedHeight(x1)-.23;
    const v=(x:number,y:number)=>new T.Vector3(x,y,z);
    beam(holder,v(x0,y0),v(x1,y1),.083,.079,iron);
    for(const [x,sgn] of [[x0,1],[x1,-1]] as const){
      const py=Math.max(CANOPY_SHADOW_FLOOR,binhTayShedHeight(x)-.55), inner=x+sgn*.60;
      beam(holder,v(x,py),v(inner,binhTayShedHeight(inner)-.25),.06,.053,iron);
    }
    if(i%3!==2){
      const x=CANOPY.x0+2.2+(i%2)*.54, y=binhTayShedHeight(x)-.27;
      box(holder,[x,y-.045,z+.16],[.13,.076,1.44],iron);
      box(holder,[x,y-.092,z+.16],[.057,.027,1.26],tubeGlass,false);
    }
  }
  const openEdge=CANOPY.x1-.13;
  const shade=material(0x777b69,.92,.15);
  // Short rain guards over working bays instead of a continuous curtain
  // that would hide the side-street opening. A vent slot exposes the frame.
  for (const [i,z] of postZ.entries()){
    if(i===2||i===4)continue;
    const w=i===1?3.22:2.60;
    const y=binhTayShedHeight(openEdge)-.227;
    box(holder,[openEdge,y,z+.34],[.041,.25,w],shade);
    for(let j=1;j<Math.floor(w/.091);j++){
      box(holder,[openEdge-.019,y,z+.34-w/2+j*.091],[.024,.245,.020],shade);
    }
    box(holder,[openEdge-.016,y-.132,z+.34],[.069,.035,w+.065],iron);
  }
  const gutterY=binhTayShedHeight(GUTTER_X)-.030;
  box(holder,[GUTTER_X,gutterY-.045,mid],[.108,.06,span],gutter);
  box(holder,[GUTTER_X+.054,gutterY+.009,mid],[.028,.115,span],gutter);
  box(holder,[GUTTER_X-.047,gutterY+.002,mid],[.024,.094,span],gutter);
  for(const z of [zStart+.26,zEnd-.24]){
    box(holder,[GUTTER_X-.03,gutterY-.29,z],[.088,.52,.087],gutter);
    box(holder,[GUTTER_X-.16,gutterY-.53,z],[.34,.087,.087],gutter);
    box(holder,[GUTTER_X-.29,(gutterY-.55+.26)/2,z],[.088,gutterY-.55-.26,.087],gutter);
  }
  return holder;
}

/** Deeper upper recesses in the masonry hall distinguish it from the perimeter
 * sheds. The existing transit portals, threshold and stone piers never move. */
export function decorateBinhTayArcade(
  wings:T.Group, streetZ:number, bays:readonly number[],
  finishes:{lintel:T.Material; recess:T.Material; slats:T.Material; sill:T.Material},
) {
  const {lintel,recess,slats,sill}=finishes;
  for(const [i,x] of bays.entries()){
    const z=streetZ+.267, y=3.64;
    // Warm relief frames with narrow green timber openings observed in the
    // archive's upper storey. This version is an adaptation within the game.
    box(wings,[x,y,z],[2.25,.575,.123],lintel);
    const cuts=[-.66,0,.66];
    for(const dx of cuts){
      box(wings,[x+dx,y,z+.071],[.536,.438,.068],recess);
      for(let j=0;j<5;j++){
        const louver=box(wings,[x+dx,y-.147+j*.072,z+.107],[.476,.047,.032],slats);
        louver.rotation.x=-.49;
      }
      box(wings,[x+dx,y-.233,z+.104],[.575,.060,.109],sill);
    }
    box(wings,[x,y+.31,z+.033],[2.33,.086,.215],lintel);
    box(wings,[x,y+.265,z+.047],[2.22,.042,.226],sill);
    for(const dx of [-1.28,1.28]){
      box(wings,[x+dx,y-.10,z-.045],[.082,.82,.140],i%2?recess:sill);
      box(wings,[x+dx,y-.378,z+.040],[.138,.104,.175],lintel);
    }
  }
}
