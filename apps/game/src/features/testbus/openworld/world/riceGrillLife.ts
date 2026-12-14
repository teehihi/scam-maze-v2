import * as T from 'three';
import { sampleRiceTrading, smooth, type RiceWork } from '../simulation/riceTrading';
export const grillPivot = new T.Vector3(-1.067,.797,.012);
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const cutSites=[v(-1.171,.797,-.058),v(-1,.797,-.047),v(-1.078,.797,.094)];
const TOOL_STROKE=v(0,-.64,.768).normalize();
const TONGS_REST=v(-1.29,.831,-.307);
const TONGS_REST_ROTATION=new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,-.04));
const TOOL_FORWARD=v(0,0,1);
const HANDLE_OFFSET=.062;
const travel = (n:number) => smooth((n-.29)/.50);
const raw = (i:number) => v(-.945+(i-1)*.018,.799+i*.014,-.270+(i-1)*.014);
const done = (i:number) => v(-1.189+(i-1)*.019,.799+i*.015,-.274-(i-1)*.014);
function floatPose(g:T.BufferGeometry) {
  for(const key of ['position','normal'] as const){
    const a=g.getAttribute(key);
    if(!a)continue;
    const b=new Float32Array(a.count*3);
    for(let i=0;i<a.count;i++){b[i*3]=a.getX(i);b[i*3+1]=a.getY(i);b[i*3+2]=a.getZ(i);}
    g.setAttribute(key,new T.BufferAttribute(b,3));
  }
  return g;
}
const limit = (x:number) => Math.max(0,Math.min(1,x));

// Transfer control is a single socket, not a model swap or a second animation.
export function grillGrip(work:RiceWork) {
  const {slot,kind,progress:p}=work;
  const start = kind==='load'?raw(slot):cutSites[slot];
  const end = kind==='plate'?done(slot):cutSites[slot];
  const carry = travel(p);
  const contact = start.clone().lerp(end,carry);
  contact.y += Math.sin(Math.PI*carry)*(kind==='flip'?.088:.145);
  const clamped=p>=.28&&p<=.80;
  const turned=kind==='flip'?Math.PI*smooth((p-.40)/.24):kind==='plate'?Math.PI:0;
  // Reach the parked handle first. At the end, the chop is already parked
  // before the hand returns the tool. Both ends match the physical rest pose.
  const lift=smooth((p-.05)/.23)*(1-smooth((p-.81)/.17));
  const toolRotation=TONGS_REST_ROTATION.clone().slerp(
    new T.Quaternion().setFromUnitVectors(TOOL_FORWARD,TOOL_STROKE)
      .multiply(new T.Quaternion().setFromAxisAngle(TOOL_FORWARD,turned*.35)),lift);
  const restGrip=TOOL_FORWARD.clone().multiplyScalar(HANDLE_OFFSET).applyQuaternion(TONGS_REST_ROTATION).add(TONGS_REST);
  const grip=restGrip.lerp(contact.clone().addScaledVector(TOOL_STROKE,-.183),lift);
  return {contact,turned,clamped,grip,lift,toolRotation};
}

type CutMaterial = {material:T.MeshStandardMaterial; cook:T.Vector2};
function cookMaterial(source:T.MeshStandardMaterial):CutMaterial {
  const material=source.clone(), cook=new T.Vector2();
  material.onBeforeCompile = shader => {
    shader.uniforms.riceCook={value:cook};
    shader.vertexShader='varying vec3 vChopPos; varying float vChopSide;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvChopPos=position; vChopSide=normal.y;');
    shader.fragmentShader='uniform vec2 riceCook; varying vec3 vChopPos; varying float vChopSide;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float doneness=mix(riceCook.x,riceCook.y,smoothstep(-.24,.28,vChopSide));
        float mottling = sin(vChopPos.x*172.+vChopPos.z*81.)*sin(vChopPos.z*231.-vChopPos.x*113.);
        float browned = smoothstep(.08,.94,doneness+.15*mottling);
        vec3 marinated=vec3(.27,.062,.041)+vec3(.13,.045,.039)*mottling;
        float ridges=pow(max(0.,cos(vChopPos.x*448.+vChopPos.z*75.)),13.);
        vec3 crust=diffuseColor.rgb*1.30+vec3(.10,.031,.009)*(1.-.6*mottling);
        crust*=1.-ridges*smoothstep(.51,.92,doneness)*(.45+.20*mottling);
        diffuseColor.rgb=mix(marinated,crust,browned);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *= mix(.56,1.12,browned);');
  };
  material.customProgramCacheKey=()=> 'rice-grill-live-cut';
  return {material,cook};
}

/** Untangle the three already textured, separately modelled cuts from the packed
 * display mesh. Keep the rest of the stock GLB untouched, including UVs and normals. */
function extractCuts(source:T.Group) {
  const roots=cutSites.map((_,i)=>{const g=new T.Group();g.name='live-chop-'+i;return g;});
  const materials:CutMaterial[][]=[[],[],[]];
  const stock=source.getObjectByName('stock-pork');
  if (!stock) return {roots:[],materials};
  source.updateWorldMatrix(true,true);
  const p=v(0,0,0), q=v(0,0,0);
  const meshes:T.Mesh[]=[];
  stock.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)});
  for(const mesh of meshes){
    const index=mesh.geometry.index, pos=mesh.geometry.getAttribute('position');
    if(!index||!pos||!(mesh.material instanceof T.MeshStandardMaterial))continue;
    const matrix=source.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const sets:number[][]=[[],[],[],[]];
    const geometry=mesh.geometry;
    for(let j=0;j<index.count;j+=3) {
      const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2);
      p.set(0,0,0);
      for(const k of [a,b,c])p.add(q.fromBufferAttribute(pos,k).applyMatrix4(matrix));
      p.multiplyScalar(1/3);
      let group=3, best=Infinity;
      if(p.x<-.795) for(const [i,site] of cutSites.entries()){
        const d=(p.x-site.x)**2+(p.z-site.z)**2;
        if(d<best){best=d;group=i;}
      }
      sets[group].push(a,b,c);
    }
    for(let i=0;i<3;i++){
      if(!sets[i].length)continue;
      const g=floatPose(geometry.clone().setIndex(sets[i]));
      g.applyMatrix4(matrix).translate(-cutSites[i].x,-cutSites[i].y,-cutSites[i].z);
      const mat=cookMaterial(mesh.material);
      materials[i].push(mat);
      const part=new T.Mesh(g,mat.material);
      part.castShadow=true;part.receiveShadow=true;
      roots[i].add(part);
    }
    mesh.geometry=geometry.clone().setIndex(sets[3]);
    geometry.dispose();
  }
  return {roots,materials};
}

// The existing stove was packed with the cart. Separate the cold stove's
// baked pieces faithfully, so packing the cart doesn't drag a hot fire.
function separateGrill(source:T.Group){
  const grill=new T.Group();grill.name='cooled stove';
  const main=source.getObjectByName('RiceKitchen');
  if(!main)return grill;
  source.updateWorldMatrix(true,true);
  const meshes:T.Mesh[]=[];
  main.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)});
  const p=v(0,0,0);
  for(const part of meshes){
    const g=part.geometry, idx=g.index, a=g.getAttribute('position');
    if(!idx||!a)continue;
    const matrix=source.matrixWorld.clone().invert().multiply(part.matrixWorld);
    const stove:number[]=[], cart:number[]=[];
    for(let k=0;k<idx.count;k+=3){
      const i=idx.getX(k),j=idx.getX(k+1),l=idx.getX(k+2);
      const x=Math.max(...[i,j,l].map(n=>p.fromBufferAttribute(a,n).applyMatrix4(matrix).x));
      (x<-.823?stove:cart).push(i,j,l);
    }
    if(!stove.length)continue;
    const stovePart=new T.Mesh(floatPose(g.clone().setIndex(stove)).applyMatrix4(matrix),part.material);
    stovePart.castShadow=part.castShadow;stovePart.receiveShadow=true;
    grill.add(stovePart);
    part.geometry=g.clone().setIndex(cart);g.dispose();
    if(!cart.length)part.visible=false;
  }
  return grill;
}

function tray(group:T.Group, x:number, z:number, w:number, d:number, cooked:boolean) {
  const steel=new T.MeshStandardMaterial({color:cooked?0x8e8a79:0x6b6e70,roughness:.45,metalness:.72});
  const bottom = new T.Mesh(new T.BoxGeometry(w,.006,d),steel);
  bottom.position.set(x,.790,z);
  group.add(bottom);
  for(const dir of [-1,1])for(const edge of [0,1]){
    const rim=new T.Mesh(new T.BoxGeometry(edge?.014:w+.016,.032,edge?d+.016:.014),steel);
    rim.position.set(x+dir*(edge?w/2:0),.801,z+dir*(edge?0:d/2));
    rim.castShadow=true;rim.receiveShadow=true;
    group.add(rim);
  }
}

// Single pooled mesh; eight soft turbulent density lobes are layered without
// an opaque billboard texture, and depth testing rejects the glass/walls.
function smoke(group:T.Group) {
  const count=26;
  const base=new T.PlaneGeometry(1,1,1,1);
  const geom=new T.InstancedBufferGeometry().copy(base as unknown as T.InstancedBufferGeometry);
  base.dispose();
  geom.instanceCount=count;
  geom.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>(i+.25)/count),1));
  const uniforms={time:{value:0},amount:{value:0},wind:{value:0},night:{value:0}};
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute float seed; uniform float time,amount,wind;
    varying vec2 vUv; varying float vFade,vSeed;
    void main(){
      float f=fract(time*.28+seed);vUv=uv;vSeed=seed;
      vFade=smoothstep(0.,.17,f)*(1.-smoothstep(.35,1.,f))*amount;
      vec3 origin=vec3(-1.067+.29*(fract(seed*22.131)-.5)+sin(f*7.+seed*45.)*.085*f,.82+f*1.30,.01+wind*f*f*.65+.18*(fract(seed*59.3)-.5));
      vec4 at=modelViewMatrix*vec4(origin,1.);
      at.xy+=position.xy*mix(.095,.65,f);
      gl_Position=projectionMatrix*at;
    }`,
    fragmentShader:`varying vec2 vUv; varying float vFade,vSeed; uniform float night,time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.32,97.82)))*14343.553);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    void main(){vec2 p=vUv*2.-1.;
      vec2 n=p*2.6+vec2(vSeed*91.,-time*.3);
      float edge=1.-smoothstep(.05,1.,dot(p,p));
      float wisps=smoothstep(.28,.83,noise(n)*.70+noise(n*2.8)*.30);
      float a=vFade*edge*wisps*.17;if(a<.004)discard;
      gl_FragColor=vec4(mix(vec3(.67,.65,.60),vec3(.30,.32,.38),night),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const plume=new T.Mesh(geom,mat);plume.frustumCulled=false;plume.renderOrder=4;group.add(plume);
  return {uniforms,plume};
}

export function mountRiceGrillLife(root:T.Group,source:T.Group,tongs:T.Group) {
  const {roots,materials}=extractCuts(source);
  const grill=separateGrill(source);root.add(grill);
  const stoveStart=grill.position.clone();
  const prep=new T.Group();prep.name='rice-raw-and-cooked';root.add(prep,...roots);
  drawTrays(prep);
  const serviceTongs=tongs.clone(true);
  // Dispose ownership stays with kitchen; three.js materials and geometry in
  // the cloned cooking tongs intentionally share the established tool.
  serviceTongs.name='grill-tongs';serviceTongs.visible=false;root.add(serviceTongs);
  const {uniforms,plume}=smoke(root);
  const ember:T.MeshStandardMaterial[]=[];
  grill.traverse(o=>{if(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && o.material.name==='Sweet ember')ember.push(o.material)});
  const q=new T.Quaternion();
  const z=new T.Vector3(0,0,1);
  let last=0;
  return {
    pack(stove:number,trays:number) {
      grill.position.copy(stoveStart);grill.position.z-=stove*.52;
      prep.position.y=-trays*.53;prep.position.x=trays*.45;
    },
    update(state:ReturnType<typeof sampleRiceTrading>, time:number, distance:number, wind:number, night:number, working:boolean, held?:T.Vector3){
      uniforms.time.value=time;
      const {work}=state;
      const hand=working&&work?grillGrip(work):undefined;
      const toolDelta=held&&hand?held.clone().sub(hand.grip):undefined;
      uniforms.amount.value=state.heat*limit(.17+state.activity*.23+(hand?.clamped?.16:0));
      uniforms.wind.value=wind;
      uniforms.night.value=night;
      plume.visible=distance<15&&uniforms.amount.value>.06;
      for(const m of ember) {
        m.emissive.setHex(0x95351a);
        m.emissiveIntensity=state.heat*(.4+.08*Math.sin(time*3.9));
      }
      if(distance>=15&&time-last<.2)return;
      last=time;
      for(const [i,obj] of roots.entries()){
        const item=state.cuts[i];
        const current=hand&&work?.slot===i?hand:undefined;
        obj.visible=!!item&&item.location!=='sold';
        if(!item||!obj.visible)continue;
        obj.position.copy(current?.clamped ? current.contact : item.location==='raw'?raw(i):item.location==='cooked'?done(i):cutSites[i]);
        if(current?.clamped&&toolDelta)obj.position.addScaledVector(toolDelta,smooth((work!.progress-.29)/.07)*(1-smooth((work!.progress-.72)/.08)));
        obj.quaternion.copy(q.setFromAxisAngle(z,current?.clamped?current.turned:item.turned?Math.PI:0));
        const shrink=1-(item.a+item.b)*.032;
        obj.scale.set(shrink,1,shrink);
        for(const m of materials[i])m.cook.set(item.a,item.b);
      }
      serviceTongs.visible=state.phase!=='closed'&&state.phase!=='packing';
      if(hand&&held&&hand.lift>0){
        // The handle and palm share the same offset in every orientation.
        // Smooth residual IK error back to the physical rest at both ends.
        serviceTongs.position.copy(hand.grip).lerp(held,hand.lift)
          .sub(TOOL_FORWARD.clone().multiplyScalar(HANDLE_OFFSET).applyQuaternion(hand.toolRotation));
        serviceTongs.quaternion.copy(hand.toolRotation);
        serviceTongs.children.forEach((part,i)=>part.rotation.y=(i===0?-1:1)*(hand.clamped?.006:.11));
      } else {
        serviceTongs.position.copy(TONGS_REST);
        serviceTongs.quaternion.copy(TONGS_REST_ROTATION);
        serviceTongs.children.forEach((part,i)=>part.rotation.y=(i===0?-1:1)*.11);
      }
    }
  };
}
function drawTrays(root:T.Group) {
  // Separate operator-side stainless holders. Both sit on the folded
  // side flange hooked to the stove, clear of the metal grate itself.
  const shelf=new T.Mesh(new T.BoxGeometry(.445,.014,.138),
    new T.MeshStandardMaterial({color:0x77726a,metalness:.70,roughness:.51}));
  shelf.position.set(-1.067,.775,-.263);shelf.castShadow=true;shelf.receiveShadow=true;
  root.add(shelf);
  for(const x of [-1.20,-.925]){
    const hook=new T.Mesh(new T.BoxGeometry(.027,.061,.076),shelf.material);
    hook.position.set(x,.754,-.217);
    hook.rotation.x=-.23;
    root.add(hook);
  }
  tray(root,-.945,-.275,.167,.103,false);
  tray(root,-1.189,-.275,.17,.103,true);
}
