import * as T from 'three';
import {expect,it} from 'vitest';
import {alexReflectionZone,makeDraftStreetFinish,isAlexDraftStreetFrontage,isDraftFacadeGlass,sampleDraftStreetReflection} from './draftStreetFinish';
import type {CityBuilding} from './cityGen';
it('restricts reflection to declared glazing and the edited row',()=>{
 for(const name of ['Tinted glazing','Deep petroleum blue insulated glazing','Clear balcony safety panels','Shop glass']) expect(isDraftFacadeGlass(name)).toBe(true);
 for(const name of ['Exterior / limestone and concrete','Aluminium, wood and glazing / packed atlas','Saigon: painted steel, plaster and galvanized roof']) expect(isDraftFacadeGlass(name)).toBe(false);
 expect(isAlexDraftStreetFrontage(11,-16)).toBe(true);
 expect(isAlexDraftStreetFrontage(22,-16)).toBe(false);
 expect(isAlexDraftStreetFrontage(11,-75)).toBe(false);
});
it('draws a silhouette only when the building is opposite the row',()=>{
 const shape={x0:-21,x1:-15,z0:-34,z1:-20,heightM:12} as CityBuilding;
 const open=sampleDraftStreetReflection([],[],32,16);
 const withShape=sampleDraftStreetReflection([shape],[],32,16);
 expect(withShape.length).toBe(32*16*4);
 expect(withShape).not.toEqual(open);
 expect(sampleDraftStreetReflection([{...shape,x0:12,x1:20}],[],32,16)).toEqual(open);
 for(let i=3;i<withShape.length;i+=4)expect(withShape[i]).toBe(255);
});

it('reuses a probe within each group and rotates the source of building silhouettes by position',()=>{
 expect([-64,-52,-24,-13,4,NaN].map(alexReflectionZone)).toEqual([-54,-54,-27,-4,-4,-27]);
 const building={x0:-24,x1:-17,z0:-66,z1:-50,heightM:13} as CityBuilding;
 const finish=makeDraftStreetFinish([building],[],()=>0);
 const geometry=new T.BoxGeometry();
 const source=new T.MeshStandardMaterial({name:'Shop glass'});
 const zone=(z:number)=>{
  const mesh=new T.Mesh(geometry,source); finish.apply(mesh,0,z); return mesh.material.envMap as T.DataTexture;
 };
 const north=zone(-50), same=zone(-60), south=zone(2);
 expect(north).toBe(same);
 expect(north).not.toBe(south);
 expect(north.image.data).not.toEqual(south.image.data);
 expect(source.envMap).toBeNull();
 finish.dispose();geometry.dispose();source.dispose();
});

it('connects and detaches street shadows for both live and delayed facades, preserving the section shader',()=>{
 const finish=makeDraftStreetFinish([],[],()=>0);
 const geometry=new T.BoxGeometry();
 const plaster=new T.MeshStandardMaterial({name:'mineral render'});
 const glass=new T.MeshStandardMaterial({transparent:true,name:'Shop glass'});
 const early=new T.Mesh(geometry,plaster);
 const late=new T.Mesh(geometry,[plaster,glass]);
 const connected=new Set<T.Material>();
 let releases=0;
 const street={receiveFacade:(m:T.Material,surveyed=true)=>{
  expect(surveyed).toBe(false);
  expect(connected.has(m)).toBe(false);
  connected.add(m);
  return ()=>{connected.delete(m);releases++;};
 }};
 finish.apply(early,0);
 finish.bindStreet(street);
 finish.bindStreet(street);
 expect(connected.size).toBe(1);
 expect(connected.has(early.material)).toBe(true);
 finish.apply(late,0);
 expect(connected.has(late.material[0])).toBe(true);
 expect(connected.has(late.material[1])).toBe(false);
 expect(releases).toBe(0);
 finish.bindStreet(undefined);
 expect(releases).toBe(2);
 expect(connected.size).toBe(0);
 finish.bindStreet(street);
 expect(connected.size).toBe(2);
 finish.dispose();
 expect(releases).toBe(4);
 expect(connected.size).toBe(0);
 geometry.dispose();
 plaster.dispose();
 glass.dispose();
});
