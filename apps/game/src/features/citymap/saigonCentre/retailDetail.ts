import { Atelier, Finish, paint, type V3 } from './atelier';
import camera0 from './cameraArt/rangefinder.json';
import camera1 from './cameraArt/mirrorless.json';
import camera2 from './cameraArt/pocket.json';
import camera3 from './cameraArt/instant-mini.json';
import camera4 from './cameraArt/instant-square.json';
import camera5 from './cameraArt/medium-format.json';
import camera6 from './cameraArt/wide-film.json';
import camera7 from './cameraArt/half-format.json';
// Authored V3 camera meshes at 0.1 mm positional precision. The optional tray is not included.
type EncodedPart = [rgb: number, finish: number, rough: number, metal: number, verts: string, faces: string];
const cameraMeshes = [camera0, camera1, camera2, camera3, camera4, camera5, camera6, camera7] as EncodedPart[][];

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
// Five stands per run, with eight camera types across the kiosk.
export const cameraShelfAssortments = [
  [0, 5, 2, 6, 3],
  [4, 0, 7, 1, 5],
  [3, 6, 1, 7, 4],
  [2, 4, 5, 3, 6],
  [7, 2, 6, 1, 0],
] as const;

export function detailedCameraKioskStock(a: Atelier, variant: number) {
  const base = paint(0x313a36, Finish.enamel, .48);
  const card = paint(0xdcccb0, Finish.enamel, .61);
  const count = cameraShelfAssortments.length;
  const assortment = cameraShelfAssortments[((variant % count) + count) % count];
  for (let j = 0; j < assortment.length; j++) {
    const index = assortment[j], x = (j - 2) * .174;
    const z = j % 2 ? .016 : -.025;
    const width = index === 6 ? .167 : index === 5 ? .158 : .147;
    a.box(x, .012, z, width, .024, .169, base);
    a.box(x, .007, z - .100, .107, .013, .029, card);
    const yaw = [.11, -.09, 0, .14, -.12][j];
    addCamera(a, index, x, .024, z, index === 5 || index === 6 ? yaw * .35 : yaw);
  }
}
