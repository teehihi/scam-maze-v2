import { featureCampaign } from './campaignArtwork';
import { Atelier, axis, brass, light, locate, nickel, steel } from './atelier';
import { point, sides } from './geometry';
import { ATRIUM, ROOF } from './plan';
import type { Mill } from './studio';

/** Plantec's suspended screens have unequal drops and many short reflecting
 * faces. Slight rotations catch different parts of the opposite gallery. */
export function suspendedDisplay(a:Atelier,mill:Mill){
  const b=sides(ATRIUM)[2];
  const groups=[
    [-11.4,6,6.13],[-8,4,11.85],[-5.79,3,15.8],[-2.95,5,6.51],
    [.65,2,9.71],[3.1,4,12.35],[6.65,6,6.6],[9.79,2,15.52],[11.54,3,6.38],
  ];
  const head=26.38;
  for(const [u,cols,foot] of groups){
    const length=head-foot,rows=Math.ceil(length/1.27),step=length/rows;
    a.block(b,u,head,.52,cols*.302,.116,.38,steel(0x63615f));
    for(let i=0;i<cols;i++){
      const x=u+(i-(cols-1)/2)*.298;
      const [px,pz]=point(b,x,.523);
      a.tube([px,head+.04,pz],[px,ROOF-.28,pz],.011,nickel,5);
      const facing=Math.atan2(-b.dz,b.dx)+.19*Math.sin(i*1.76+u*3.5);
      const fin=axis(px,pz,facing);
      a.block(fin,0,head-length/2,0,.292,length,.107,steel(0x3c3835,.32));
      for(let j=0;j<rows;j++){
        const mat=[0xe1e2e6,0xc4a276,0x7b7c84,0xafa18e,0xeadcbd,0xc2c4c8][(i*7+j*5+Math.trunc(Math.abs(u)*5))%6];
        const y=head-(j+.5)*step,finish=steel(mat,.15+.07*((i+j)%3));
        a.face(fin,0,y,.059,.28,step-.029,finish,undefined,true);
        a.face(fin,0,y,-.059,.28,step-.029,finish);
      }
      a.block(fin,-.127,head-length/2,.064,.021,length,.035,nickel);
    }
  }
  for(const [x,z,yaw,design] of [[-16.6,23.5,-1.4,1],[4.1,19.3,1.46,0]]){
    const flag=axis(x,z,yaw),w=3.05,top=24.25,bottom=9.22;
    for(const s of [-1,1]){
      a.tube(locate(flag,s*w*.45,top,0),locate(flag,s*w*.45,ROOF-.2,0),.009,0x48423b,6);
      a.block(flag,0,s<0?top:bottom,0,w+.15,.076,.11,steel(0x6e6c66));
      mill.print.poster(a,flag,0,(top+bottom)/2,s*.025,w,top-bottom,design,s>0,false,design === 1 ? featureCampaign('L1-04', 'watch') : featureCampaign('L1-41', 'cosmetics'));
    }
  }
  // Folded wire forms inspired by the temporary opening installation.
  for(let i=0;i<19;i++){
    const theta=i*2.39,r=1.6+(i*13%9)*.51;
    const x=-6.4+Math.cos(theta)*r,y=15.5+Math.sin(1.78*i)*4.24,z=20+Math.sin(theta)*r*.9;
    a.tube([x,y,z],[x,ROOF-.25,z],.004,nickel,4);
    const pivot=axis(x,z,theta),scale=.45+.42*Math.sin(i*.952)**2;
    for(const s of [-1,1])for(const end of [-1,1]){
      const wire=(t:number)=>{
        const w=.5*(1-Math.cos(t))*(end>0?.9:.53),v=(.13+.215*Math.sin(t))*end;
        return locate(pivot,w*scale*s,y+(.45*w+.21*v)*scale,v*scale);
      };
      for(let j=0;j<12;j++)a.tube(wire(j*Math.PI/6),wire((j+1)*Math.PI/6),.015,j%2?brass:light(0xffb52a,.84),4,.015,false);
    }
  }
}
