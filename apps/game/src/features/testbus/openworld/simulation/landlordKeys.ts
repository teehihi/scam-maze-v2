import * as T from "three";

export { LANDLORD_STOREROOM } from "../world/landlordStoreroom";
export const LANDLORD_KEY_FACING = -1.65;
export const KEY_PICKUP_SECONDS = .93;

/** The wrist reaches, turns, releases the lock, then goes back to it after
 * closing. Values are seconds in a single, non-looping interaction. */
export function landlordKeyBeat(seconds:number) {
  const t=Number.isFinite(seconds)?seconds:-1;
  const smooth=T.MathUtils.smoothstep;
  const unlock=smooth(t,.24,1.06)*(1-smooth(t,1.51,1.97));
  const lock=smooth(t,4.61,5.32)*(1-smooth(t,5.69,6.09));
  const handle=smooth(t,1.43,1.61)*(1-smooth(t,1.92,2.27));
  return {reach:Math.max(unlock,lock),handle, twist:.67*smooth(t,1.06,1.31)*unlock-.67*smooth(t,5.32,5.53)*lock,
    operation:t>=5.52?"lock":t>=4.30?"closed":t>=3.54?"close":t>=1.57?"open":t>=1.34?"unlock":null} as const;
}

/** Public to the walking driver; world keeps obstruction and lock ownership. */
export interface LandlordStoragePort {
  keyholeWorld(out?:T.Vector3): T.Vector3;
  handleWorld?(out?:T.Vector3): T.Vector3;
  state():{locked:boolean;open:boolean;progress:number};
  setLocked(value:boolean):boolean;
  requestOpen(value:boolean):boolean;
}

export function commandLandlordStorage(storage:LandlordStoragePort, operation:ReturnType<typeof landlordKeyBeat>["operation"]) {
  if(operation==="unlock")storage.setLocked(false);
  if(operation==="open"){storage.setLocked(false);storage.requestOpen(true);}
  if(operation==="close"||operation==="closed"||operation==="lock")storage.requestOpen(false);
  if(operation==="lock"&&storage.state().progress<.02)storage.setLocked(true);
}

export interface LandlordKeysVisual {
  seatBeat:number;
  lowering:boolean;
  carrying:boolean;
  lockBeat:number;
  keyhole?:T.Vector3;
  handle?:T.Vector3;
}
