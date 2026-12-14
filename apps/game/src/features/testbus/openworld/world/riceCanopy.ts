import * as T from 'three';
import { smooth } from '../simulation/riceTrading';
const span=1.04, crown=2.68, fall=.46;
export const riceCanopyOrigin = {x:.40,z:-.37} as const;
const origin=new T.Vector3(riceCanopyOrigin.x,0,riceCanopyOrigin.z);
const up=new T.Vector3(0,1,0), axis=new T.Vector3(), mark=new T.Vector3();
const palette=[0x694141,0x824b46,0x79443e,0x8f534c,0x79433b,0x884842,0x75413c,0x81504b];
function panel(rows:number,cols:number){
  const g=new T.BufferGeometry();
  const verts=new Float32Array((rows+1)*(cols+1)*3), ij:number[]=[], uv:number[]=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
    uv.push(c/cols,r/rows);
    if(r<rows&&c<cols){const i=r*(cols+1)+c;ij.push(i,i+1,i+cols+2,i,i+cols+2,i+cols+1);}
  }
  g.setIndex(ij);
  g.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return g;
}
function shaft(radius:number,material:T.Material){
  return new T.Mesh(new T.CylinderGeometry(radius,radius,1,7),material);
}
function join(mesh:T.Mesh,a:T.Vector3,b:T.Vector3){
  mesh.position.copy(a).lerp(b,.5);
  axis.copy(b).sub(a);
  mesh.scale.y=axis.length();
  mesh.quaternion.setFromUnitVectors(up,axis.normalize());
}
function cloth(color:number,tarp=false){
  const base=new T.MeshStandardMaterial({color,roughness:.8,side:T.DoubleSide});
  base.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vHanhCloth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHanhCloth=position;');
    s.fragmentShader='varying vec3 vHanhCloth;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float weave=sin(vHanhCloth.x*1800.)*sin((vHanhCloth.y+vHanhCloth.z)*1550.);
      float weather=sin(vHanhCloth.x*35.+vHanhCloth.y*43.)*sin(vHanhCloth.z*29.-vHanhCloth.y*31.);
      float dirt=smoothstep(.5,.99,weather)*.13;
      diffuseColor.rgb*=.96+weave*.065-dirt;`);
  };
  base.customProgramCacheKey=()=>tarp?'rice-tarp':'rice-fabric';
  return base;
}
export function mountRiceCanopy(root:T.Group){
  const seamMat=new T.MeshStandardMaterial({color:0xa48475,roughness:.82});
  const umbrella=new T.Group();umbrella.position.copy(origin);umbrella.name='Hanh vendor octagonal umbrella';
  root.add(umbrella);
  const alloy=new T.MeshStandardMaterial({color:0x7e817f,metalness:.62,roughness:.58});
  const pole=shaft(.021,alloy);
  pole.position.y=crown/2;pole.scale.y=crown;pole.castShadow=true;umbrella.add(pole);
  const foot=new T.Mesh(new T.CylinderGeometry(.122,.157,.086,10),new T.MeshStandardMaterial({color:0x55504d,roughness:.91}));
  foot.position.y=.043;foot.castShadow=true;umbrella.add(foot);
  const runner=shaft(.041,alloy);runner.scale.y=.092;umbrella.add(runner);
  // Reachable external draw cord; the pole is behind the cabinet, not
  // through the cooker or front glass. The collar still has a visible travel.
  const cord=shaft(.0026,new T.MeshStandardMaterial({color:0x6e594b,roughness:.92}));
  umbrella.add(cord);
  const gores=palette.map(color=>{
    const m=new T.Mesh(panel(9,10),cloth(color));
    m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;umbrella.add(m);
    return m;
  });
  const ribs=palette.map(()=>{
    const frame=[shaft(.005,alloy),shaft(.004,alloy),shaft(.003,seamMat)];
    umbrella.add(...frame);return frame;
  });
  const drape=new T.Group();drape.name='Hanh fitted cart cover';
  const panels=Array.from({length:4},()=>new T.Mesh(panel(9,14),cloth(0x587066,true)));
  const cap=new T.Mesh(panel(8,12),cloth(0x67766c,true));
  drape.add(...panels,cap);
  drape.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  root.add(drape);
  const ragGeo=panel(4,8);
  const clothPos=ragGeo.getAttribute('position') as T.BufferAttribute;
  for(let r=0;r<=4;r++)for(let c=0;c<=8;c++){
    const x=c/8-.5,z=r/4-.5;
    clothPos.setXYZ(r*9+c,x*.125,.006*Math.cos(c*2.3+r*.63)+.012*Math.abs(x),z*.083);
  }
  ragGeo.computeVertexNormals();
  const rag=new T.Mesh(ragGeo,cloth(0x8d8172));
  rag.name='used cotton counter rag';rag.visible=false;rag.castShadow=true;
  root.add(rag);
  let last=-1,lastTarp=-1,lastOpen=-1;
  const tip=(i:number,r:number,y:number)=>new T.Vector3(Math.cos(i*Math.PI/4)*r,y,Math.sin(i*Math.PI/4)*r);
  const topRear=-.097,topFront=.223,left=-.805,right=.811;
  const tarpFront=(covered:number)=>topFront-.10*(1-smooth(covered*7));
  const dimensions=(y:number,covered:number)=>{
    const rear=topRear-.253*smooth((1.29-y)/.44);
    const front=Math.min(topFront+.128*smooth((1.50-y)/.65),tarpFront(covered)+Math.max(0,1.5-y)*.59);
    return [[left,rear],[right,rear],[right,front],[left,front]];
  };
  return {
    tarpGrip(covered:number,park:number){
      const f=smooth(covered);
      // Hạnh draws the top towards her, then lets the weighted hem settle
      // after letting go. Grip denotes the centre of the two hand targets.
      const y=1.504-Math.min(.33,f*1.34);
      return new T.Vector3(0,y,dimensions(y,covered)[2][1]-.56*park);
    },
    wipe(point?:T.Vector3){
      rag.visible=!!point;
      if(point)rag.position.copy(point);
    },
    update(open:number,covered:number,time:number,wind:number,park=0){
      drape.position.z=-.56*park;
      const o=smooth(open),radius=.085+o*(span-.085);
      const end=crown-(fall*o+(1-o)*1.08);
      const hub=crown-(.72+(1-o)*.49);
      // Treat geometry deformation as an LOD: below this delta update only
      // the subtly moving cloth at a tenth of a second.
      const tick=Math.floor(time*10);
      if(tick!==last||o!==lastOpen){
        lastOpen=o;
        last=tick;
        runner.position.y=hub;
        join(cord,new T.Vector3(.04,crown-.12,-.034),new T.Vector3(.04,1.40+.27*o,-.034));
        for(const [i,m] of gores.entries()){
          const p=m.geometry.getAttribute('position') as T.BufferAttribute;
          const a=tip(i,radius,end),b=tip(i+1,radius,end);
          for(let r=0;r<=9;r++)for(let c=0;c<=10;c++){
            const u=c/10,h=Math.min(1,r/8),hem=r===9?1:0;
            mark.copy(a).lerp(b,u);
            const bowed=Math.sin(Math.PI*u);
            const folds=(1-o)*bowed*(.021+.012*Math.sin(u*13.));
            const flutter=wind*.017*bowed*h*h*Math.sin(time*4.1+i*.65+h*5+u*3);
            const y=crown+(end-crown)*h**.84-(o*.033+folds)*bowed*h+flutter-hem*.095;
            p.setXYZ(r*11+c,mark.x*h*(1-.11*hem)+folds*h*Math.cos(i*Math.PI/4),y,
              mark.z*h*(1-.11*hem)+folds*h*Math.sin(i*Math.PI/4));
          }
          p.needsUpdate=true;m.geometry.computeVertexNormals();
          const top=new T.Vector3(0,crown,0);
          join(ribs[i][0],top,a);
          join(ribs[i][1],new T.Vector3(0,hub,0),top.clone().lerp(a,.58));
          join(ribs[i][2],top.clone().lerp(a,.12).add(new T.Vector3(0,.012,0)),a.clone().add(new T.Vector3(0,.008,0)));
        }
      }
      drape.visible=covered>.005;
      if(covered!==lastTarp&&drape.visible){
        lastTarp=covered;
        const f=smooth(covered);
        for(const [i,m] of panels.entries()){
          const p=m.geometry.getAttribute('position') as T.BufferAttribute;
          for(let r=0;r<=9;r++)for(let c=0;c<=14;c++){
            const u=c/14,h=r/9;
            const folds=Math.sin(i*2.47+c*.82+r*.37)*.54+Math.sin(c*1.61-r*.51+i)*.35;
            const gather=Math.sin(Math.PI*u)**.34;
            const rip=gather*h*(.029+.056*folds)*(.45+.55*f);
            const hem=Math.pow(h,7)*f*(.043*Math.sin(c*.29+i)+.023*Math.sin(c*1.11-i));
            const y=1.504-h*f*1.34+hem;
            const bd=dimensions(y,covered),[x,z]=bd[i],[xx,zz]=bd[(i+1)%4];
            p.setXYZ(r*15+c,x+(xx-x)*u+(i%2?rip*(i===1?1:-1):0),y,
              z+(zz-z)*u+(i%2?0:rip*(i===2?1:-1)));
          }
          p.needsUpdate=true;m.geometry.computeVertexNormals();
        }
        const p=cap.geometry.getAttribute('position') as T.BufferAttribute;
        for(let r=0;r<=8;r++)for(let c=0;c<=12;c++){
          const u=r/8,w=c/12;
          p.setXYZ(r*13+c,left+(right-left)*u,1.505+Math.sin(w*Math.PI)*Math.sin(u*Math.PI)*(.016+.006*Math.sin(u*12+w*5)),topRear+(tarpFront(covered)-topRear)*w);
        }
        p.needsUpdate=true;cap.geometry.computeVertexNormals();
      }
      const base=root.localToWorld(new T.Vector3(origin.x,0,origin.z));
      return {x:base.x,z:base.z,radius:o>.28?radius:0,y:base.y+end-.095,rise:crown-end+.095};
    }
  };
}
