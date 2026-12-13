import * as T from 'three';
import { mouthfuls, sauceCapacity, type RiceOrder } from '../../../../game/narrative/chapter1/riceMeal';

const smooth = T.MathUtils.smoothstep;
export const pourStart = 1.24;
export const pourTick = .14;
// Profile from scripts/asset-build/rice_counter.py, mm above the tray.
// At each height the inner wall defines a radial bound for the liquid.
const profile = [[6,14.85],[8.32,21.78],[14.82,27.72],[24.2,30.3],[26,31.2]];
function radius(h: number) {
  for (let i=1;i<profile.length;i++) {
    const [y,r] = profile[i], [low,base] = profile[i-1];
    if (h<=y) return T.MathUtils.lerp(base,r,Math.max(0,(h-low)/(y-low)));
  }
  return 31.2;
}
const centreY = 13.63;

// Keep the authored sauce material, chilli and garlic. Remap their disc
// into a horizontal cross-section of the *tilted*, tapered chén. Sample a
// small radial contour only when its level changes, not a fluid simulation.
function liquidSurface(bowl: T.Object3D) {
  const channels: { mesh:T.Mesh; base:Float32Array; pos:T.BufferAttribute; broth:boolean }[] = [];
  const p = new T.Vector3();
  bowl.traverse(node => {
    if (!(node instanceof T.Mesh) || !['Broth','Glaze'].includes(node.material.name)) return;
    const pos = node.geometry.attributes.position as T.BufferAttribute;
    const base = new Float32Array(pos.count*3);
    for (let i=0;i<pos.count;i++) p.fromBufferAttribute(pos,i).multiplyScalar(33).toArray(base,3*i);
    channels.push({mesh:node,base,pos,broth:node.material.name==='Broth'});
  });
  const outline = new Float32Array(97);
  let prev = -1, lastTip = -1;
  return (ml:number, tip:number) => {
    if (prev===ml && lastTip===tip) return;
    prev=ml; lastTip=tip;
    const level = 6.45 + 13.18 * Math.pow(1-ml/sauceCapacity,.75);
    const slope = Math.tan(tip);
    // Low edge just meets the rim during flow. The high edge recedes.
    const height = Math.min(level,26-31.2*slope);
    const middle = Math.min(0,(height-6.25)/Math.max(.001,slope)-4);
    for (let k=0;k<outline.length;k++) {
      const a = k*Math.PI/48, x = Math.cos(a), z = Math.sin(a);
      let lo=0, hi=65;
      for (let j=0;j<12;j++) {
        const r=(lo+hi)/2, u=middle+x*r, h=height-u*slope;
        if (h<6.15 || h>26 || Math.hypot(u,z*r)>radius(h)) hi=r;
        else lo=r;
      }
      outline[k]=lo;
    }
    for (const {mesh,base,pos,broth} of channels) {
      mesh.visible=ml<sauceCapacity;
      if (!mesh.visible) continue;
      const normal = mesh.geometry.attributes.normal;
      for (let i=0;i<pos.count;i++) {
        const u=base[3*i], v=base[3*i+2];
        const a=(Math.atan2(v,u)*48/Math.PI+96)%96, k=Math.floor(a);
        const scale=T.MathUtils.lerp(outline[k],outline[k+1],a-k)/30.525;
        const U=middle+u*scale, V=v*scale;
        const y=height-U*slope + (base[3*i+1]+centreY-19.63)*(broth ? .25 : .82);
        pos.setXYZ(i,U/33,(y-centreY)/33,V/33);
        if (broth && normal) normal.setXYZ(i,Math.sin(tip),Math.cos(tip),0);
      }
      pos.needsUpdate=true;
      if (broth && normal) normal.needsUpdate=true;
    }
  };
}

export function sauceMotion(plate:T.Object3D, portions:Map<string,T.Object3D>, order:RiceOrder) {
  const bowl = plate.getObjectByName('nuocMam');
  if (!bowl) return;
  const dock=bowl.position.clone(), rest=bowl.quaternion.clone();
  const fluid=liquidSurface(bowl);
  // Undo only the baked contact circle for this bowl as it leaves the tray.
  // Same mm-space falloff and steel albedo as rice_counter.py::crockery.
  const lifted = {value:0};
  const tray = plate.getObjectByName('tray');
  if (tray instanceof T.Mesh && tray.material instanceof T.MeshStandardMaterial && tray.material.map) {
    tray.material.onBeforeCompile = shader => {
      shader.uniforms.bowlLift = lifted;
      shader.fragmentShader = 'uniform float bowlLift;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec2 offsetMm = vMapUv * vec2(362.,302.) - vec2(53.,187.);
          float occlusion = clamp((41. - length(offsetMm)) / 32., 0., 1.) * .62;
          vec3 gain = vec3(1.) - occlusion * vec3(.796,.831,.847);
          diffuseColor.rgb *= mix(vec3(1.), 1. / (gain * gain), bowlLift);
        #endif`);
    };
    tray.material.needsUpdate=true;
  }
  const stream = new T.Mesh(new T.CylinderGeometry(.0022,.00142,1,8,1,true),
    new T.MeshStandardMaterial({color:0xcf5c0e,transparent:true,opacity:.8,roughness:.19,depthWrite:false}));
  stream.name='sauce-stream';
  stream.visible=false;
  plate.add(stream);
  // The material is shared across the six mouthfuls in setting.glb. Isolate
  // only the rice grains so the damp tint leaves with the bite, never the plate.
  const stains=mouthfuls.map(([name])=>{
    const dyes: {mat:T.MeshStandardMaterial; color:T.Color; rough:number}[]=[];
    portions.get(name)?.traverse(node=>{
      if (!(node instanceof T.Mesh) || !(node.material instanceof T.MeshStandardMaterial) || node.material.name!=='Tam') return;
      const mat = node.material = node.material.clone();
      dyes.push({mat,color:mat.color.clone(),rough:mat.roughness});
    });
    return dyes;
  });
  const tint=new T.Color(1,.70,.36);
  function wet(i:number, ml:number) {
    const k=1-Math.exp(-ml*.20);
    for (const {mat,color,rough} of stains[i]) {
      mat.color.copy(color).lerp(tint,k*.75);
      mat.roughness=T.MathUtils.lerp(rough,.29,k);
    }
  }
  order.sauceByBite?.forEach((ml,i)=>wet(i,ml));
  fluid(order.sauceMl??0,0);
  const z=new T.Vector3(0,0,1), lip=new T.Vector3(), target=new T.Vector3();
  return {
    bowl,
    stop() { stream.visible=false; },
    sample(time:number, current:RiceOrder, pouring:boolean) {
      const withdraw=1-smooth(time,0,.51), raise=smooth(time,.54,.96);
      const move=smooth(time,.71,1.14), ml=current.sauceMl??0;
      const tip=(.2015+.59*Math.pow(ml/sauceCapacity,1.5))*smooth(time,.94,pourStart);
      const [name] = mouthfuls[current.bites];
      const rice=portions.get(name)!;
      target.copy(rice.position);
      target.y+=.006;
      // Rotate about the low edge, keeping the stream over the next rice portion.
      bowl.quaternion.setFromAxisAngle(z,tip);
      lip.set(-.032,.01237,0).applyAxisAngle(z,tip);
      bowl.position.copy(dock);
      bowl.position.x+=move*(target.x-lip.x-dock.x);
      bowl.position.z+=move*(target.z-dock.z);
      bowl.position.y+=.092*raise-lip.y+.01237;
      lifted.value=smooth(raise,0,.32);
      fluid(ml,tip);
      wet(current.bites,current.sauceByBite?.[current.bites]??0);
      stream.visible=pouring && ml<sauceCapacity;
      if (stream.visible) {
        lip.add(bowl.position);
        stream.position.lerpVectors(target,lip,.5);
        stream.scale.y=lip.y-target.y;
      }
      return withdraw;
    },
    dock(current:RiceOrder) {
      lifted.value=0;
      bowl.position.copy(dock);
      bowl.quaternion.copy(rest);
      stream.visible=false;
      fluid(current.sauceMl??0,0);
    },
  };
}
