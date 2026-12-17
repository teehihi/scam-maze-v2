import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { difference } from 'polygon-clipping';
import { Atelier, axis, Finish, GALLERY_LAYER, discardBatch, type Studio } from './atelier';
import { area, includes } from './geometry';
import { ATRIUM, GROUND, LEVELS, ORIGIN_X, ORIGIN_Z, PODIUM, STREET, TERRACE, cuts } from './plan';
import { balustrade, ceiling, ceilingCuts, columns, roofLantern, roofRuns, slab } from './structure';

function geometry(a:Atelier){
  const mat=new T.ShaderMaterial();
  const studio:Studio={solid:mat,clear:mat,shadow:mat};
  const parent=new T.Group();
  const group=a.emit(parent,studio,'measurement');
  const meshes=group.children as T.Mesh[];
  return {meshes,dispose(){discardBatch(group);mat.dispose();expect(parent.children).toHaveLength(0);}};
}

describe('constructed surfaces',()=>{
  it.each(LEVELS)('keeps $label lighting soffits out of all vertical openings',d=>{
    const a=new Atelier();
    ceiling(a,d);
    const cut=ceilingCuts(d),outside=d===GROUND?PODIUM:d.outline;
    const holes=d.index===5?[TERRACE,...cut]:cut;
    const expected=difference([outside],...holes.map(h=>[h])).flat().reduce((s,r)=>s+area(r),0);
    const batch=geometry(a),g=batch.meshes[0].geometry;
    const p=g.getAttribute('position'),indices=g.getIndex()!.array;
    let sum=0;
    for(let i=0;i<indices.length;i+=3){
      const corners=Array.from(indices.slice(i,i+3),n=>new T.Vector3().fromBufferAttribute(p,n));
      const f=new T.Triangle(...corners);
      const mid=f.getMidpoint(new T.Vector3());
      expect(holes.some(r=>includes(r,mid.x,mid.z))).toBe(false);
      sum+=f.getArea();
    }
    expect(sum).toBeCloseTo(expected,2);
    expect(cut.includes(ATRIUM)).toBe(d.index>=STREET);
    batch.dispose();
  });
  it('changes only the finish codes on atrium rails and keeps the glass batch intact',()=>{
    const run=axis(2.1,-3.6,.63,4.18);
    const sample=(atrium:boolean)=>{
      const a=new Atelier();
      balustrade(a,run,LEVELS[6].y,atrium);
      return geometry(a);
    };
    const plain=sample(false),satin=sample(true);
    try {
      expect(satin.meshes.map(m=>m.name)).toEqual(['measurement-solid','measurement-clear']);
      expect(plain.meshes.map(m=>m.name)).toEqual(satin.meshes.map(m=>m.name));
      for(const [i,m] of satin.meshes.entries()){
        const a=plain.meshes[i].geometry,b=m.geometry;
        for(const key of ['position','normal','uv','tint']){
          expect(b.getAttribute(key).array,key).toEqual(a.getAttribute(key).array);
        }
        expect(b.getIndex()!.array).toEqual(a.getIndex()!.array);
        const before=a.getAttribute('traits').array,after=b.getAttribute('traits').array;
        const finishes=(arr:ArrayLike<number>)=>new Set(Array.from(arr).filter((_,j)=>j%4===0));
        expect(finishes(before)).toEqual(new Set(i?[Finish.glass]:[Finish.steel]));
        expect(finishes(after)).toEqual(new Set(i?[Finish.railGlass]:[Finish.brushedRail,Finish.brushedBand]));
        const values=(arr:ArrayLike<number>)=>Array.from(arr).filter((_,j)=>j%4!==0);
        expect(values(after)).toEqual(values(before));
      }
    } finally {
      plain.dispose();
      satin.dispose();
    }
  });
  it('emits finite building buffers with both public and internal camera masks',()=>{
    for(const d of LEVELS){
      const a=new Atelier();
      slab(a,d);columns(a,d);
      if(d.index===6)roofLantern(a);
      const batch=geometry(a);
      for(const m of batch.meshes){
        expect(m.layers.isEnabled(GALLERY_LAYER)&&m.layers.isEnabled(0)).toBe(true);
        expect(Number.isFinite(m.geometry.boundingSphere?.radius)).toBe(true);
        const attrs=m.geometry.attributes;
        expect(Object.values(attrs).every(v=>v.count===attrs.position.count)).toBe(true);
        expect(m.geometry.index!.array.every(i=>i<attrs.position.count)).toBe(true);
      }
      batch.dispose();
    }
    const net=LEVELS.map(d=>area(d.outline)-cuts(d).reduce((s,r)=>s+area(r),0));
    console.info('Floor plates after openings',net,net.reduce((n,v)=>n+v,0));
  });
  it('covers the roof, preserves public pavement and leaves the roof garden exposed',()=>{
    const r=roofRuns(ORIGIN_X,ORIGIN_Z);
    function height(x:number,z:number){
      return Math.max(0,...r.filter(c=>x+ORIGIN_X>=c.x0&&x+ORIGIN_X<c.x1&&z+ORIGIN_Z>=c.z0&&z+ORIGIN_Z<c.z1).map(c=>c.roofY));
    }
    expect(height(-10,16)).toBeGreaterThan(28);
    expect(height(-71,25)).toBeLessThan(LEVELS[5].y);
    expect(height(-82,-24)).toBe(0);
  });
});
