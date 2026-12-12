import {describe,it,expect} from "vitest";
import {createTuanLife} from "../../features/testbus/openworld/simulation/npcLife";
import {parseLandlordCheckpoint} from "./landlordCheckpoint";
import {parseSaveEnvelopeV3, SAVE_CONTENT_VERSION} from "./saveGame";

const fixture=()=>({
  version:1,pose:[17.92,.16,-10,-2.5],mode:"walk",arrived:null,
  life:createTuanLife().snapshot(),furniture:{drawer:true,door:false},
});
const envelope=(landlord:unknown)=>({
  formatVersion:3,contentVersion:SAVE_CONTENT_VERSION,chapterId:"chapter-1",sceneId:"street",
  savedAt:"2026-01-01T00:00:00Z",
  progress:{checkpointId:"start",actions:[],playerPose:{position:[18.5,.16,-11.8],yaw:0,landlord}},
});
describe("optional landlord snapshot in V3 Continue",()=>{
  it("round-trips bounded ambient state without changing v3 content",()=>{
    const value=fixture();
    expect(parseLandlordCheckpoint(value)).toEqual(value);
    const result=parseSaveEnvelopeV3(envelope(value));
    expect(result.status==="valid"&&result.save.progress.playerPose?.landlord).toEqual(value);
  });
  it("drops malformed NPC data without invalidating older chapter state",()=>{
    const contaminated={...fixture(),pose:[Number.NaN,1,2,3]};
    const result=parseSaveEnvelopeV3(envelope(contaminated));
    expect(result.status).toBe("valid");
    expect(result.status==="valid"&&result.save.progress.playerPose?.landlord).toBeUndefined();
  });
});
