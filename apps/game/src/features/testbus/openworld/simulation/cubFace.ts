import { MathUtils } from "three";
import { createSpeechPose, sampleSpeechPose, type VisemeTrack } from "./visemeSampler";

/** 50 ms spectral estimates have hard edges. Let neighbouring vowels anticipate
 * each other, but don't blend through a closed m/b/p or across silence. */
export function cubCoarticulation() {
  const lead = createSpeechPose(), trail = createSpeechPose(), now = createSpeechPose();
  return (track: VisemeTrack | undefined, time?: number) => {
    sampleSpeechPose(track,time,now);
    if (!track || time === undefined || now.jawOpen === 0) return now;
    sampleSpeechPose(track,time-.042,trail);
    sampleSpeechPose(track,time+.035,lead);
    const coarticulate = (key: "jawOpen" | "mouthFunnel" | "mouthPucker" | "mouthStretch") =>
      .57*now[key] + .23*trail[key] + .20*lead[key];
    now.jawOpen = MathUtils.clamp(coarticulate("jawOpen"),0,.66);
    now.mouthFunnel = coarticulate("mouthFunnel");
    now.mouthPucker = coarticulate("mouthPucker");
    now.mouthStretch = coarticulate("mouthStretch");
    return now;
  };
}

/** Scan-specific correction in bind-space mm. The scan is smiling even
 * at rest: neutralise the raised cheek and commissure together, not just
 * the mouth shader. Keep the nose, chin point and outer contour stable. */
export function cubDeform(mounted: boolean) {
  // Use the original curve on the standing mesh. Only the rigidly bound
  // mounted jaw needs reduced cheek, lip, jaw and eyebrow travel.
  return /* glsl */`
  vec3 pMarket = position * marketOrigin.w - marketOrigin.xyz;
  vMarketFace = pMarket;
  if (pMarket.z > -58. && abs(pMarket.x) < 80. && pMarket.y > -65. && pMarket.y < 114.) {
    vec3 p = pMarket;
    float side = abs(p.x);
    float front = smoothstep(-51.,-22.,p.z);
    float serious = ${mounted ? "mix(.74,.22,smoothstep(-.97,.44,marketMood.z))" : "1. - smoothstep(-.97,.44,marketMood.z)"};
    float cheek = smoothstep(7.,35.,side) * (1.-smoothstep(36.,71.,side));
    float fold = cheek * exp(-pow(abs(p.y-5.)/30.,2.));
    float centre = exp(-dot(p.xy/vec2(17.,15.),p.xy/vec2(17.,15.)));
    float jaw = (1.-smoothstep(-10.,9.,p.y))*smoothstep(-59.,-34.,p.y)
      * (1.-smoothstep(16.,53.,side));
    float lips = exp(-dot(p.xy/vec2(25.,12.),p.xy/vec2(25.,12.)));
    vec2 eye = marketEyeDelta(p);
    float brow = exp(-eye.x*eye.x*.0025-(eye.y-14.)*(eye.y-14.)*.006);
    float lids = exp(-dot(eye/vec2(15.,8.),eye/vec2(15.,8.)));
    vec3 delta = vec3(
      -sign(p.x)*3.5*serious*fold + p.x*(marketSpeech.z*.11-marketSpeech.y*.19)*lips,
      -${mounted ? "7.8" : "9."}*marketSpeech.x*jaw + 2.*marketSpeech.w*lips
      + (${mounted ? "1.7*centre-11.2*fold" : "2.8*centre-12.6*fold"})*serious
      + ${mounted ? "2.1" : "2.6"}*brow*marketMood.w - lids*marketLook.x*clamp(eye.y,-2.,4.),
      3.1*marketSpeech.y*lips-1.8*marketSpeech.x*jaw + 2.8*serious*fold);
    transformed += delta * front / marketOrigin.w;
  }
`;
}

/** Retain the original skin around the lids. Armour against a white cut-out
 * at eye level by shading the upper lid and keeping sclera under the brow. */
export const cubShade = /* glsl */`
  void applyMarketFace(inout vec3 albedo) {
    vec3 p = vMarketFace;
    if (abs(p.x)>62. || p.z < -47. || p.y < -22. || p.y>88.) return;
    vec2 q = marketEyeDelta(p);
    if (abs(q.y)<9. && abs(q.x)<17.) {
      float dome = max(0.,1.-q.x*q.x/208.);
      float blink = marketLook.x;
      float y = q.y+.46+sign(p.x)*q.x*.055;
      float top = mix((3.45+.42*marketMood.w)*dome,-1.42*dome,blink);
      float bottom = mix(-3.4*dome,-1.42*dome,blink);
      float aperture = smoothstep(0.,1.4,dome*4.65-abs(y));
      float inside = smoothstep(bottom-.42,bottom+.56,y)*(1.-smoothstep(top-.55,top+.42,y))*(1.-blink*blink);
      vec2 iris = vec2(q.x+sign(p.x)*.62,y)-marketLook.yz*vec2(1.,.58);
      float r=length(iris);
      vec3 brown=mix(vec3(.008,.003,.002),vec3(.054,.024,.012),smoothstep(2.1,3.3,r));
      vec3 eye=mix(brown,vec3(.269,.219,.177),smoothstep(4.95,5.85,r));
      float shade=smoothstep(.05,2.5,top-y);
      eye*=.56+.44*shade;
      eye+=.30*shade*(1.-smoothstep(.16,1.18,length(iris-vec2(1.6,.72))));
      vec3 lid=mix(albedo,vec3(.306,.154,.096),.58+.30*blink);
      vec3 result=mix(lid,eye,inside);
      result=mix(result,vec3(.032,.014,.008),.86*(1.-smoothstep(.1,1.38,abs(y-top-.28))));
      albedo=mix(albedo,result,aperture);
    }
    if(abs(p.y)>19. || p.z < -23. || marketSpeech.x<=.001) return;
    float u=p.x/(marketMood.x*(1.+.09*marketSpeech.z-.26*marketSpeech.y));
    float span=max(0.,1.-u*u);
    float centre=marketMood.y*u*u-.32*exp(-18.*u*u);
    float top=centre+span*(1.9*marketSpeech.x+1.1*marketSpeech.w);
    float bottom=centre-span*7.2*marketSpeech.x;
    float depth=min(top-p.y,p.y-bottom);
    float mask=smoothstep(-.16,.86,depth)*smoothstep(0.,.35,span)*smoothstep(.005,.12,marketSpeech.x);
    float teeth=(1.-smoothstep(.9,2.15,top-p.y))*smoothstep(.27,.55,marketSpeech.x)*span;
    vec3 interior=mix(vec3(.033,.007,.005),vec3(.255,.181,.126),teeth);
    albedo=mix(albedo,interior,mask);
  }
`;
