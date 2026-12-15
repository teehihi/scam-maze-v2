import { Atelier, Finish, paint, type V3 } from './atelier';
import camera0 from './cameraArt/rangefinder.json';
import camera1 from './cameraArt/mirrorless.json';
import camera2 from './cameraArt/pocket.json';
import camera3 from './cameraArt/instant-mini.json';
import camera4 from './cameraArt/instant-square.json';
// Authored V3 camera meshes at 0.1 mm positional precision. The optional tray is not included.
type EncodedPart = [rgb: number, finish: number, rough: number, metal: number, verts: string, faces: string];
const cameraMeshes = [camera0, camera1, camera2, camera3, camera4] as EncodedPart[][];

type Ready = { skin: ReturnType<typeof paint>; vertices: V3[]; normals: V3[]; indices: number[] };
const meshes = new Map<number, Ready[]>();
const buffer = (data: string) => new DataView(Uint8Array.from(atob(data), k => k.charCodeAt(0)).buffer);
function decode([rgb,finish,rough,metal,v,f]: EncodedPart): Ready {
  const src=buffer(v), idx=buffer(f), vertices:V3[]=[], normals:V3[]=[], indices:number[]=[];
  for(let i=0;i<src.byteLength;i+=9){
    vertices.push([src.getInt16(i,true)*0.0001,src.getInt16(i+2,true)*0.0001,src.getInt16(i+4,true)*0.0001]);
    normals.push([src.getInt8(i+6)/127,src.getInt8(i+7)/127,src.getInt8(i+8)/127]);
  }
  for(let i=0;i<idx.byteLength;i+=2)indices.push(idx.getUint16(i,true));
  return {skin:paint(rgb,finish,rough,metal),vertices,normals,indices};
}
function addCamera(a:Atelier,n:number,x:number,y:number,z:number,yaw:number) {
  let parts=meshes.get(n);
  if(!parts){ parts=cameraMeshes[n].map(decode);meshes.set(n,parts); }
  for(const part of parts) a.retailMesh(part.vertices,part.normals,part.indices,part.skin,[x,y,z],yaw);
}
export function detailedCameraKioskStock(a: Atelier, variant:number) {
  const base=paint(0x313a36,Finish.enamel,.48);
  const card=paint(0xdcccb0,Finish.enamel,.61);
  for(let j=0;j<5;j++){
    const index=(j+variant)%5, x=(j-2)*.174;
    const z=j%2 ? .016 : -.025;
    a.box(x,.012,z,.147,.024,.169,base);
    a.box(x,.007,z-.100,.107,.013,.029,card);
    addCamera(a,index,x,.024,z,[.11,-.09,0,.14,-.12][j]);
  }
}
