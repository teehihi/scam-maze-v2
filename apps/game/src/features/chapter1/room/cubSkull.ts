import * as T from "three";

/** Mounted copy only. The original thin head and chin are partially painted
 * to the torso. Once the driver leans over the handlebars, that shears his
 * nose and jaw away from the helmet. Leave the shoulder girdle alone, blend
 * up a sloped throat-to-nape band and lock the skull and strap as one unit.
 * All thresholds use this asset’s raw quantized bind-space coordinates.
 */
export function isolateCubSkull(mesh: T.SkinnedMesh) {
  const {position,skinWeight:w,skinIndex:j}=mesh.geometry.attributes;
  const bones=mesh.skeleton.bones;
  if (mesh.geometry.userData.cubSkull || position.count!==35984 || !w || !j ||
    bones[22]?.name!=="head" || bones[12]?.name!=="spine_03" || bones[21]?.name!=="neck_01") return;
  const tail=new Map<number,number>();
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const rim=y + .58*T.MathUtils.clamp(z,-.063,.09);
    const blend=T.MathUtils.smoothstep(rim,.563,.722)
      *(1-T.MathUtils.smoothstep(Math.abs(x),.108,.168));
    if (!blend) continue;
    const head=T.MathUtils.clamp((rim-.57)/.152,0,1);
    if (blend===1) {
      j.setXYZW(i,22,0,0,0);
      w.setXYZW(i,1,0,0,0);
      continue;
    }
    tail.clear();
    for(let k=0;k<4;k++) {
      const id=j.getComponent(i,k);
      tail.set(id,(tail.get(id)??0)+w.getComponent(i,k)*(1-blend));
    }
    tail.set(22,(tail.get(22)??0)+blend*head);
    tail.set(12,(tail.get(12)??0)+blend*(1-head));
    const rest=[...tail].sort((a,b)=>b[1]-a[1]).slice(0,4);
    // Removing minor influences can discard mass. Renormalize proportionally
    // before assigning only the residual byte-rounding error to the largest.
    const retained=rest.reduce((sum,[,weight])=>sum+weight,0);
    if (!(retained>0)) continue;
    const weights=rest.map(([,weight])=>Math.round(255*weight/retained));
    weights[0]+=255-weights.reduce((s,v)=>s+v,0);
    for(let k=0;k<4;k++){
      j.setComponent(i,k,rest[k]?.[0]??0);
      w.setComponent(i,k,(weights[k]??0)/255);
    }
  }
  mesh.geometry.userData.cubSkull=true;
  w.needsUpdate=j.needsUpdate=true;
}
