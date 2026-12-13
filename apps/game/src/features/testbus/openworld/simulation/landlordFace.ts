import * as T from "three";
import type { LandlordViseme } from "./landlordVisemes";

// Tuấn C: the source scan is a sealed, quantised surface. Work in rest-space
// millimetres, never camera/screen space, so the rig also follows the seat clip.
const SCALE = 875;
const Z_OFFSET = 14.19753;
const unit = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const u = unit((x-a)/(b-a));
  return u*u*(3-2*u);
};
const bell = (x: number) => Math.exp(-x*x);
const targets = [
  "jawOpen","mouthClose","mouthSmileLeft","mouthSmileRight","mouthFrown",
  "mouthPucker","mouthFunnel","mouthStretch","mouthPress","upperLipRaise",
  "lowerLipDown","eyeBlinkLeft","eyeBlinkRight","eyeSquint","browRaise",
  "browLower","cheekRaise",
] as const;
type Shape = typeof targets[number];

function rigGeometry(source: T.BufferGeometry) {
  const geometry = source.clone();
  const p = geometry.getAttribute("position");
  const shapes = Object.fromEntries(targets.map(name => {
    const attr = new T.BufferAttribute(new Float32Array(p.count*3), 3);
    attr.name = name;
    return [name,attr];
  })) as Record<Shape,T.BufferAttribute>;
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i)*SCALE, y = p.getY(i)*SCALE+SCALE, z = p.getZ(i)*SCALE+Z_OFFSET;
    const ax = Math.abs(x), side = Math.sign(x);
    if (y<1455 || y>1675 || z<20 || ax>94) continue;
    const add = (key: Shape, dx: number, dy: number, dz: number) =>
      shapes[key].setXYZ(i,dx/SCALE,dy/SCALE,dz/SCALE);
    const face = smooth(42,86,z)*smooth(84,60,ax);
    // Mandible hinge with a falloff above the lip line and below the chin.
    const jaw = smooth(1546,1529,y)*smooth(1455,1482,y)*smooth(32,82,z)*smooth(92,52,ax);
    const a=.154*jaw, cos=Math.cos(a),sin=Math.sin(a);
    add("jawOpen",0,(cos-1)*(y-1559)-sin*(z-39),sin*(y-1559)+(cos-1)*(z-39));
    const dy = y-1539, lip = face*bell(ax/27)*bell(dy/11);
    const corners = face*bell((ax-25)/13)*bell(dy/12);
    const upper = smooth(-2,4,dy);
    add("mouthClose",0,-1.7*lip*(upper*2-1),lip*.6);
    add("upperLipRaise",0,lip*upper*4.5,lip*upper*1.4);
    add("lowerLipDown",0,-4.4*lip*(1-upper),lip*(1-upper)*1.2);
    add("mouthPress",0,-lip*(upper*2-1)*1.3,-1.6*lip);
    add(x>0?"mouthSmileLeft":"mouthSmileRight",side*corners*3.7,corners*5.8,-corners*1.5);
    add("mouthFrown",0,-corners*4.5,corners*.5);
    add("mouthStretch",side*corners*5,0,-lip);
    add("mouthPucker",-x*lip*.42,lip*(2*upper-1),lip*6);
    add("mouthFunnel",-x*lip*.22,lip*(2*upper-1)*2.4,lip*4);
    const u=(ax-33)/17, eyeY=(x<0?1606.2:1609.2)-1.25*u-1.2*u*u;
    const h=y-eyeY, lid=face*bell((ax-33)/15)*bell(h/6.4);
    const cheek=face*bell((ax-40)/21)*bell((y-1579)/21);
    const brow=face*bell((ax-31)/23)*bell((y-1626)/10);
    add(x>0?"eyeBlinkLeft":"eyeBlinkRight",0,lid*(1.25-4.25*smooth(-1,3,h)),lid*.65);
    add("eyeSquint",0,lid*(1.2-2.4*smooth(-2,2,h))+cheek*.6,lid*.22);
    add("browRaise",0,4.4*brow,.7*brow);
    add("browLower",-side*brow*1.2,-3.8*brow,.9*brow);
    add("cheekRaise",side*.6*cheek,3.3*cheek,2.3*cheek);
  }
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=targets.map(key=>shapes[key]);
  return geometry;
}

// A recessed oral vault, upper incisors and tongue in head space. The tongue
// follows the jaw, while the upper teeth stay fixed. One small draw when open.
function createOralVault() {
  const pos:number[]=[], delta:number[]=[], color:number[]=[], index:number[]=[];
  const N=40;
  function row(y:number,z:number,tint:number,motion:number,scallop=0) {
    const base=pos.length/3;
    for (let i=0;i<=N;i++) {
      const x=25*(2*i/N-1), edge=(x/25)**2;
      const cut=Math.sin(x*Math.PI/7.7)**8;
      pos.push(x,y+scallop*(.9*cut+1.2*edge),z-12*edge);
      delta.push(0,-motion,-motion*.27);
      const rgb=new T.Color(tint).multiplyScalar((1-.55*edge)*(1-.32*scallop*cut));
      color.push(rgb.r,rgb.g,rgb.b);
      if(base && i) {
        const j=base+i;
        index.push(j-N-2,j-1,j,j-N-2,j,j-N-1);
      }
    }
  }
  row(1552,93,0x3c1f1f,0);
  row(1544,102,0x804b46,0);
  row(1542,105,0x8c7766,0);
  row(1536.2,106,0xa69381,0,1);
  row(1536,100,0x512f29,0,1);
  row(1535,89,0x301818,0);
  row(1530,88,0x290f12,6);
  row(1532.5,94,0x672f32,8);
  row(1531,101,0x854948,8);
  row(1525,102,0x633133,9);
  row(1502,84,0x351716,8);
  // A planar backstop seals the curved dental ribbon at oblique views.
  // The fragment aperture below is clipped to this exact plane.
  const back=pos.length/3;
  for (const y of [1514,1552]) for(const x of [-25,25]) {
    pos.push(x,y,80);
    delta.push(0,0,0);
    color.push(.020,.004,.005);
  }
  index.push(back,back+1,back+2,back+2,back+1,back+3);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(color,3));
  g.setIndex(index);
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.Float32BufferAttribute(delta,3)];
  g.computeVertexNormals();
  const vault=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
  vault.name="Tuan_MouthCavity_Incisors_Tongue";
  vault.visible=false;
  return vault;
}

const faceShader = /* glsl */`
varying vec3 vTuanBindMM;
varying vec3 vTuanPoseMM;
uniform vec4 tuanGaze;
uniform vec3 tuanLids;
uniform vec3 tuanAccent;
uniform vec4 tuanMouth;
uniform vec3 tuanCorners;
uniform vec3 tuanEyeMM;

void applyTuanFace(inout vec3 pigment) {
  vec3 p=vTuanBindMM;
  if(p.z<64.0 || abs(p.x)>55.0) return;
  if(p.y>1593.0 && p.y<1622.0) {
    // The old painted iris is part of the albedo. Replace only the old
    // aperture and the moving lids, retaining the scan's sockets/creases.
    float u=(abs(p.x)-33.0)/17.0;
    if(abs(u)>1.17) return;
    bool left=p.x>0.0;
    vec2 gaze=left?tuanGaze.xy:tuanGaze.zw;
    float center=(left?1609.2:1606.2)-1.25*u-1.2*u*u;
    float y=p.y-center, dome=max(0.0,1.0-u*u);
    float restingTop=3.1*dome, restingBottom=-3.6*dome;
    float blink=left?tuanLids.x:tuanLids.y;
    float squint=tuanLids.z;
    float tracking=clamp(gaze.y,-2.8,1.45);
    float top=mix(restingTop+(tuanAccent.z*1.65-squint*.9+tracking*.41)*dome,-1.65*dome,blink);
    float bottom=mix(restingBottom+(squint-.54*tuanAccent.z+tracking*.16)*dome,-1.65*dome,blink);
    float widthMask=1.0-smoothstep(.85,1.08,abs(u));
    float replace=widthMask*smoothstep(restingBottom-1.6,restingBottom-.45,y)
      *(1.0-smoothstep(restingTop+.9+1.25*tuanAccent.z,restingTop+2.5+1.10*tuanAccent.z,y));
    float open=smoothstep(bottom-.5,bottom+.4,y)*(1.0-smoothstep(top-.5,top+.4,y))*(1.0-blink*blink);
    vec2 iris=vec2(p.x-sign(p.x)*32.6,p.y-(left?1609.8:1606.8))-gaze;
    float r=length(iris);
    vec3 sclera=vec3(.329,.267,.222)*(.53+.28*dome);
    vec3 brown=mix(vec3(.057,.022,.011),vec3(.012,.007,.004),smoothstep(4.0,5.8,r));
    brown=mix(vec3(.004,.0028,.0026),brown,smoothstep(2.35,3.15,r));
    vec3 eye=mix(brown,sclera,smoothstep(5.05,6.1,r));
    // The scan has no separate eyeballs. Approximate a shallow corneal
    // dome in the aperture: a small reflected highlight shifts with the
    // viewer, rather than painting a dot permanently onto the iris.
    vec3 viewRay=normalize(tuanEyeMM-p);
    vec2 glintAt=vec2(1.85,.81)+2.7*viewRay.xy-.22*gaze;
    float glint=length(iris-glintAt);
    float lidShade=smoothstep(.0,2.45,top-y);
    eye*=.72+.28*lidShade;
    eye+=vec3(.49,.43,.36)*smoothstep(.0,.72,viewRay.z)*lidShade*
      ((1.0-smoothstep(.29,1.16,glint))+.055*(1.0-smoothstep(.9,2.5,glint)));
    vec3 lid=vec3(.322,.172,.116)*(.76+.2*smoothstep(bottom-1.0,top+1.5,y));
    vec3 result=mix(lid,eye,open);
    result=mix(result,vec3(.029,.012,.008),.87*(1.0-smoothstep(.14,1.65,abs(y-top-.27))));
    float grain=clamp(dot(pigment,vec3(.29,.59,.12)),0.0,.35);
    result*=.92+.46*grain;
    pigment=mix(pigment,result,replace*(.84+.16*blink));
  } else if(p.y>1510.0 && p.y<1560.0 && p.z>76.0 && tuanMouth.x>.06) {
    float u=vTuanPoseMM.x/tuanMouth.y;
    float span=max(0.0,1.0-u*u);
    float center=1538.7+.54*u*u-.48*exp(-u*u*20.0);
    center+=u*u*((p.x>0.0?tuanCorners.x:tuanCorners.y)*4.8-tuanCorners.z*3.8);
    float top=center+tuanMouth.z*span;
    float bottom=center-tuanMouth.w*span;
    float y=vTuanPoseMM.y;
    if(span>0.0 && y<top && y>bottom) {
      // At a glancing angle the inner cheek occludes the teeth. Keep a
      // shaded lip return instead of cutting a hole through the silhouette.
      vec3 ray=tuanEyeMM-vTuanPoseMM;
      float travel=max(0.,vTuanPoseMM.z-80.);
      vec2 atVault=vTuanPoseMM.xy-ray.xy*travel/max(ray.z,.001);
      if(ray.z>0. && abs(atVault.x)<24.5 && abs(atVault.y-1533.)<17.0) discard;
      pigment=vec3(.027,.006,.006);
    }
    float rim=(1.0-smoothstep(.08,1.8,min(abs(y-top),abs(y-bottom))))*smoothstep(0.0,.45,span);
    pigment=mix(pigment,vec3(.098,.025,.017),rim*.39*smoothstep(.5,3.5,tuanMouth.x));
  }
}
`;

// Deterministic irregular spacing: this survives save/load, seeks, and dropped
// frames. The jitter bounds leave the occasional second closure in its slot.
function noise(slot:number) {
  let n=Math.imul(slot^(slot>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}

export function landlordBlink(t:number) {
  if(t<0) return 0;
  const slot=Math.floor(t/3.92);
  const delay=slot===0?1.36:.64+2.29*noise(slot);
  let age=t-slot*3.92-delay;
  if(age<0 || age>.65) return 0;
  const second=age>.26;
  if(second) {
    if(noise(slot+1049)>.115) return 0;
    age-=.285+.088*noise(slot+702);
  }
  const duration=slot===0 ? .208 : .159+.085*noise(slot+463);
  const phase=age/duration;
  return smooth(0,.30,phase)*(1-smooth(.4,1,phase))*(second ? .85 : 1);
}

// The actor holds eye contact. Never derive pitch from visemes, syllable
// energy, elapsed time oscillators, or every line start. One quiet question
// lift and one acknowledgement are available in the entire conversation.
export function createLandlordHeadCue() {
  let pitch=0, answered=false, acknowledged=false, listeningAge=0;
  return (dt:number, engaged:boolean, speaking:boolean, id?:string, seconds?:number)=>{
    if(dt<=0) return pitch;
    let goal=0;
    if(!engaged) {
      answered=false;
      acknowledged=false;
      listeningAge=0;
    } else if(speaking) {
      // A voiced turn is required: do not nod for a silent trigger or a skip.
      if(seconds!==undefined && seconds>.30 && id) answered=true;
      listeningAge=0;
      if(id==="m03.s03.landlord.02" && seconds!==undefined) {
        // "Tính sao rồi? Ở tiếp hay cuối tháng dọn?" Hold, don't bounce.
        goal=-.012*smooth(3.42,3.96,seconds);
      }
    } else if(answered && !acknowledged) {
      listeningAge+=dt;
      goal=.017*smooth(.58,.85,listeningAge)*(1-smooth(.94,1.30,listeningAge));
      if(listeningAge>=1.30) acknowledged=true;
    }
    pitch=T.MathUtils.damp(pitch,goal,12,dt);
    return pitch;
  };
}

// Values are in the existing scan's local morph basis. Keep corner pulls
// asymmetric; neither tense lips nor expressions are allowed to open the jaw.
//                         smile L / R, frown, brow up/down, squint, cheek, press
export const landlordExpressions = {
  neutral:    [0,0,0,0,0,0,0,0],
  friendly:   [.40,.34,0,.37,0,.09,.29,0],
  smile:      [.74,.64,0,.025,0,.33,.57,0],
  focused:    [0,0,.055,0,.27,.32,.02,.15],
  question:   [.025,.135,.06,.56,.05,.09,.04,0],
  surprise:   [0,0,0,.81,0,0,.02,0],
  irritated:  [0,0,.58,0,.69,.66,.15,.60],
  serious:    [0,0,.20,0,.41,.095,0,.37],
  worried:    [0,0,.68,.36,.09,.11,.06,.21],
  listening:  [.06,.018,0,.18,0,.085,.07,.02],
} as const;
export type LandlordMood=keyof typeof landlordExpressions;

// Phrase boundaries from tuan-visemes.py, emphasis checked against the VI
// recordings (e.g. "Cái" ~2.52 s, "tiếp" ~4.95 s, "trước" ~4.68 s).
// This layer shades the performance. The clip clock alone owns phonemes.
const direction: Record<string,readonly (readonly [number,LandlordMood])[]>={
  "01":[[0,"surprise"],[.39,"friendly"],[.84,"smile"],[1.42,"question"],[1.88,"friendly"]],
  "02":[[0,"friendly"],[.56,"serious"],[1.53,"neutral"],[2.32,"question"],[2.96,"focused"],
    [3.49,"question"],[4.29,"listening"],[4.66,"question"],[5.31,"serious"],[5.84,"question"]],
  "03":[[0,"serious"],[.65,"worried"],[1.38,"serious"],[2.34,"neutral"],
    [2.62,"focused"],[3.45,"serious"],[4.44,"question"],[4.92,"serious"]],
  "04":[[0,"focused"],[.43,"neutral"],[1.19,"serious"],[2.43,"irritated"],[2.87,"serious"]],
  "05":[[0,"friendly"],[.63,"smile"],[1.15,"neutral"],[1.52,"serious"],[2.30,"friendly"],
    [2.95,"worried"],[3.69,"serious"]],
  "06":[[0,"neutral"],[.58,"friendly"],[1.48,"smile"],[2.04,"friendly"]],
};

// The V6 homecoming is a different scene, not a reprise of the afternoon
// conversation. Keep the emotional thought through the real speech gaps.
// .03–.10 = deposit lost; .11–.13 = Alex refused the transfer.
const homecoming: Record<string,readonly (readonly [number,LandlordMood])[]> = {
  "m03.s10.landlord.01": [[0,"surprise"],[.46,"friendly"],[.98,"question"]],
  "m03.s10.landlord.02": [[0,"friendly"],[.76,"question"]],
  "m03.s10.landlord.03": [[0,"surprise"],[.57,"question"],[1.22,"worried"]],
  "m03.s10.landlord.04": [[0,"worried"],[.37,"question"]],
  "m03.s10.landlord.05": [[0,"worried"],[.84,"serious"],[1.46,"worried"]],
  "m03.s10.landlord.06": [[0,"worried"],[.85,"focused"],[3.55,"serious"],[5.08,"friendly"]],
  "m03.s10.landlord.07": [[0,"neutral"],[.79,"friendly"],[2.75,"focused"]],
  "m03.s10.landlord.08": [[0,"friendly"],[1.36,"serious"],[3.53,"worried"]],
  "m03.s10.landlord.09": [[0,"listening"],[.92,"worried"],[2.30,"question"]],
  "m03.s10.landlord.10": [[0,"friendly"],[1.89,"question"],[3.02,"friendly"]],
  "m03.s10.landlord.11": [[0,"focused"],[.66,"friendly"],[2.34,"smile"]],
  "m03.s10.landlord.12": [[0,"friendly"],[1.96,"neutral"],[3.87,"focused"]],
  "m03.s10.landlord.13": [[0,"smile"],[.61,"friendly"],[2.90,"question"]],
  "en:m03.s10.landlord.01": [[0,"surprise"],[.63,"friendly"],[1.32,"question"]],
  "en:m03.s10.landlord.02": [[0,"friendly"],[1.15,"question"]],
  "en:m03.s10.landlord.03": [[0,"surprise"],[.96,"question"],[1.51,"worried"]],
  "en:m03.s10.landlord.04": [[0,"worried"],[.54,"question"]],
  "en:m03.s10.landlord.05": [[0,"worried"],[1.41,"serious"],[2.26,"worried"]],
  "en:m03.s10.landlord.06": [[0,"worried"],[.57,"focused"],[2.35,"serious"],[4.44,"friendly"]],
  "en:m03.s10.landlord.07": [[0,"neutral"],[.71,"friendly"],[3.33,"focused"]],
  "en:m03.s10.landlord.08": [[0,"friendly"],[1.06,"serious"],[3.50,"worried"]],
  "en:m03.s10.landlord.09": [[0,"listening"],[1.02,"worried"],[2.08,"question"]],
  "en:m03.s10.landlord.10": [[0,"friendly"],[2.58,"question"],[4.15,"friendly"]],
  "en:m03.s10.landlord.11": [[0,"focused"],[.58,"friendly"],[1.98,"smile"]],
  "en:m03.s10.landlord.12": [[0,"friendly"],[1.70,"neutral"],[3.52,"focused"]],
  "en:m03.s10.landlord.13": [[0,"smile"],[.75,"friendly"],[3.38,"question"]],
};

export function landlordLineMood(voiceId?:string, voiceTime=0):LandlordMood {
  if(!voiceId) return "neutral";
  const id=voiceId.slice(-2);
  if(voiceId.startsWith("en:m03.s03.landlord.")) {
    // The English takes have different timing. Never use Vietnamese word cues.
    return id==="01" || id==="06" ? "friendly" : id==="02" ? "question" : "serious";
  }
  const cues=Object.hasOwn(homecoming,voiceId) ? homecoming[voiceId]
    :voiceId.startsWith("m03.s03.landlord.") ? direction[id] : undefined;
  if(cues) for(let i=cues.length-1;i>=0;--i) {
    if(voiceTime>=cues[i][0]) return cues[i][1];
  }
  return "neutral";
}

export function attachLandlordFace(model: T.Object3D) {
  const head=model.getObjectByName("head");
  if(!(head instanceof T.Bone)) return null;
  const matches:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
  model.traverse(o=>{
    if(o instanceof T.SkinnedMesh && o.material instanceof T.MeshStandardMaterial &&
       o.material.name==="Material.001" && o.material.map && !o.geometry.morphAttributes.position &&
       o.geometry.getAttribute("position")?.count===19485) matches.push(o);
  });
  const mesh=matches[0];
  if(!mesh) return null;
  const joint=mesh.skeleton.bones.indexOf(head);
  if(joint<0) return null;
  const source=mesh.geometry, original=mesh.material;
  const geometry=rigGeometry(source);
  mesh.geometry=geometry;
  mesh.updateMorphTargets();
  const weights=mesh.morphTargetInfluences!, dict=mesh.morphTargetDictionary!;
  const set=(key:Shape,v:number)=>{weights[dict[key]]=unit(v);};
  const cavity=createOralVault();
  // Align to the actual skin bind regardless of world placement or seat pose.
  const mmToHead=mesh.skeleton.boneInverses[joint].clone().multiply(mesh.bindMatrix)
    .multiply(new T.Matrix4().makeScale(1/SCALE,1/SCALE,1/SCALE))
    .multiply(new T.Matrix4().makeTranslation(0,-SCALE,-Z_OFFSET));
  cavity.matrix.copy(mmToHead);
  cavity.matrixAutoUpdate=false;
  head.add(cavity);
  const headToMM=mmToHead.clone().invert();
  const gaze=new T.Vector4(0,-1.8,0,-1.8), lids=new T.Vector3(), mouth=new T.Vector4(), corners=new T.Vector3();
  // Performance accents layered on top of the approved 17 shapes. X = one
  // questioning brow, Y = inner brow pinch, Z = upper lid lift on recognition.
  const facialAccent=new T.Vector3();
  const target=new T.Vector3();
  const eyeMM=new T.Vector3(), inverseHead=new T.Matrix4();
  // Chain the existing courtyard-light patch; never mutate a loader cache.
  const material=original.clone();
  material.onBeforeRender=(_renderer,_scene,camera)=>{
    // The eye highlights need the camera even with his mouth closed.
    inverseHead.copy(head.matrixWorld).invert();
    eyeMM.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverseHead).applyMatrix4(headToMM);
  };
  const oldKey=original.customProgramCacheKey();
  material.customProgramCacheKey=()=>oldKey+":tuan-performance-3";
  material.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    Object.assign(shader.uniforms,{tuanGaze:{value:gaze},tuanLids:{value:lids},tuanAccent:{value:facialAccent},
      tuanMouth:{value:mouth},tuanCorners:{value:corners},tuanEyeMM:{value:eyeMM}});
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTuanBindMM;\nvarying vec3 vTuanPoseMM;\nuniform vec3 tuanAccent;")
      .replace("#include <morphtarget_vertex>",`#include <morphtarget_vertex>
        vTuanBindMM = position*875.0 + vec3(0.,875.,14.19753);
        if(vTuanBindMM.y>1612. && vTuanBindMM.y<1651. && vTuanBindMM.z>55.) {
          float browX=abs(vTuanBindMM.x);
          float browZone=smoothstep(1612.,1626.,vTuanBindMM.y)*(1.-smoothstep(1630.,1651.,vTuanBindMM.y))
            *smoothstep(3.,14.,browX)*(1.-smoothstep(43.,59.,browX));
          float arch=vTuanBindMM.x>0.?3.5:-2.;
          float pinch=mix(3.8,-2.4,smoothstep(15.,42.,browX));
          transformed.y+=browZone*(tuanAccent.x*arch+tuanAccent.y*pinch)/875.;
        }
        vTuanPoseMM = transformed*875.0 + vec3(0.,875.,14.19753);`);
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\n"+faceShader)
      .replace("#include <map_fragment>","#include <map_fragment>\napplyTuanFace(diffuseColor.rgb);");
  };
  mesh.material=material;
  let prevTime=-1, contactStart=-1;
  const muscle=new Float32Array(8);
  return {
    update(t:number,attentionToAlex:number,v:LandlordViseme,speaking:boolean,
      gazeTargetWorld?:T.Vector3,voiceId?:string,voiceTime?:number,engaged=false,
      activity?:LandlordMood) {
      const attention=unit(attentionToAlex);
      const seek=prevTime<0 || t<prevTime;
      const dt=seek ? 1 : Math.min(.3,t-prevTime);
      prevTime=t;
      const attending=engaged||speaking;
      const reading=!!gazeTargetWorld && noise(Math.floor(t/3.45)+873)>.20;
      const mood=speaking?landlordLineMood(voiceId,voiceTime)
        :engaged?"listening":activity??(attention>.42?"neutral":reading?"focused":"neutral");
      const goal=landlordExpressions[mood];
      const a=1-Math.exp(-dt*(speaking?10:6));
      // Expressions lag the recording by a few frames, but lips respond
      // immediately when the clip is stopped, replaced, paused or sought.
      for(let i=0;i<muscle.length;i++) muscle[i]+=a*(goal[i]-muscle[i]);
      facialAccent.x+=a*((mood==="question"?1:0)-facialAccent.x);
      facialAccent.y+=a*((mood==="worried"?1:mood==="irritated"?-.43:0)-facialAccent.y);
      facialAccent.z+=a*((mood==="surprise"?1:mood==="listening" ? .28 : 0)-facialAccent.z);
      // Small refixations within Alex's face. Idle checks of the yard are
      // never played during dialogue; the much briefer gaze breaks below
      // are anchored to the conversation, not individual words or lines.
      const slot=Math.floor(t/1.7);
      const fixation=slot-Number(t-slot*1.7<.14+.92*noise(slot+83));
      const scan=(noise(fixation+1451)-.5)*(attending ? .53 : 1.13);
      const lift=(noise(fixation+237)-.5)*(attending ? .30 : .42);
      const windowIndex=Math.floor(t/11.57), phase=t-windowIndex*11.57;
      const glance=phase-(1.3+8.7*noise(windowIndex+532));
      const lookAside=attending?0:smooth(.0,.18,glance)*(1-smooth(.56,.90,glance))*(1-attention);
      if(!attending) contactStart=-1;
      else if(seek || contactStart<0) contactStart=t;
      let breakX=0, breakY=0;
      if(attending && attention>.8) {
        // Meet the player's eyes first. Occasionally shift to the side
        // and down for a fraction of a second, then return to their *live*
        // position. Don't move the head, brows or jaw with the eyes.
        const elapsed=t-contactStart, beat=Math.floor(elapsed/6.4);
        const seed=Math.floor(contactStart*3)+beat;
        const age=elapsed-beat*6.4-(2.42+2.34*noise(seed+271));
        const hold=.22+.19*noise(seed+817);
        const amount=smooth(0,.092,age)*(1-smooth(hold,hold+.122,age));
        breakX=amount*(noise(seed+409)>.5?1:-1)*(1.02+.55*noise(seed+723));
        breakY=-amount*(.53+.44*noise(seed+609));
      }
      let lx=0,rx=0,gy=attention*.65;
      if(gazeTargetWorld) {
        head.worldToLocal(target.copy(gazeTargetWorld)).applyMatrix4(headToMM);
        const depth=Math.max(310,target.z-90);
        lx=T.MathUtils.clamp((target.x-33)*10/depth,-3.3,3.3);
        rx=T.MathUtils.clamp((target.x+33)*10/depth,-3.3,3.3);
        gy=T.MathUtils.clamp((target.y-1608)*9/depth,-2.9,1.45);
      }
      const follow=1-Math.exp(-dt*17);
      const x=scan+(noise(windowIndex+492)>.5 ? 2.8 : -2.8)*lookAside+breakX;
      const y=Math.max(-2.98,gy*(1-lookAside)+lift+breakY);
      gaze.x+=follow*(T.MathUtils.clamp(lx+x,-3.65,3.65)-gaze.x);
      gaze.z+=follow*(T.MathUtils.clamp(rx+x,-3.65,3.65)-gaze.z);
      gaze.y+=follow*(y-gaze.y); gaze.w+=follow*(y-gaze.w);
      const squint=muscle[5];
      lids.set(landlordBlink(t),landlordBlink(t-.009),squint);
      set("eyeBlinkLeft",lids.x); set("eyeBlinkRight",lids.y); set("eyeSquint",squint);
      set("browRaise",muscle[3]+.16*lookAside); set("browLower",muscle[4]);
      set("cheekRaise",muscle[6]);
      // Rounded vowels draw the lip corners inwards, even while smiling.
      const pull=1-(speaking ? .7*Math.max(v.mouthPucker,v.mouthFunnel):0);
      corners.set(muscle[0]*pull,muscle[1]*pull,muscle[2]);
      set("mouthSmileLeft",corners.x);set("mouthSmileRight",corners.y);set("mouthFrown",corners.z);
      const release=speaking?1-unit(v.mouthClose):0;
      const jaw=release*v.jawOpen;
      set("jawOpen",jaw);set("mouthClose",speaking?v.mouthClose:0);
      set("mouthPress",speaking?v.mouthPress:muscle[7]);
      set("mouthPucker",release*v.mouthPucker);set("mouthStretch",release*v.mouthStretch);
      set("mouthFunnel",release*v.mouthFunnel);set("upperLipRaise",release*v.upperLipRaise);
      set("lowerLipDown",release*v.lowerLipDown);
      const up=release*(v.upperLipRaise*3+v.mouthFunnel*1.65+v.jawOpen*1.9);
      const down=release*(v.lowerLipDown*3.6+v.jawOpen*10.8+v.mouthFunnel*1.7);
      mouth.set(up+down,20+release*(v.mouthStretch*4.5-v.mouthPucker*8-v.mouthFunnel*4),up,down);
      cavity.visible=mouth.x>.06;
      cavity.morphTargetInfluences![0]=jaw;
    },
    dispose() {
      head.remove(cavity);
      cavity.geometry.dispose();
      cavity.material.dispose();
      mesh.geometry=source;
      mesh.material=original;
      mesh.morphTargetDictionary=undefined;
      mesh.morphTargetInfluences=undefined;
      material.dispose();
      geometry.dispose();
    }
  };
}
