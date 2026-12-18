import type { Atelier, Skin, V3 } from '../atelier';
import type { Point } from '../geometry';

export type Pattern = { points:string; faces:string };
type Surface = { vertices:V3[]; normals:V3[]; uv:Point[]; faces:number[] };
const archive = new WeakMap<Pattern,Surface>();

function read(packed:string) {
  const bytes=atob(packed);
  return new DataView(Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer);
}

/** Blender output in game axes, quantised to 25 microns with split chart borders.
 * Keep a single decoded cut for each model, independently of material combinations. */
export function pattern(a:Atelier,p:Pattern,skin:Skin,at:V3=[0,0,0],yaw=0){
  let cut=archive.get(p);
  if(!cut){
    const data=read(p.points), index=read(p.faces);
    const vertices:V3[]=[],normals:V3[]=[],uv:Point[]=[],faces:number[]=[];
    for(let offset=0;offset<data.byteLength;offset+=13){
      vertices.push([data.getInt16(offset,true)/40000,data.getInt16(offset+2,true)/40000,
        data.getInt16(offset+4,true)/40000]);
      normals.push([data.getInt8(offset+6)/127,data.getInt8(offset+7)/127,data.getInt8(offset+8)/127]);
      uv.push([data.getUint16(offset+9,true)/65535,data.getUint16(offset+11,true)/65535]);
    }
    for(let i=0;i<index.byteLength;i+=2)faces.push(index.getUint16(i,true));
    cut={vertices,normals,uv,faces};
    archive.set(p,cut);
  }
  a.retailMesh(cut.vertices,cut.normals,cut.faces,skin,at,yaw,cut.uv);
}

export const decimillimetres=([x,y,z]:number[]):V3=>[x*.0001,y*.0001,z*.0001];
