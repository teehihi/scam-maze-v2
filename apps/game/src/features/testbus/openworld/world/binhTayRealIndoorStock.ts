import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { browserFrameWork } from "../../../../game/world/streaming/frameWorkQueue";
import { rect, type Solid } from "../simulation/boarding";
import { disposeScene } from "../simulation/scene-kit";

export const REAL_INDOOR_STOCK = {
  groceries: "grocery-shelf-run.glb",
  carton: "wholesale-worn-carton.glb",
  sack: "tied-burlap-sack.glb",
} as const;
export type RealStockKind = keyof typeof REAL_INDOOR_STOCK;
export type RealStockSlot = {
  id: string; kind: RealStockKind; x: number; y: number; z: number;
  width: number; depth: number; height: number; yaw: number; fallback: T.Object3D; collider?: Solid;
};
type Prepared = {source:T.Group; size:T.Vector3; anchor:T.Vector3};

export function prepareRealStock(source:T.Group): Prepared | undefined {
  source.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(source);
  const size=box.getSize(new T.Vector3());
  if (box.isEmpty() || !size.toArray().every(d=>Number.isFinite(d)&&d>.01)) return;
  const anchor=box.getCenter(new T.Vector3());anchor.y=box.min.y;
  return {source,size,anchor};
}

export function installRealStock(parent:T.Group, slots: readonly RealStockSlot[], model: Prepared) {
  for (const {id,x,y,z,width,depth,height,yaw,fallback,collider} of slots) {
    const fit=new T.Group(), centered=new T.Group();
    fit.name="BinhTay-real-stock-"+id;
    fit.position.set(x,y,z);fit.rotation.y=yaw;
    // Fit without stretching labels or flattened geometry. The smallest
    // coordinate limit wins, so a replacement never grows across the aisle.
    const k=Math.min(width/model.size.x,height/model.size.y,depth/model.size.z);
    fit.scale.setScalar(k);
    centered.position.copy(model.anchor).negate();
    const source=model.source.clone(true);
    source.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=true;}});
    centered.add(source);fit.add(centered);parent.add(fit);
    fallback.visible=false;
    if(collider) Object.assign(collider,rect(x,z,model.size.z*k,model.size.x*k));
  }
}

export async function mountRealIndoorStock(parent:T.Group,slots:readonly RealStockSlot[],signal:AbortSignal) {
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const kinds=[...new Set(slots.map(x=>x.kind))];
  const failed: unknown[]=[];
  for(const kind of kinds) {
    if(signal.aborted)break;
    const pending=slots.filter(slot=>slot.kind===kind&&slot.fallback.visible);
    if(!pending.length)continue;
    try {
      const url=`${import.meta.env.BASE_URL}assets/saigon/binh-tay/fixtures/${REAL_INDOOR_STOCK[kind]}`;
      const {scene}=await loader.loadAsync(url);
      const prepared=prepareRealStock(scene);
      if(signal.aborted || !prepared) {
        disposeScene(scene);
        if (!signal.aborted) throw new Error("Invalid Bình Tây "+kind+" GLB");
        break;
      }
      await new Promise<void>(resolve=>{
        const abort=()=>{cancel();disposeScene(scene);resolve();};
        const cancel=browserFrameWork.enqueue("hydrate",()=>{
          signal.removeEventListener("abort",abort);
          installRealStock(parent,pending,prepared);
          resolve();
        },true);
        signal.addEventListener("abort",abort,{once:true});
      });
    } catch(error) { failed.push(error); }
  }
  if (failed.length&&!signal.aborted) throw new AggregateError(failed,"Could not replace some Bình Tây stall stock");
}
