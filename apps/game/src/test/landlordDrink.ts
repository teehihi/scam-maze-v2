import * as T from "three";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { fitPhinNhoCoffee,LANDLORD_COFFEE } from "../features/testbus/openworld/simulation/landlordCoffee";

// Decode the real geometry without the browser-only texture decoder.
export async function readDrink(){
  const bytes=readFileSync("public"+LANDLORD_COFFEE.asset);
  const end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString("utf8",20,end));
  json.materials=json.materials.map(()=>({}));
  bytes.fill(32,20,end);
  Buffer.from(JSON.stringify(json)).copy(bytes,20);
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,"");
  return fitPhinNhoCoffee(scene);
}


// Upper envelope of actual Phin Nhỏ triangle edges, sampled every 0.1 mm.
// Include the sleeve lip and cap; the thin straw is checked separately.
export async function drinkClearance() {
  const drink=await readDrink();
  const bins=10_000, radial=new Float64Array(Math.ceil(LANDLORD_COFFEE.height*bins)+1);
  drink.updateMatrixWorld(true);
  drink.children[0].traverse(m=>{
    if(!(m instanceof T.Mesh))return;
    const p=m.geometry.getAttribute("position"), index=m.geometry.index!;
    const vertices=Array.from({length:p.count},(_,i)=>
      new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));
    for(let k=0;k<index.count;k++){
      let a=vertices[index.getX(k)],b=vertices[index.getX(k%3===2?k-2:k+1)];
      if(a.y>b.y)[a,b]=[b,a];
      for(let i=Math.round(a.y*bins);i<=Math.round(b.y*bins);i++){
        const f=T.MathUtils.clamp((i/bins-a.y)/(b.y-a.y||1),0,1);
        radial[i]=Math.max(radial[i],Math.hypot(a.x+f*(b.x-a.x),a.z+f*(b.z-a.z)));
      }
    }
  });
  return (p:T.Vector3)=>{
    const i=T.MathUtils.clamp(Math.round(p.y*bins),0,radial.length-2);
    return Math.max(Math.hypot(p.x,p.z)-radial[i],-p.y,p.y-LANDLORD_COFFEE.height);
  };
}
