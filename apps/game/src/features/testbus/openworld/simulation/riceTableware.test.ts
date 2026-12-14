// @vitest-environment node
import { expect,it } from 'vitest';
import {Box3,Mesh,Raycaster,Vector3} from 'three';
import {perforatedCaddy,riceTableware} from './riceTableware';
import {disposeScene} from './scene-kit';

it('uses open real holes, a rolled rim and actual utensils',()=>{
  const cup=perforatedCaddy();
  cup.updateMatrixWorld(true);
  const nearWall=(angle:number)=>{
    const direction=new Vector3(Math.sin(angle),0,Math.cos(angle));
    const eye=direction.clone().multiplyScalar(.058);eye.y=.008+.0166*.5;
    return new Raycaster(eye,direction.negate(),.001,.016).intersectObject(cup,true);
  };
  expect(nearWall(Math.PI*2*.50/18)).toHaveLength(0);
  expect(nearWall(Math.PI*2*.95/18).length).toBeGreaterThan(0);
  expect(new Box3().setFromObject(cup).max.y).toBeGreaterThan(.19);
  disposeScene(cup);
});
it('bundles static props by material and keeps them within the existing table',()=>{
  const group=riceTableware(.734);
  let meshes=0;
  group.traverse(node=>{if(node instanceof Mesh)meshes++;});
  const box=new Box3().setFromObject(group);
  expect(meshes).toBeLessThan(31);
  expect(box.min.y).toBeGreaterThan(.73);
  expect(box.max.x).toBeLessThan(.30);
  expect(box.min.x).toBeGreaterThan(-.35);
  disposeScene(group);
});
