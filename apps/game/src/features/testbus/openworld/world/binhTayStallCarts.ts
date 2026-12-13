import * as T from "three";
import { rect, type Solid } from "../simulation/boarding";
import { batch, box } from "../simulation/scene-kit";
import { type IndoorStall } from "./binhTayIndoorStalls";
import { MARKET_CART, stallPackUp } from "./binhTayStallPackUp";

export function mountStallCart(parent:T.Group, solids:Solid[], stall:IndoorStall, floor:number,
  surfaces: {wood:T.Material; frame:T.Material; trim:T.Material; wheel:T.Material},
  stock: (root:T.Group) => void,
) {
  const { wood, frame, trim, wheel }=surfaces;
  const root=new T.Group(), cabinet=new T.Group();
  root.name="BinhTay-stall-cart-"+stall.id;
  root.userData.binhTayMutable=true;
  parent.add(root); root.add(cabinet);
  const {depth,width}=MARKET_CART, top=.849;
  box(cabinet,[0,top-.035,0],[depth,.07,width],wood,false);
  box(cabinet,[0,floor+.22,0],[depth-.06,.035,width-.047],wood,false);
  box(cabinet,[0,floor+.128,0],[depth-.075,.046,width-.046],frame,false);
  const casters = new T.InstancedMesh(new T.CylinderGeometry(.047,.047,.036,12).rotateX(Math.PI/2),wheel,4);
  casters.name="BinhTay-cart-casters";
  casters.receiveShadow=true;
  casters.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(casters);
  const axle:T.Vector3[]=[];
  for (const x of [-.255,.255]) for (const z of [-.433,.433]) {
    box(cabinet,[x,floor+.442,z],[.035,.55,.04],frame,false);
    axle.push(new T.Vector3(x,floor+.049,z));
    box(cabinet,[x,floor+.099,z],[.049,.102,.062],trim,false);
  }
  const handleEdge = -stall.facing * MARKET_CART.grip;
  box(cabinet,[handleEdge,.774,0],[.035,.032,.57],trim,false);
  for(const z of [-.274,.274])box(cabinet,[handleEdge+stall.facing*.047,.774,z],[.102,.029,.027],trim,false);
  batch(cabinet); stock(root);
  const collider:Solid=rect(stall.x,stall.z,depth,width);
  solids.push(collider);
  const local = new T.Matrix4();
  let previous=Infinity;
  function update(hour:number,secondsPerHour?:number) {
    const u=stallPackUp(stall,hour,secondsPerHour).cart;
    if (u===previous) return;
    previous=u;
    const x=stall.x+stall.facing*u;
    root.position.set(x,0,stall.z);
    for(const [i,pos] of axle.entries()) {
      local.makeRotationZ(-stall.facing*(u-MARKET_CART.open)/.047).setPosition(pos);
      casters.setMatrixAt(i,local);
    }
    casters.instanceMatrix.needsUpdate=true;
    Object.assign(collider,rect(x,stall.z,depth,width));
  }
  update(10);
  return update;
}
