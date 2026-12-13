import * as T from "three";
import { expect,it } from "vitest";
import { commandLandlordStorage, landlordKeyBeat, type LandlordStoragePort } from "./landlordKeys";

it("only turns the key while the hand is at the keyhole",()=>{
  expect(landlordKeyBeat(0).reach).toBe(0);
  expect(landlordKeyBeat(1.34)).toMatchObject({reach:1,twist:.67,operation:"unlock"});
  expect(landlordKeyBeat(3).reach).toBe(0);
  expect(landlordKeyBeat(5.56)).toMatchObject({reach:1,twist:-.67,operation:"lock"});
  expect(landlordKeyBeat(6.2).reach).toBe(0);
});
it("never locks an obstructed or incompletely closed door",()=>{
  const state={locked:true,open:false,progress:0};
  const commands:boolean[]=[];
  const port:LandlordStoragePort={state:()=>state,keyholeWorld:()=>new T.Vector3(),
    setLocked:(v)=>{state.locked=v;return true;},
    requestOpen:v=>{commands.push(v);return true;}};
  commandLandlordStorage(port,"unlock");
  expect(state.locked).toBe(false);
  commandLandlordStorage(port,"open");
  expect(commands.at(-1)).toBe(true);
  state.progress=.44;
  commandLandlordStorage(port,"lock");
  expect(state.locked).toBe(false);
  expect(commands.at(-1)).toBe(false);
  state.progress=0;
  commandLandlordStorage(port,"lock");
  expect(state.locked).toBe(true);
});
