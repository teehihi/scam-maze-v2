import * as T from 'three';
import { createHauPose, type HauPose } from './hauVisemes';
import { sampleHauServicePose } from './hauServiceSpeech';
import { splitHauLipSeam } from './hauLipSeam';

const JAW = 0.248; // radians at full control; normal vowel poses stay below this.
const anchor = new T.Vector3(0.0005, 0.755, 0.0745);
const lip = new T.Vector3(0.0005, 0.709, 0.140);
const jawGlsl = /* glsl */ `
  uniform vec3 hauJawPivot;
  uniform float hauJawAngle;
  vec3 hauPitch(vec3 q, float a) {
    float s=sin(a), c=cos(a);
    return vec3(q.x, c*q.y-s*q.z, s*q.y+c*q.z);
  }
`;
const oralGlsl = /* glsl */ `
  attribute vec2 _hau_weights;
  uniform vec2 hauTongue;
  vec3 hauOralPose(vec3 p) {
    vec3 moved = hauJawPivot + hauPitch(p-hauJawPivot, hauJawAngle);
    // Tongue rear stays on the oral floor while the tip can reach alveolar/
    // dental targets. Weight follows the donor's tongue joints.
    float reach = .0108*hauTongue.x + .0078*smoothstep(.51,.96,hauTongue.x);
    vec3 tongue = vec3(0., .0098*hauTongue.y, reach);
    // Cap the lifted tip at the fitted alveolar height; do not let it rise
    // through the palate when a fast L follows a high vowel.
    tongue.y = min(tongue.y, max(0., .7132 - moved.y));
    return mix(p,moved,_hau_weights.x) + tongue * _hau_weights.y;
  }
`;
const lipsGlsl = /* glsl */ `
  attribute float hauLipSide;
  attribute float hauInnerLining;
  varying float vHauInnerLining;
  uniform vec3 hauLipOrigin;
  uniform vec4 hauLipRound; // widen, round, pucker, press
  uniform vec4 hauLipVertical; // lower drop, upper lift, seal, lower raise
  vec3 hauSurfacePose(vec3 p) {
    vec3 d = p-hauLipOrigin;
    float side=abs(d.x);
    // Chin follows a blended mandible rotation. Lateral cheeks and neck
    // fall outside the mask; only the local upper/lower rims shape vowels.
    float lower = max(-hauLipSide,0.);
    float upper = max(hauLipSide,0.);
    float chin = (1. - smoothstep(.027,.049,side))
      * smoothstep(-.052,-.032,d.y) * (1. - smoothstep(-.019,-.003,d.y))
      * smoothstep(-.031,-.011,d.z);
    float mand = max(chin*.82,lower) * (1. - hauLipVertical.z);
    vec3 shift = (hauJawPivot + hauPitch(p-hauJawPivot,hauJawAngle)-p)*mand;
    float rim=max(upper,lower);
    shift.x += d.x * (.31*hauLipRound.x-.34*hauLipRound.y)*rim;
    shift.y += (.0026*hauLipVertical.y)*upper
      + (.0030*hauLipVertical.w-.0030*hauLipVertical.x)*lower;
    shift.z += (.0041*hauLipRound.z-.0013*hauLipRound.w)*rim;
    return p+shift;
  }
`;

/** Receives a locally authorized, separately loaded cavity. No global model
 * or loader changes: fit remains opt-in for this actor until visual review. */
export function createHauPilotMouth(root: T.Object3D, donor: T.Object3D) {
  const mesh = root.getObjectByName('GoGi_fitted_uniform_and_skin001');
  if (!(mesh instanceof T.SkinnedMesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return;
  const headIndex = mesh.skeleton.bones.findIndex((bone) => bone.name === 'head');
  if (headIndex < 0) return;
  const head = mesh.skeleton.bones[headIndex];
  const original = mesh.material;
  const originalGeometry = mesh.geometry;
  const geometry = splitHauLipSeam(originalGeometry);
  mesh.geometry = geometry;
  const oral = new T.Group();
  oral.name = 'Hậu • fitted oral cavity';
  oral.matrixAutoUpdate = false;
  oral.matrix.multiplyMatrices(mesh.skeleton.boneInverses[headIndex], mesh.bindMatrix);
  oral.add(donor);
  head.add(oral);
  const jawAngle = { value: 0 };
  const tongue = new T.Vector2();
  const round = new T.Vector4(), vertical = new T.Vector4();
  const pose = createHauPose();
  const apply = (p: Readonly<HauPose>) => {
    jawAngle.value = JAW * T.MathUtils.clamp(p.jawRotation,0,1) * (1-p.lipSeal);
    tongue.set(p.tongueForward,p.tongueUp);
    round.set(p.lipWiden,p.lipRound,p.lipPucker,p.lipPress);
    vertical.set(p.lowerLipDrop,p.upperLipRaise,p.lipSeal,p.lowerLipRaise);
    oral.visible = jawAngle.value > .004 || p.lowerLipRaise > .1 || p.tongueForward > .15;
  };
  const setup = (m: T.MeshStandardMaterial, isOral: boolean) => {
    const material = m.clone();
    const origKey = m.customProgramCacheKey();
    const compile = m.onBeforeCompile;
    material.customProgramCacheKey = () => origKey + (isOral ? ':hau-donor-1' : ':hau-local-seam-1');
    material.onBeforeCompile = (s, r) => {
      compile.call(material,s,r);
      s.uniforms.hauJawPivot = { value: anchor };
      s.uniforms.hauJawAngle = jawAngle;
      s.uniforms.hauTongue = { value: tongue };
      s.uniforms.hauLipOrigin = { value: lip };
      s.uniforms.hauLipRound = { value: round };
      s.uniforms.hauLipVertical = { value: vertical };
      const code = isOral ? oralGlsl : lipsGlsl;
      const deformation = isOral ? 'transformed = hauOralPose(transformed);' : /* glsl */ `
        transformed = hauSurfacePose(transformed);
        vHauInnerLining = hauInnerLining;
        if (position.y > .925) {
          float h = smoothstep(.925,.995,position.y);
          vec2 a = (position.xz-vec2(.002,.032))/vec2(.126,.135);
          transformed.y += .0116*h*(1.-smoothstep(.60,1.,length(a)));
        }
      `;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + jawGlsl + code)
        .replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n' + deformation);
      if (!isOral) s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHauInnerLining;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.),vec3(.43,.25,.26),vHauInnerLining);');
      if (isOral) s.vertexShader = s.vertexShader.replace('#include <morphnormal_vertex>',
        '#include <morphnormal_vertex>\nobjectNormal = normalize(mix(objectNormal,hauPitch(objectNormal,hauJawAngle),_hau_weights.x));');
    };
    return material;
  };
  mesh.material = setup(original,false);
  donor.traverse((node) => {
    if (node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial) {
      node.material = setup(node.material,true);
    }
  });
  apply(pose);
  return {
    pose: apply,
    tick(remaining: number, customerPresent: boolean, _dt: number) {
      apply(sampleHauServicePose(remaining,customerPresent,pose));
    },
  };
}
