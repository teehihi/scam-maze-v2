type SafariGesture=Event&{scale?:number;clientX?:number;clientY?:number};
type PinchHandler=(factor:number,x?:number,y?:number)=>void;

/** Pinches targeting UI chrome should never escape to the browser's page zoom.
 * Unmodified scrolling, keyboard zoom and other pages are intentionally unaffected. */
export function bindTrackpadZoom(host:Window,onPinch:PinchHandler){
 let safariScale:number|undefined;
 const options={capture:true,passive:false} as const;
 const consume=(e:Event)=>{e.preventDefault();e.stopPropagation();};
 const wheel=(e:WheelEvent)=>{
  if(!e.ctrlKey&&!e.metaKey)return;
  consume(e);
  if(safariScale!==undefined||!Number.isFinite(e.deltaY)||e.deltaY===0)return;
  const unit=e.deltaMode===1?16:e.deltaMode===2?host.innerHeight:1;
  const step=Math.max(-160,Math.min(160,e.deltaY*unit));
  onPinch(Math.exp(-step*.0028),e.clientX,e.clientY);
 };
 const start=(e:SafariGesture)=>{
  consume(e);safariScale=1;
 };
 const change=(e:SafariGesture)=>{
  consume(e);
  const next=e.scale;
  if(next===undefined||!Number.isFinite(next)||next<=0)return;
  const factor=next/(safariScale??1);
  safariScale=next;
  if(factor!==1)onPinch(factor,e.clientX,e.clientY);
 };
 const reset=()=>{safariScale=undefined;};
 const end=(e:Event)=>{consume(e);reset();};
 host.addEventListener('wheel',wheel,options);
 host.addEventListener('gesturestart',start,options);
 host.addEventListener('gesturechange',change,options);
 host.addEventListener('gestureend',end,options);
 host.addEventListener('blur',reset);
 return ()=>{
  host.removeEventListener('wheel',wheel,true);
  host.removeEventListener('gesturestart',start,true);
  host.removeEventListener('gesturechange',change,true);
  host.removeEventListener('gestureend',end,true);
  host.removeEventListener('blur',reset);
 };
}
