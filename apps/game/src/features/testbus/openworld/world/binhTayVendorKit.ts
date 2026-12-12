import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeScene } from "../simulation/scene-kit";
import { browserFrameWork } from "../../../../game/world/streaming/frameWorkQueue";
import { binhTayVendorSlots, VENDOR_MODELS, type VendorSlot } from "./binhTayVendorLayout";

export function installBinhTayVendorKit(parent:T.Group,scene:T.Group, all:readonly VendorSlot[] = binhTayVendorSlots()): boolean {
  const sources=VENDOR_MODELS.map(n=>scene.getObjectByName(n));
  if(sources.some(o=>!(o instanceof T.Mesh)||Array.isArray(o.material))) return false;
  scene.updateMatrixWorld(true);
  const group=new T.Group();
  group.name="BinhTay-annex-vendor-kit";
  const pose=new T.Object3D(), transform=new T.Matrix4();
  for(const [i,model] of sources.entries()){
    const mesh=model as T.Mesh<T.BufferGeometry,T.Material>;
    const slots=all.filter(s=>s.kind===VENDOR_MODELS[i]);
    if(!slots.length)continue;
    const copies=new T.InstancedMesh(mesh.geometry,mesh.material,slots.length);
    for(const [j,s] of slots.entries()){
      pose.position.set(s.x,s.y,s.z);
      pose.rotation.y=s.yaw;
      pose.scale.setScalar(s.size);
      pose.updateMatrix();
      copies.setMatrixAt(j,transform.multiplyMatrices(pose.matrix,mesh.matrixWorld));
    }
    copies.name=VENDOR_MODELS[i];
    copies.computeBoundingSphere();
    group.add(copies);
  }
  const used = new Set(all.map(slot=>slot.kind));
  for (const [i, source] of sources.entries()) {
    if (!used.has(VENDOR_MODELS[i])) (source as T.Mesh).geometry.dispose();
  }
  parent.add(group);
  return true;
}

export async function mountBinhTayVendorKit(parent:T.Group,signal:AbortSignal,slots?:readonly VendorSlot[]) {
  if(signal.aborted) return;
  const {scene}=await new GLTFLoader().loadAsync(
    `${import.meta.env.BASE_URL}assets/saigon/binh-tay/fixtures/annex-vendor-kit.glb`);
  await new Promise<void>((ok,no)=>{
    if(signal.aborted){disposeScene(scene);ok();return;}
    const cancel=browserFrameWork.enqueue("hydrate",()=>{
      signal.removeEventListener("abort",abort);
      try{
        if(!installBinhTayVendorKit(parent,scene,slots)){
          disposeScene(scene);
          no(new Error("Bình Tây vendor GLB is missing a named mesh"));
          return;
        }
        ok();
      }catch(e){disposeScene(scene);no(e);}
    },true);
    function abort(){cancel();disposeScene(scene);ok();}
    signal.addEventListener("abort",abort,{once:true});
  });
}
