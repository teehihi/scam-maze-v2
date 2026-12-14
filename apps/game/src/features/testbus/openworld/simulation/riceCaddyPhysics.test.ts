// @vitest-environment node
import {beforeAll,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fitRouteProp} from '../world/saigonRouteProps';
import {riceCounterSite} from '../../../chapter1/room/riceCounterSite';
import {setLunchTable} from './riceTable';
import {Box3,Group,Vector3} from 'three';
import {perforatedCaddy} from './riceTableware';
import {makeCaddyPhysics,readyCaddyPhysics} from './riceCaddyPhysics';
import {disposeScene} from './scene-kit';

beforeAll(async()=>{await readyCaddyPhysics();},20000);
function load(history:string[]=[]){
  const props=new Group(),cup=perforatedCaddy();cup.position.set(.168,.734,-.312);props.add(cup);
  props.updateMatrixWorld(true);
  const sim=makeCaddyPhysics(props,cup,kind=>history.push(kind));
  const before=sim.stats();
  for(let i=0;i<32&&!sim.warm(32);i++){}
  expect(sim.stats().calls).toBeGreaterThan(before.calls);
  return {props,cup,sim,dispose(){sim.dispose();disposeScene(props);}};
}
function step(sim:ReturnType<typeof makeCaddyPhysics>,n=260){
  for(let i=0;i<n;i++)sim.tick(1/60);
}
it('settles separate bodies, reacts to a small bump and costs no physics steps at sleep',()=>{
  const history:string[]=[], p=load(history);
  try{
    const {sim}=p;
    const initial=sim.bodies.map(o=>o.mesh.position.clone());
    expect(sim.stats().bodies).toBe(14);
    expect(sim.stats().sleeping).toBe(14);
    expect(sim.bodies.slice(1).every(o=>new Box3().setFromObject(o.mesh,true).min.y>.729)).toBe(true);
    step(sim,60);expect(sim.stats().calls).toBeLessThan(1100);
    const idle=sim.stats().calls;step(sim,120);
    expect(sim.stats().calls).toBe(idle);
    sim.nudge(new Vector3(0,0,1),'brush');
    let motion=0;
    for(let i=0;i<120;i++){
      sim.tick(1/60);
      motion=Math.max(motion,...sim.bodies.slice(1).map((o,j)=>o.mesh.position.distanceTo(initial[j+1])));
    }
    expect(motion).toBeGreaterThan(.003);
    step(sim,300);
    expect(sim.stats().sleeping).toBe(14);
    expect(history.length).toBeGreaterThan(0);
  }finally{p.dispose();}
});
it('tips and releases separate utensils under gravity, then rests without sinking below the street',()=>{
  const p=load();
  try{
    const {sim,props}=p, aim=new Vector3(.96,0,-.28);
    sim.nudge(aim,'push');
    let tip=0;
    let low=0;
    for(let i=0;i<360;i++){
      sim.tick(1/60);
      tip=Math.max(tip,new Vector3(0,1,0).applyQuaternion(p.cup.quaternion).angleTo(new Vector3(0,1,0)));
      low=Math.min(low,...sim.bodies.slice(1).map(o=>sim.position(o.body).y));
    }
    expect(tip).toBeGreaterThan(Math.PI*.38);
    expect(low).toBeLessThan(-.45);
    expect(sim.stats().sleeping).toBe(14);
    for(const {mesh} of sim.bodies)expect(new Box3().setFromObject(mesh,true).min.y).toBeGreaterThan(-.007);
    const fallen=sim.position(sim.holder).y;
    if(fallen<-.3){
      sim.nudge(aim,'push');
      step(sim,8);
      expect(sim.position(sim.holder).y).toBeLessThan(-.24);
    }
    expect(new Set(props.children.filter(x=>/^caddy-/.test(x.name))).size).toBe(13);
  }finally{p.dispose();}
});

it('settles at the fitted real table and stools after the production spill direction',async()=>{
  const bytes=readFileSync('public/assets/saigon/local-props/lunch-table.glb');
  const end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString('utf8',20,end));
  json.materials=json.materials.map(({name}:{name:string})=>({name}));
  bytes.fill(32,20,end);Buffer.from(JSON.stringify(json)).copy(bytes,20);
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer,'');
  const top=fitRouteProp(scene,riceCounterSite)!;
  setLunchTable(top,riceCounterSite);
  const props=new Group(),cup=perforatedCaddy();
  props.position.set(riceCounterSite.x,riceCounterSite.y,riceCounterSite.z);
  props.add(cup);cup.position.set(.168,.734,-.312);
  const sim=makeCaddyPhysics(props,cup,undefined,top);
  try{
    for(let i=0;i<32&&!sim.warm(32);i++){}
    sim.nudge(new Vector3(.96,0,-.28),'push');
    step(sim,510);
    expect(sim.stats().sleeping).toBe(14);
    expect(sim.bodies.slice(1).some(o=>sim.position(o.body).y<-.31)).toBe(true);
    for(const {mesh} of sim.bodies)expect(new Box3().setFromObject(mesh,true).min.y).toBeGreaterThan(riceCounterSite.y-.007);
  }finally{sim.dispose();disposeScene(props);disposeScene(top);}
});

it('hands over each dirty body and reinstates the clean sleeping group, without nested duplicates',()=>{
  const p=load();
  try{
    const {sim,props}=p;
    sim.nudge(new Vector3(.96,0,-.28),'push');
    step(sim,510);
    const dirty=sim.dirtySet();
    expect(dirty.length).toBeGreaterThan(2);
    for(const object of dirty){expect(sim.pickup(object)).toBe(true);expect(sim.pickup(object)).toBe(false);object.visible=false;}
    expect(sim.dirtySet()).toHaveLength(0);
    sim.returnStock(new Vector3(.71,.95,-.9));
    expect(p.cup.position.distanceTo(sim.home)).toBeGreaterThan(.30);
    sim.returnStock();
    expect(p.cup.position.distanceTo(sim.home)).toBeLessThan(.004);
    expect(sim.dirtySet()).toHaveLength(0);
    expect(sim.stats().sleeping).toBe(14);
    const calls=sim.stats().calls;step(sim,120);
    expect(sim.stats().calls).toBe(calls);
    expect(new Set(props.children).size).toBe(14);
  }finally{p.dispose();}
});
