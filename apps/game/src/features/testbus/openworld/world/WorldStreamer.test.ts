import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { WorldStreamer, type StreamChunk } from "./WorldStreamer";

const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
function harness() {
  let time=0;
  const starts: Array<()=>void> = [];
  const stream=new WorldStreamer({now:()=>time,launch(run){
    starts.push(run);
    return ()=>{const i=starts.indexOf(run);if(i>=0)starts.splice(i,1);};
  }});
  function chunk(id:string,x:number,hydrate?:StreamChunk["hydrate"],nearDist=30,lodDist=40):StreamChunk{
    const c={id,name:id,district:"QA",cx:x,cz:0,nearDist,lodDist,near:new T.Group(),lod:new T.Group(),hydrate};
    stream.register(c);
    return c;
  }
  return {
    stream, chunk, starts,
    at(x:number,advance=16){time+=advance;return stream.update(x,0,0,false);},
    frame(){starts.shift()?.();},
  };
}

describe("bounded chunk hydration",()=>{
  it("launches closest chunks one per frame and keeps only two outstanding",async()=>{
    const {stream,chunk,frame,at,starts}=harness();
    const completions:Array<()=>void>=[];
    const started:string[]=[];
    for(const [name,position] of [["far",44],["near",13],["closest",2],["further",49],["last",57]] as const)
      chunk(name,position,()=>new Promise<void>(resolve=>{started.push(name);completions.push(resolve);}));
    at(0);
    expect(started).toEqual([]);
    frame();
    expect(started).toEqual(["closest"]);
    frame();
    expect(started).toEqual(["closest","near"]);
    expect(starts).toHaveLength(0);
    expect(stream.hydrationStats()).toEqual({limit:2,inFlight:2,queued:3});
    completions.shift()!();
    await tick();
    frame();
    expect(started).toEqual(["closest","near","far"]);
    stream.dispose();
    completions.forEach(resolve=>resolve());
  });

  it("predicts an approaching location, but drops obsolete queued loads after a teleport",()=>{
    const {stream,chunk,starts,frame,at}=harness();
    const load=vi.fn(async()=>{});
    chunk("beyond current band",132,load,12,40);
    at(0);
    expect(starts).toHaveLength(0);
    at(1.8,80); // Moving east: 1.8 m / .08 s, predictive fraction crosses the prefetch threshold.
    expect(starts).toHaveLength(1);
    const stale=starts[0];
    at(400,80); // A debug jump must not continue prediction from the old position.
    expect(starts).toHaveLength(0);
    stale(); frame();
    expect(load).not.toHaveBeenCalled();
    stream.dispose();
  });

  it("backs off after failure and does not mark cancelled work ready",async()=>{
    const {stream,chunk,frame,at,starts}=harness();
    const warn=vi.spyOn(console,"warn").mockImplementation(()=>{});
    try {
      let captured:AbortSignal|undefined,complete:()=>void=()=>{};
      const load=vi.fn((signal:AbortSignal)=>{captured=signal;return new Promise<void>(resolve=>{complete=resolve;});})
        .mockRejectedValueOnce(new Error("decode"));
      const c=chunk("landmark",1,load);
      at(0);frame();
      await tick();
      expect(c.hydrating).toBe(false);
      expect(c.hydrated).not.toBe(true);
      at(0,2400);
      expect(starts).toHaveLength(0);
      at(0,200);frame();
      expect(load).toHaveBeenCalledTimes(2);
      stream.dispose();
      expect(captured?.aborted).toBe(true);
      complete();
      await tick();
      expect(c.hydrated).not.toBe(true);
      expect(stream.hydrationStats().inFlight).toBe(0);
    } finally {warn.mockRestore();}
  });

  it("only measures actual scheduled hydration and records cancellation separately",async()=>{
    const {stream,chunk,frame,at}=harness();
    const measured=vi.fn();
    stream.profileHydration(measured);
    const finished:Array<()=>void>=[];
    chunk("a",10,()=>new Promise<void>(resolve=>finished.push(resolve)));
    chunk("b",20,()=>new Promise<void>(resolve=>finished.push(resolve)));
    at(0,5);
    at(0,7); frame();
    at(0,11); frame();
    finished[0](); await tick();
    expect(measured).toHaveBeenNthCalledWith(1,5,12,23,"ok");
    stream.dispose(); finished[1](); await tick();
    expect(measured).toHaveBeenNthCalledWith(2,5,23,23,"aborted");
  });

  it("keeps near/LOD hysteresis and static logical structures available while detail is pending",()=>{
    const {stream,chunk,at}=harness();
    const c=chunk("street",0,()=>new Promise(()=>{}),30,120);
    at(10);
    expect(c.near.visible).toBe(true);
    expect(c.lod?.visible).toBe(false);
    at(35);
    expect(c.state).toBe("near");
    at(48);
    expect(c.near.visible).toBe(false);
    expect(c.lod?.visible).toBe(true);
    at(23);
    expect(c.state).toBe("lod");
    at(16);
    expect(c.state).toBe("near");
    stream.forceNear();
    at(600);
    expect(c.near.visible).toBe(true);
    expect(c.lod?.visible).toBe(false);
    stream.dispose();
  });
});

describe("Chapter compatibility skyline prefetch",()=>{
  function setup(){
    const h=harness(), load=vi.fn(async()=>{}), camera=new T.PerspectiveCamera();
    const tower=h.chunk("bitexco-tower",94,load,450,900);
    Object.assign(tower,{cz:-186,skylineHeight:264,alwaysVisible:true});
    camera.rotation.set(-.1,-2.7019885,0,"YXZ");
    const view=(skyline?:T.Camera|"sealed",software=true)=>h.stream.update(17.55,1.65,-9.72,software,skyline);
    return {...h,view,tower,camera,load};
  }

  it("keeps the plaza and only requests rear artwork on demand, once",async()=>{
    const {stream,frame,starts,camera,view,tower,load}=setup();
    view(camera);
    expect(tower.near.visible).toBe(true);
    expect(starts).toHaveLength(0);
    camera.rotation.set(0,0,0);
    view(camera);frame();await tick();
    expect(tower.hydrated).toBe(true);
    camera.rotation.y=Math.PI;
    view(camera);frame();
    expect(tower.near.visible).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
    stream.dispose();
  });

  it("starts prefetch when an opening starts and never delays ordinary chunks",async()=>{
    const {stream,frame,chunk,view,load}=setup();
    const other=vi.fn(async()=>{});
    chunk("road",17,other);
    view("sealed");frame();await tick();frame();
    expect(other).toHaveBeenCalledOnce();
    expect(load).not.toHaveBeenCalled();
    view();frame();
    expect(load).toHaveBeenCalledOnce();
    stream.dispose();
  });

  it("accounts for the upper skyline, cancels queued work on turns, and keeps the near halo",()=>{
    const {stream,starts,view,camera}=setup();
    camera.rotation.x=.85;
    view(camera);
    expect(starts).toHaveLength(1);
    camera.rotation.x=0;
    view(camera);
    expect(starts).toHaveLength(0);
    camera.rotation.y=Math.PI;
    stream.update(94,1.65,-60,true,camera);
    expect(starts).toHaveLength(1);
    stream.dispose();
  });

  it("does not alter standard hardware scheduling",()=>{
    const {view,camera,starts,stream}=setup();
    view(camera,false);
    expect(starts).toHaveLength(1);
    stream.dispose();
  });
});
