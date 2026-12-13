// A day is sampled on Chapter 1's existing clock, including its fractional minute.
// No wall-clock timers or localStorage: loading, streaming out or skipping time
// reconstructs the same inventory instead of starting a new batch.
const OPEN_PREP = 400, OPEN = 420, LAST_LOAD = 1208, WIND_DOWN = 1220, PACK = 1232, CLOSED = 1248;
const clamp = (n:number) => Math.max(0,Math.min(1,n));
export const smooth = (n:number) => {const q=clamp(n);return q*q*(3-2*q);};
export type RiceWorkKind = 'load' | 'flip' | 'plate';
export type ShiftPhase = 'preparing' | 'selling' | 'finishing' | 'packing' | 'closed';
export type Cut = { slot:number; location:'raw'|'grate'|'cooked'|'sold'; a:number; b:number; turned:boolean };
export type RiceChore = {kind:'check'|'wipe'|'prepare'; progress:number};
export type RiceWork = {kind:RiceWorkKind; slot:number; progress:number};
type Batch = {start:number; loads:number[]; turns:number[]; plates:number[]; sell:number[]};

export const publicRiceHours = (hour:number) => !Number.isFinite(hour) || hour*60>=OPEN && hour*60<LAST_LOAD;
const batchPlan = new Map<number,readonly Batch[]>();
function batches(day:number) {
  const cache=batchPlan.get(day);
  if(cache)return cache;
  const result:Batch[]=[];
  for(let start=OPEN+.6, j=0;start<LAST_LOAD-1.12;j++){
    // Lunch has less idle time. Different gaps per batch, day and cut without
    // relying on client-specific random numbers or a restart-dependent seed.
    const seed=(day*19+j*17)%23;
    const variant=(seed%7)*.08;
    const load=[0,.34,.71].map(n=>start+n);
    const turn=load.map((n,i)=>n+3.2+variant+i*.13);
    const plate=turn.map((n,i)=>n+2.62+(2-i)*.12);
    const sell=plate.map((n,i)=>n+3+(seed%4)*.43+i*1.7);
    result.push({start,loads:load,turns:turn,plates:plate,sell});
    start=Math.max(...sell)+1+(seed%9)*.34+(start>660&&start<840?0:2.4);
  }
  batchPlan.set(day,result);
  if(batchPlan.size>8)batchPlan.delete(batchPlan.keys().next().value!);
  return result;
}
const duration={load:.26,flip:.23,plate:.26} as const;
export function sampleRiceTrading(hour:number, weekday=2): {
  phase:ShiftPhase; heat:number; cover:number; tarp:number; park:number; work?:RiceWork; chore?:RiceChore; cuts:Cut[]; activity:number;
} {
  const now=(Number.isFinite(hour)?hour:17)*60;
  const phase=now<OPEN_PREP||now>=CLOSED?'closed':now<OPEN?'preparing':now<LAST_LOAD?'selling':now<PACK?'finishing':'packing';
  const cover=phase==='closed'?0:smooth((now-404)/.28)*(1-smooth((now-1240)/.32));
  const tarp=1-smooth((now-OPEN_PREP-.6)/.3)*(1-smooth((now-1246.5)/.38));
  const park=phase==='closed'?1:(1-smooth((now-OPEN_PREP-2)/.4)) + smooth((now-1243)/.42);
  const heat=phase==='closed'?0:smooth((now-409)/9)*(1-smooth((now-WIND_DOWN)/(PACK-WIND_DOWN)));
  let work:RiceWork|undefined;
  let batch:Batch|undefined;
  for(const b of batches(weekday)){if(b.start-.45>now)break;batch=b;}
  const cuts=(!batch||phase==='closed'||now>=PACK)?[]:batch.loads.map((load,slot):Cut=>{
    const flip=batch.turns[slot], plate=batch.plates[slot], sold=batch.sell[slot];
    for(const [kind,start] of [['load',load],['flip',flip],['plate',plate]] as const) {
      const elapsed=now-start;
      if(elapsed>=-.065&&elapsed<duration[kind]+.065)work={kind,slot,progress:clamp(elapsed/duration[kind])};
    }
    const onGrate=load+duration.load*.80, flipped=flip+duration.flip*.64, inTray=plate+duration.plate*.80;
    const at=Math.min(now,plate+duration.plate*.27);
    const a=clamp((Math.min(at,flipped)-onGrate)/3.15);
    const b=clamp(Math.max(0,at-flipped)/2.63);
    return {slot,a,b,turned:now>=flipped,location:now<onGrate?'raw':now<inTray?'grate':now<sold?'cooked':'sold'};
  });
  const activity=cuts.filter(c=>c.location==='grate').length;
  let chore:RiceChore|undefined;
  if(!work&&phase==='selling'){
    const cell=Math.floor(now*1.8), seed=(cell*17+weekday*7)%13;
    const offset=now*1.8-cell-.18-(seed%4)*.06;
    if(offset>=0&&offset<.44)chore={kind:activity&&seed%3===0?'check':seed%2===0?'prepare':'wipe',progress:offset/.44};
  }
  return {phase,heat,cover,tarp,park,work,chore,cuts,activity};
}
