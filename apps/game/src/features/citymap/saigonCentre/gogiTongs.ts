import { axis, Finish, paint, type Atelier, type UV, type V3 } from './atelier';

// Generic Korean tabletop tongs, not a verified GoGi vendor.
// Logoscraft Korean 240 mm bulgogi tongs / 245 mm Sense, 1 mm formed sheet:
// https://logoscraft.com/product.php?num=3
// Hi-sense continuous spring, pressed channels and opposing serrated jaws:
// https://edenrestaurantsupply.com/collections/kitchen-supplies/products/hi-btm
const steel = paint(0xbcc1c2, Finish.gogiCutlery, .323, .91);
const local = axis(0, 0);
type Point = readonly [x:number, y:number, z:number, halfWidth:number, flange:number];
const tip = .2435, back = .012, radius = .01;

function arms(side: number): Point[] {
  const rows: Point[] = [
    [side*.010, 0, back, .00615, .00115],
    [side*.0104, 0, .023, .0063, .00125],
    [side*.0128, .0007, .045, .0066, .00197],
    [side*.0157, .0018, .07, .00645, .00234],
    [side*.0176, .00245, .099, .00618, .00247],
    [side*.0175, .00262, .126, .00555, .00208],
    [side*.0164, .00224, .153, .00468, .00162],
    [side*.01435, .00134, .174, .00442, .00117],
    [side*.0115, .00038, .191, .00417, .00068],
    [side*.0086, -.00113, .2035, .00409, .00037],
  ];
  // Shallow opposed teeth cut into the working ends. A small resting
  // spring gap remains, so one side doesn't intersect the other.
  for(let j=0;j<=16;j++){
    const z=.205+j*.0023, t=j/16;
    const notch=(j%2===0?.00108:.00009)*(.66+.34*Math.sin(t*Math.PI));
    rows.push([side*(.0093-.00281*t-notch),-.0015-.00422*t,z,.00405-.0011*t,.00031]);
  }
  rows.push([side*.0055,-.00592,tip-.00065,.00221,.00024],
    [side*.0054,-.00605,tip,.00133,.00013]);
  return rows;
}
const section = [
  [-1,0],[-.965,1],[-.88,1],[-.67,1],[-.34,1],[0,1],
  [.34,1],[.67,1],[.88,1],[.965,1],[1,0],
  [.965,-1],[.88,-1],[.67,-1],[.34,-1],[0,-1],[-.34,-1],[-.67,-1],[-.88,-1],[-.965,-1],
] as const;
const sub=(a:V3,b:V3): V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
function cross(a:V3,b:V3): V3 {
  const n:V3=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const m=Math.hypot(...n)||1;
  return [n[0]/m,n[1]/m,n[2]/m];
}

export function gogiTongs(a: Atelier) {
  // Spring and arms are one uninterrupted swept steel ribbon. Formed
  // channels stiffen the outer sections; the shallow curve seats flat.
  const path: Point[]=arms(-1).reverse();
  for(let j=1;j<24;j++){
    const t=Math.PI*(1+j/24);
    path.push([radius*Math.cos(t),0,back+radius*Math.sin(t),.00615,.00115]);
  }
  path.push(...arms(1));
  const sides=section.length, roll=-.56, c=Math.cos(roll),s=Math.sin(roll);
  function vertex(i:number,j:number): V3 {
    const [x,y,z,w,flange]=path[i];
    const pre=path[Math.max(0,i-1)],post=path[Math.min(path.length-1,i+1)];
    const dx=post[0]-pre[0],dz=post[2]-pre[2],length=Math.hypot(dx,dz)||1;
    const [edge,side]=section[(j+sides)%sides];
    const bulge=flange*Math.pow(Math.abs(edge),2.15)+side*.00049;
    const u=x+dz/length*bulge,v=y+edge*w;
    return [c*u-s*v,s*u+c*v,z-dx/length*bulge];
  }
  const positions=path.flatMap((_,i)=>Array.from({length:sides+1},(_,j)=>vertex(i,j)));
  const springY=Math.min(...positions.filter(p=>p[2]<.012).map(p=>p[1]));
  const jawY=Math.min(...positions.filter(p=>p[2]>.228).map(p=>p[1]));
  const pitch=(springY-jawY)/.229;
  // Balanced on a long edge: supported near the lower working tip and the
  // back spring. Keep an air gap where the opposing arm really rises.
  const lift=(z:number)=>pitch*(z-.012)+.0043*Math.sin(Math.PI*Math.max(0,Math.min(1,(z-.012)/.23)));
  const drop=.00048-Math.min(...positions.map(p=>p[1]+lift(p[2])));
  const normals:V3[]=[], chart:UV[]=[], indices:number[]=[];
  let distance=0;
  for(let i=0;i<path.length;i++){
    if(i)distance+=Math.hypot(path[i][0]-path[i-1][0],path[i][2]-path[i-1][2]);
    for(let j=0;j<=sides;j++){
      const row=i*(sides+1)+j;
      positions[row][1]+=drop+lift(positions[row][2]);
      normals.push(cross(sub(vertex(i,j+1),vertex(i,j-1)),
        sub(vertex(Math.min(i+1,path.length-1),j),vertex(Math.max(0,i-1),j))));
      chart.push([j/sides,distance/.2415]);
      if(i && j<sides)indices.push(row-sides-1,row+1,row,row-sides-1,row-sides,row+1);
    }
  }
  for (const [i,dir] of [[0,-1],[path.length-1,1]]) {
    const ring=i*(sides+1), cap=positions.length;
    for(let j=0;j<sides;j++){
      positions.push(positions[ring+j]);normals.push([0,0,1]);chart.push([j/sides,.98]);
    }
    for(let j=1;j<sides-1;j++)
      indices.push(...(dir>0?[cap,cap+j+1,cap+j]:[cap,cap+j,cap+j+1]));
  }
  a.retailMesh(positions,normals,indices,steel,[0,0,0],0,chart);
  a.shade(local,.002,-.00865,.115,.041,.245,.25);
  a.shade(local,.011,-.0085,.139,.022,.167,.239);
  a.shade(local,.002,-.00836,.022,.024,.043,.29);
  a.shade(local,.007,-.00832,.228,.016,.032,.34);
}
