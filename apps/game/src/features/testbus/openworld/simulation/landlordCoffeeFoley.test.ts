// @vitest-environment node
import { expect,it,vi } from "vitest";
import { createCoffeeFoley } from "./landlordCoffeeFoley";

it("plays the sip and swallow once at contact, but not on seek, pause, muted or restored samples",()=>{
  const heard:string[]=[];
  const pause=vi.fn();
  vi.stubGlobal("Audio",class {
    src="";
    play(){heard.push(this.src);return Promise.resolve();}
    pause=pause;
    removeAttribute(){}
  });
  try {
    const f=createCoffeeFoley();
    f.sample(0,1); f.sample(2.5,1); f.sample(3.4,1);
    expect(heard).toEqual([]);
    f.stop();
    for(let i=0;i<350;i++) f.sample(i/60,1);
    expect(heard).toEqual(["/audio/chapter1/rice/tea.mp3","/audio/chapter1/rice/swallow.mp3"]);
    f.sample(0,0);
    for(let i=0;i<90;i++)f.sample(i/15,0);
    expect(heard).toHaveLength(2);
    f.dispose();
    expect(pause).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
