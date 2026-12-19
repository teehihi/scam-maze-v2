import * as T from 'three';
import { attachGogiOralModel } from './gogiOralModel';
import {
  createSpeechPose, sampleSpeechPose, type SpeechPose, type VisemeTrack,
} from '../../testbus/openworld/simulation/visemeSampler';

export const GOGI_SERVICE_SECONDS = 3.46;
export const GOGI_CUSTOMER_RANGE = 4.8;

// Timed to the existing greeting and table indication. These are authored
// silent cues rather than an audio asset, voice emitter or idle animation.
const serviceSpeech: VisemeTrack = {
  sha256: 'gogi-silent-service-v1',
  durationMs: 3460,
  keys: [
    [0,'-',0],[384,'-',0],
    // “Dạ, em chào anh chị.” CH starts with a compact consonant; the
    // rounded tail of ào follows its open vowel, not the other way round.
    [436,'A',99],[494,'A',95],[539,'-',0],
    [578,'E',86],[618,'E',86],[654,'m',100],[695,'m',100],
    [728,'x',78],[770,'A',98],[807,'A',96],[851,'O',99],[887,'O',96],
    [927,'A',80],[977,'t',58],[1007,'x',62],[1055,'I',92],[1100,'I',82],
    [1165,'-',0],
    // A listening beat and a turn to the table.
    [1786,'-',0],
    // “Mời anh chị qua bàn này.” Ơ is relaxed rather than a rounded O;
    // qua gets a short U-like glide, and bàn briefly seals at B.
    [1842,'m',100],[1888,'m',100],[1941,'Ơ',96],[1982,'Ơ',91],[2024,'I',77],
    [2071,'A',86],[2113,'t',65],[2154,'x',71],[2197,'I',91],
    [2263,'U',100],[2322,'U',96],[2381,'A',96],
    [2434,'m',100],[2472,'m',100],[2527,'A',98],[2568,'A',94],
    [2613,'t',69],[2644,'t',65],[2686,'A',90],[2734,'A',85],
    [2782,'I',84],[2835,'I',64],[2904,'-',0],[3460,'-',0],
  ],
};

export function sampleGogiServiceSpeech(remaining: number, customerPresent: boolean, pose: SpeechPose) {
  const active = customerPresent && remaining > 0 && remaining <= GOGI_SERVICE_SECONDS;
  return sampleSpeechPose(active ? serviceSpeech : undefined, GOGI_SERVICE_SECONDS - remaining, pose);
}

// Single-surface HY3D scan, calibrated on the fitted runner mesh in unposed
// bind space. The four controls are applied before skinning so they follow
// the existing head/bow clip. The crown correction is independent of speech.
// Do not route these cues to the seated guests or other staff.
const shared = /* glsl */`
  varying vec3 vGogiMouth;
  uniform bool gogiHasOralModel;
  uniform vec4 gogiSpeech; // opening, pucker, stretch, upper lift
  uniform vec4 gogiMouthShape; // lower lip drop, lip seal, funnel, lip press
  const vec3 gogiLipOrigin = vec3(.5, 713.4, 140.); // mm in the supplied mesh's bind space
  const float gogiLipHalfWidth = 31.;
`;

const deform = /* glsl */`
  vGogiMouth = position * 1000. - gogiLipOrigin;
  // The measured curl cap is at Y .925–1.000 in bind space. Lifting the
  // centre by .0116 local units rounds a flat crown by ~9 mm in the world.
  // Keep the fringe, ears and face (well below this band) fixed.
  if (position.y > .925) {
    float crownHeight = smoothstep(.925,.995,position.y);
    vec2 crownRadius = (position.xz - vec2(.002,.032)) / vec2(.126,.135);
    float crownProfile = 1. - smoothstep(.60,1.,length(crownRadius));
    transformed.y += .0116 * crownHeight * crownProfile;
  }
  if (dot(gogiSpeech, gogiSpeech) + gogiMouthShape.y > .0001) {
    vec3 p = vGogiMouth;
    if (abs(p.x) < 49. && abs(p.y) < 40. && p.z > -29.) {
      float face = smoothstep(-29.,-15.,p.z);
      float lip = exp(-dot(p.xy/vec2(33.,12.),p.xy/vec2(33.,12.)));
      float lowerJaw = (1. - smoothstep(-3.,5.,p.y)) * smoothstep(-40.,-17.,p.y)
        * (1. - smoothstep(21.,46.,abs(p.x)));
      float upperLip = smoothstep(-2.,4.,p.y) * lip;
      float lowerLip = (1. - smoothstep(-3.,2.,p.y)) * lip;
      float pout = gogiSpeech.y * (1. - .38 * gogiMouthShape.y);
      vec3 delta = vec3(
        p.x * (.21 * gogiSpeech.z - .34 * pout - .085 * gogiMouthShape.z) * lip,
        -13.7 * gogiSpeech.x * lowerJaw + 3.0 * gogiSpeech.w * upperLip
        - 3.1 * gogiMouthShape.x * lowerLip + 1.45 * gogiMouthShape.y * lowerLip,
        (4.0 * pout + 1.65 * gogiMouthShape.z - .7 * gogiMouthShape.w) * lip
        - 1.6 * gogiSpeech.x * lowerJaw
      );
      transformed += delta * face * .001;
    }
  }
`;

const shade = /* glsl */`
  void gogiOralAperture(inout vec3 rgb) {
    if (gogiSpeech.x < .028 || gogiMouthShape.y > .75) return;
    vec3 p = vGogiMouth;
    if (abs(p.x) > 42. || abs(p.y) > 15. || p.z < -24.) return;
    float width = gogiLipHalfWidth * (.93 + .21 * gogiSpeech.z
      - .46 * gogiSpeech.y - .13 * gogiMouthShape.z);
    float xr = p.x / max(12.,width);
    float horizontal = clamp(1. - xr*xr, 0., 1.);
    float centre = -1.75 * gogiSpeech.x - 1.1 * xr*xr;
    float opening = horizontal * (7.6 * gogiSpeech.x + 1.75 * gogiSpeech.w
      + .75 * gogiMouthShape.z) * (1. - gogiMouthShape.y);
    float t = p.y - centre;
    float amount = clamp((gogiSpeech.x - .028) * 17.,0.,1.)
      * smoothstep(0.,1.,opening - abs(t));
    // The fitted scan has a sealed lip seam. Open a soft-edged slit in
    // that surface to reveal the head-rigged interior rather than painting
    // the open shape onto the face.
    if (gogiHasOralModel && gogiSpeech.x > .038 && amount > .74) discard;
    rgb = mix(rgb, vec3(.075,.021,.027), amount * .54);
  }
`;

export function createGogiMouth(root: T.Object3D) {
  const mesh = root.getObjectByProperty('name', 'GoGi_fitted_uniform_and_skin001');
  if (!(mesh instanceof T.SkinnedMesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return;
  // The imported shoes reuse the same material object. Only the body gets the
  // face shader. Cloning preserves map identity and the tuned anisotropy.
  const oral = attachGogiOralModel(mesh);
  const original = mesh.material;
  const material = original.clone();
  mesh.material = material;
  const speech = new T.Vector4(0,0,0,0);
  const shape = new T.Vector4(0,0,0,0);
  const pose = createSpeechPose();
  const key = original.customProgramCacheKey();
  const compile = original.onBeforeCompile;
  material.customProgramCacheKey = () => key + ':gogi-runner-silent-mouth-crown-oral-1';
  material.onBeforeCompile = (s, renderer) => {
    compile.call(material, s, renderer);
    s.uniforms.gogiHasOralModel = { value: !!oral };
    s.uniforms.gogiSpeech = { value: speech };
    s.uniforms.gogiMouthShape = { value: shape };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + shared)
      .replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n' + deform);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + shared + shade)
      .replace('#include <map_fragment>', '#include <map_fragment>\ngogiOralAperture(diffuseColor.rgb);');
  };
  return {
    tick(remaining: number, customerPresent: boolean, dt: number) {
      // Leaving the service beat is an immediate neutral, not a talking walk
      // or an expression frozen while the actor is out of view.
      if (!customerPresent || remaining <= 0) {
        oral?.tick(0, 1, 0);
        speech.set(0,0,0,0);
        shape.set(0,0,0,0);
        return;
      }
      sampleGogiServiceSpeech(remaining, customerPresent, pose);
      const ease = 1 - Math.exp(-Math.min(Math.max(dt,0),.1) * 51);
      speech.x = T.MathUtils.lerp(speech.x,pose.jawOpen*(1-pose.mouthClose),ease);
      speech.y = T.MathUtils.lerp(speech.y,pose.mouthPucker,ease);
      speech.z = T.MathUtils.lerp(speech.z,pose.mouthStretch,ease);
      speech.w = T.MathUtils.lerp(speech.w,pose.upperLipRaise,ease);
      shape.x = T.MathUtils.lerp(shape.x,pose.lowerLipDown,ease);
      shape.y = T.MathUtils.lerp(shape.y,pose.mouthClose,ease);
      shape.z = T.MathUtils.lerp(shape.z,pose.mouthFunnel,ease);
      shape.w = T.MathUtils.lerp(shape.w,pose.mouthPress,ease);
      oral?.tick(speech.x, shape.y, speech.y);
    },
  };
}
