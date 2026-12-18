import * as T from 'three';
import { createHauPose, type HauPose } from './hauVisemes';
import { HAU_SERVICE_SECONDS, sampleHauServicePose } from './hauServiceSpeech';
import { splitHauLipSeam } from './hauLipSeam';

export interface HauNativeDonor { scene: T.Group; animations: readonly T.AnimationClip[] }

// Exact positions are in the fitted runner's bind space. Donor scale is
// intentionally relative to the scan; the face and neutral shape are fixed.
export const HAU_NATIVE_FIT = {
  origin: [.0005,.70625,.09865] as const,
  scale: [-.103,.101,-.093] as const, // rotate the donor front into +Z while fitting three axes
  pivot: [.0005,.778,.052] as const,
  lowerWidth: .89,
  lowerY: -.00105,
  lowerZ: -.0034,
  maxRadians: .182,
} as const;
const pivot = new T.Vector3(...HAU_NATIVE_FIT.pivot);
const lip = new T.Vector3(.0005,.709,.140);
const lowerBones = new Set(['Bone.001','Bone.002','Bone.003','Bone.005','Bone.006','Bone.007','Bone.008','Bone.009']);
const tongueBones: Record<string, readonly [number,number,number]> = {
  'Bone.003':[0,0,1], 'Bone.005':[.27,.36,.75], 'Bone.006':[.68,.78,.22], 'Bone.007':[1,1,0],
};
const glsl = /* glsl */`
  attribute float hauLipSide;
  attribute float hauInnerLining;
  varying float vHauLining;
  uniform vec3 hauJawPivot, hauLipOrigin;
  uniform float hauJawAngle, hauBlink;
  uniform vec4 hauHorizontal, hauVertical;
  vec3 hauRotateX(vec3 q, float a) {
    float s=sin(a),c=cos(a);
    return vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z);
  }
  vec3 hauMoveFace(vec3 p) {
    vec3 d=p-hauLipOrigin;
    float absX=abs(d.x);
    float lower=max(-hauLipSide,0.);
    float upper=max(hauLipSide,0.);
    float chin=(1.-smoothstep(.030,.053,absX))
      *smoothstep(-.056,-.033,d.y)*(1.-smoothstep(-.019,-.004,d.y))
      *smoothstep(-.030,-.011,d.z);
    float mand=max(.94*chin,lower);
    vec3 delta=(hauJawPivot+hauRotateX(p-hauJawPivot,hauJawAngle)-p)*mand;
    float lip=max(upper,lower);
    delta.x += d.x*(.33*hauHorizontal.x-.35*hauHorizontal.y)*lip;
    delta.y += .0033*hauVertical.y*upper + (.0031*hauVertical.w-.0027*hauVertical.x)*lower;
    delta.z += (.0041*hauHorizontal.z-.0016*hauHorizontal.w)*lip;
    // Sub-mm soft-tissue correction at the smile line. Tapers before cheekbone
    // and away from the nose; not a whole-face stretch or a neutral edit.
    float crease=smoothstep(.018,.031,absX)*(1.-smoothstep(.038,.056,absX))
      *smoothstep(-.012,.004,d.y)*(1.-smoothstep(.014,.039,d.y))
      *smoothstep(-.034,-.010,d.z);
    delta.x += sign(d.x)*.00068*hauHorizontal.x*crease;
    delta.y += .00061*hauHorizontal.x*crease - .00043*hauJawAngle/.182*crease;
    delta.z -= .00031*hauHorizontal.x*crease;
    // Scan-safe eyelid blink: a narrow aperture compression around the
    // photographed upper and lower lids, tapered before brow/cheek.
    vec2 eye = vec2(abs(p.x-.0004)-.0342,p.y-.794);
    float lid = (1.-smoothstep(.011,.020,abs(eye.x)))
      *(1.-smoothstep(.0047,.014,abs(eye.y)))*smoothstep(.083,.111,p.z);
    delta.y += hauBlink*lid*(-.84*eye.y-.0014);
    return p+delta;
  }
`;

/** Fit the donor without discarding its bones, skin weights or original clips.
 * The source Open-Close action supplies its resting bind offsets. For this
 * head, jaw and lower-tooth carrier bones share one anatomical hinge rather
 * than the donor's separate exaggerated animation pivots. Upper and throat
 * bones retain their source offsets. */
export function createHauNativePilot(root: T.Object3D, donor: HauNativeDonor) {
  const skin=root.getObjectByName('GoGi_fitted_uniform_and_skin001');
  if (!(skin instanceof T.SkinnedMesh) || !(skin.material instanceof T.MeshStandardMaterial)) return;
  const { scene, animations }=donor;
  const sourceClip=animations.find(a=>a.name==='Open-Close');
  const headIndex=skin.skeleton.bones.findIndex(b=>b.name==='head');
  const sourceBones=new Map<string,T.Bone>();
  scene.traverse(o=>{
    if(o instanceof T.Bone){
      const raw=String(o.userData.name ?? o.name);
      const key=raw.replace(/^Bone(\d{3})$/,'Bone.$1');
      sourceBones.set(key,o);
    }
  });
  const boneKeys=new Map([...sourceBones].map(([name,b])=>[b,name]));
  if (headIndex<0 || !sourceClip || ![...lowerBones,'Bone','neutral_bone'].every(n=>sourceBones.has(n))) return;
  const baseMixer=new T.AnimationMixer(scene);
  baseMixer.clipAction(sourceClip).play();
  baseMixer.setTime(1/24);
  scene.updateMatrixWorld(true);
  const invScene=scene.matrixWorld.clone().invert();
  const neutral=new Map([...sourceBones].map(([name,b])=>[name, new T.Matrix4().multiplyMatrices(invScene,b.matrixWorld)]));
  const staticParents=new Map<T.Object3D,T.Matrix4>();
  for (const b of sourceBones.values()) if (b.parent && !(b.parent instanceof T.Bone))
    staticParents.set(b.parent,new T.Matrix4().multiplyMatrices(invScene,b.parent.matrixWorld));
  // Do not reskin, reparent or replace donor bones. The imported skeleton
  // keeps its inverse bind matrices and every weighted tongue/palate vertex.
  baseMixer.stopAllAction();
  baseMixer.uncacheRoot(scene);
  for (const b of sourceBones.values()) b.matrixAutoUpdate=false;

  const outer=new T.Group(); outer.name='Hậu • native fitted donor';
  outer.matrixAutoUpdate=false;
  outer.matrix.multiplyMatrices(skin.skeleton.boneInverses[headIndex],skin.bindMatrix);
  skin.skeleton.bones[headIndex].add(outer);
  const fitted=new T.Group();
  fitted.position.set(...HAU_NATIVE_FIT.origin);
  fitted.scale.set(...HAU_NATIVE_FIT.scale);
  fitted.updateMatrix();
  fitted.add(scene); outer.add(fitted);

  const E=fitted.matrix.clone(), inverseE=E.clone().invert();
  const jawCorrection=new T.Matrix4(), local=new T.Matrix4(), wearer=new T.Matrix4(), articulator=new T.Matrix4();
  const lowerFit=new T.Matrix4().makeScale(HAU_NATIVE_FIT.lowerWidth,1,1);
  lowerFit.setPosition(pivot.x*(1-HAU_NATIVE_FIT.lowerWidth),HAU_NATIVE_FIT.lowerY,HAU_NATIVE_FIT.lowerZ);
  // Register the lower occlusal plane as an arch, not per tooth. The
  // posterior arc follows the oral floor and sits slightly lower.
  lowerFit.premultiply(new T.Matrix4().makeTranslation(0,.705,.120)
    .multiply(new T.Matrix4().makeRotationX(-.027))
    .multiply(new T.Matrix4().makeTranslation(0,-.705,-.120)));
  const forward=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z);
  const backward=new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z);
  const rotation=new T.Matrix4();
  const desired=new Map([...sourceBones].map(([key])=>[key,new T.Matrix4()]));
  const tipPoint=new T.Vector3();

  const geom=splitHauLipSeam(skin.geometry);
  skin.geometry=geom;
  const original=skin.material, surface=original.clone(), priorCompile=original.onBeforeCompile, priorKey=original.customProgramCacheKey();
  skin.material=surface;
  // Both irises are baked into the scan, on separate UV islands. Only
  // resample within those islands. No eyeball overlay, new mesh or head turn.
  const gaze={value:new T.Vector2()}, gazeEnabled={value:2};
  const open={value:0}, blink={value:0}, h=new T.Vector4(), v=new T.Vector4();
  surface.customProgramCacheKey=()=>priorKey+':hau-native-donor-face-v4-gaze';
  surface.onBeforeCompile=(s,r)=>{
    priorCompile.call(surface,s,r);
    s.uniforms.hauGaze=gaze;
    s.uniforms.hauGazeEnabled=gazeEnabled;
    s.uniforms.hauJawPivot={value:pivot};
    s.uniforms.hauLipOrigin={value:lip};
    s.uniforms.hauJawAngle=open;
    s.uniforms.hauBlink=blink;
    s.uniforms.hauHorizontal={value:h};
    s.uniforms.hauVertical={value:v};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+glsl)
      .replace('#include <morphtarget_vertex>',/* glsl */`#include <morphtarget_vertex>
        vHauLining=hauInnerLining;
        transformed=hauMoveFace(transformed);
        if(position.y>.925){
          vec2 r=(position.xz-vec2(.002,.032))/vec2(.126,.135);
          transformed.y+=.0116*smoothstep(.925,.995,position.y)*(1.-smoothstep(.60,1.,length(r)));
        }`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHauLining;')
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        #ifdef USE_MAP
        // Measured by raycasting the exact fitted runner, not donor geometry.
        bool left=vMapUv.x<.535;
        vec2 centre=left?vec2(.48146,.28879):vec2(.59582,.33977);
        vec2 q=vMapUv-centre;
        vec2 e=q/vec2(.0044,.0030);
        float k=(1.-smoothstep(.40,1.,length(e)))*step(.5,hauGazeEnabled);
        vec2 displacement=vec2(-.00150*hauGaze.x,.00087*hauGaze.y);
        if(hauGazeEnabled>1.5) {
          // The scan has no independent globe behind its eyelids. Fade
          // deformation on the most foreshortened pixels so the far eye
          // does not slide into its corner as the viewing angle increases.
          float faceOn=1.;
          #ifndef FLAT_SHADED
            faceOn=smoothstep(.10,.75,abs(dot(normalize(vNormal),normalize(vViewPosition))));
          #endif
          k=step(.5,hauGazeEnabled)*(1.-smoothstep(.43,1.,length(q/vec2(.0040,.00275))));
          displacement*=mix(.48,1.,faceOn);
        }
        if(k>.001) {
          vec2 f=q-displacement*k;
          vec4 moved=texture2D(map,vMapUv-displacement*k);
          #ifdef DECODE_VIDEO_TEXTURE
            moved=sRGBTransferEOTF(moved);
          #endif
          float r=length(f/vec2(.00235,.00223));
          float iris=smoothstep(.37,.54,r)*(1.-smoothstep(.86,1.,r));
          float grain=.83+.17*sin(19.*atan(f.y,f.x)+r*11.);
          vec3 stained= mix(moved.rgb,moved.rgb*1.20+vec3(.045,.024,.011)*grain,.52*iris);
          if(hauGazeEnabled>1.5) {
            // Keep the scan's lid contrast and non-white sclera, lifting
            // only the warmer ring at the edge of the original pupil.
            float ring = smoothstep(.29,.46,r)*(1.-smoothstep(.79,1.,r));
            stained = moved.rgb * (1. + .13*ring) + vec3(.041,.024,.011)*ring;
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,stained,k);
        }
        #endif
        diffuseColor.rgb *= mix(vec3(1.),vec3(.50,.31,.33),vHauLining);`);
    s.fragmentShader=s.fragmentShader.replace('varying float vHauLining;',
      'varying float vHauLining; uniform vec2 hauGaze; uniform float hauGazeEnabled;');
  };
  scene.traverse(o=>{
    if (!(o instanceof T.SkinnedMesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    const m=o.material.clone(); o.material=m; o.frustumCulled=false;
    // Fitted arch flare changes gradually by depth over crowns and adjacent
    // mucosa together. Keep the incisors' original relative contours.
    const geom=o.geometry.clone();
    const pa=geom.getAttribute('position'), na=geom.getAttribute('normal');
    const nn=new T.Vector3();
    for(let i=0;i<pa.count;i++){
      const x=pa.getX(i), z=pa.getZ(i);
      const t=T.MathUtils.clamp((-z-.040)/.31,0,1);
      const k=.875+.125*t*t*(3-2*t);
      const dz=-.125/.31*6*t*(1-t);
      pa.setX(i,x*k);
      nn.set(na.getX(i)/k,na.getY(i),na.getZ(i)-x*dz*na.getX(i)/k).normalize();
      na.setXYZ(i,nn.x,nn.y,nn.z);
    }
    o.geometry=geom;

    m.roughness=.98; m.metalness=0;
    m.customProgramCacheKey=()=>':hau-native-oral-depth-v2';
    m.onBeforeCompile=(s)=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vHauOralDepth;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvHauOralDepth=position.z;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHauOralDepth;')
        .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(.90,.85,.82),vec3(.40,.29,.28),smoothstep(-.12,.49,vHauOralDepth));');
    };
  });

  let showInternal=false;
  const p=createHauPose();
  function apply(pose:Readonly<HauPose>){
    const angle=HAU_NATIVE_FIT.maxRadians*T.MathUtils.clamp(pose.jawRotation,0,1)*(1-pose.lipSeal);
    open.value=angle;
    h.set(pose.lipWiden,pose.lipRound,pose.lipPucker,pose.lipPress);
    v.set(pose.lowerLipDrop,pose.upperLipRaise,pose.lipSeal,pose.lowerLipRaise);
    jawCorrection.copy(forward).multiply(rotation.makeRotationX(angle)).multiply(backward);
    const rootUp=pose.tongueRootUp;
    for(const [name, rest] of neutral){
      const next=desired.get(name)!;
      if(!lowerBones.has(name)){next.copy(rest);continue;}
      const k=tongueBones[name];
      if(k){
        const tip=pose.tongueForward*k[0], activeDental=tip>.62;
        const reach=.014*tip+.009* T.MathUtils.smoothstep(tip,.57,1);
        let lift=.0082*pose.tongueUp*k[1]+.0052*rootUp*k[2];
        wearer.multiplyMatrices(E,rest);
        tipPoint.setFromMatrixPosition(wearer);
        if(activeDental) lift = Math.min(lift,.70905-tipPoint.y);
        articulator.makeTranslation(0,lift,reach);
        next.copy(inverseE).multiply(jawCorrection).multiply(lowerFit).multiply(articulator).multiply(E).multiply(rest);
      }else next.copy(inverseE).multiply(jawCorrection).multiply(lowerFit).multiply(E).multiply(rest);
    }
    for(const [name,b] of sourceBones){
      const parent=b.parent;
      const parentWorld=parent instanceof T.Bone?desired.get(boneKeys.get(parent) ?? parent.name):parent?staticParents.get(parent):undefined;
      if(parentWorld) local.copy(parentWorld).invert().multiply(desired.get(name)!);
      else local.copy(desired.get(name)!);
      b.matrix.copy(local);
      b.matrixWorldNeedsUpdate=true;
    }
    outer.visible=showInternal||angle>.004||pose.lowerLipRaise>.1||pose.tongueForward>.15;
  }
  apply(p);
  return {
    pose:apply,
    xray(on:boolean){showInternal=on;outer.visible=on||open.value>.004;},
    blink(s:number){blink.value=T.MathUtils.clamp(s,0,.78);},
    gaze(x:number,y:number,dt:number){
      const a=1-Math.exp(-16*T.MathUtils.clamp(dt,0,.1));
      gaze.value.x=T.MathUtils.lerp(gaze.value.x,T.MathUtils.clamp(x,-1,1),a);
      gaze.value.y=T.MathUtils.lerp(gaze.value.y,T.MathUtils.clamp(y,-1,1),a);
    },
    get angle(){return open.value;},
    skin, oral:outer, donorBones:sourceBones,
    tick(remaining:number,near:boolean,_dt:number){
      apply(sampleHauServicePose(remaining,near,p));
      const elapsed=HAU_SERVICE_SECONDS-remaining-1.31;
      blink.value=near&&remaining>0 ? .69*T.MathUtils.smoothstep(elapsed,0,.075)
        *(1-T.MathUtils.smoothstep(elapsed,.085,.217)) : 0;
    },
  };
}
