import { describe,expect,it,vi } from 'vitest';
import { bindTrackpadZoom } from './trackpadZoom';
const wheel=(ctrlKey:boolean,x=31)=>new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey,deltaY:-25,clientX:x,clientY:42});
const gesture=(type:string,scale=1)=>Object.assign(new Event(type,{bubbles:true,cancelable:true}),{scale,clientX:80,clientY:70});

describe('editor trackpad pinch',()=>{
 it('cancels modified wheel over overlay controls and preserves normal scrolling',()=>{
  const child=document.createElement('input');document.body.append(child);
  const onZoom=vi.fn(), bubbled=vi.fn();
  child.addEventListener('wheel',bubbled);
  const dispose=bindTrackpadZoom(window,onZoom);
  try{
   expect(child.dispatchEvent(wheel(true))).toBe(false);
   expect(bubbled).not.toHaveBeenCalled();
   expect(onZoom).toHaveBeenCalledWith(Math.exp(.07),31,42);
   expect(child.dispatchEvent(wheel(false))).toBe(true);
   expect(bubbled).toHaveBeenCalledOnce();
   expect(onZoom).toHaveBeenCalledOnce();
  }finally{dispose();child.remove();}
 });
 it('uses incremental Safari gesture scaling and ignores duplicate pinch wheel events',()=>{
  const onZoom=vi.fn(),dispose=bindTrackpadZoom(window,onZoom);
  try{
   for(const e of [gesture('gesturestart'),gesture('gesturechange',1.2),wheel(true),gesture('gesturechange',1.5),gesture('gestureend')]){
    expect(document.body.dispatchEvent(e)).toBe(false);
   }
   expect(onZoom.mock.calls).toEqual([[1.2,80,70],[1.25,80,70]]);
   document.body.dispatchEvent(wheel(true));expect(onZoom).toHaveBeenCalledTimes(3);
  }finally{dispose();}
 });
});
