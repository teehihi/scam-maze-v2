import { describe, expect, it } from "vitest";
import { SaigonTrafficManager } from "../testbus/openworld/traffic";
import { landing } from "../testbus/openworld/traffic/pedestrianBrain";
import { deriveSignalApproaches, signalBasePosition } from "../testbus/openworld/world/signalPlacement";
import { activeSaigonMap } from "./draftCityView";
import { applyDraftCrossings, nativeLttCrossings } from "./draftCrossings";
import { lttMedianSpans } from "./lttMedian";

function productionTraffic() {
  const t = new SaigonTrafficManager();
  applyDraftCrossings(t.graph, activeSaigonMap("")!);
  t.pedestrians.refreshCrosswalks();
  t.signals.update(0);
  return t;
}

describe("saved Lý Thái Tổ walkways",()=>{
  it("replaces obsolete routes and poles on both construction passes",()=>{
    const {graph} = productionTraffic();
    const original = nativeLttCrossings(graph);
    const plan = activeSaigonMap("")!;
    applyDraftCrossings(graph,plan);
    expect(nativeLttCrossings(graph)).toEqual(original);
    for (const {after:f} of plan.edits) {
      if (f?.kind!=="crosswalk") continue;
      const cw = graph.crosswalks.get(f.id.replace(/^crosswalk:/,""))!;
      expect([[cw.a.x,cw.a.z],[cw.b.x,cw.b.z]]).toEqual(f.points);
      expect(cw.halfWidth*2).toEqual(f.width);
    }
    expect(graph.crosswalks.get("CW_LTT_PED")?.intersectionId).toBe("J_LTT_32");
    expect(graph.intersections.get("J_LTT_PED")?.signalized).toBe(false);
    for (const id of ["J_LTT_DBP", "J_LTT_32"]) {
      const ids = graph.intersections.get(id)!.crosswalkIds;
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
    }
    const approaches = deriveSignalApproaches(graph).filter(a=>a.intersectionId.startsWith("J_LTT_"));
    expect(approaches).toHaveLength(6);
    for (const a of approaches) {
      const edge=graph.edges.get(a.edgeId)!;
      for(const id of graph.intersections.get(a.intersectionId)!.crosswalkIds) {
        const cw=graph.crosswalks.get(id)!;
        if(cw.pedAxis===a.axis)continue;
        for(const point of [cw.a,cw.b]){
          const gap=(point.x-a.stopLine.x)*edge.tx+(point.z-a.stopLine.z)*edge.tz;
          expect(gap).toBeGreaterThanOrEqual(cw.halfWidth+.49);
        }
      }
      const edit=plan.edits.find(e=>e.id==="signal:"+a.id);
      if(edit){
        const base=signalBasePosition(a);
        expect(base.x).toBeCloseTo(edit.after!.points[0][0]);
        expect(base.z).toBeCloseTo(edit.after!.points[0][1]);
      }
    }
    const spans = lttMedianSpans(original);
    expect(spans.some(([a,b])=>a< -96 && b> -96)).toBe(true);
    for(const z of [-64.58,-84.02,-155.85,-138.54]){
      expect(spans.some(([lo,hi])=>lo<z+1.7 && hi>z-1.7)).toBe(false);
    }
  });

  it.each(["CW_LTT_PED","CW_LTT_DBP_NS","CW_LTT_32_NS","draft:crosswalk:01d9c0f6-5b2e-439d-95cf-038980bbb46a:0"])(
    "aligns a walker with %s from either sidewalk before crossing the lanes", id=>{
      for(const fromA of [true,false]){
        const t = productionTraffic();
        const cw=t.graph.crosswalks.get(id)!;
        const start=landing(cw,fromA),end=landing(cw,!fromA);
        const ped=t.pedestrians.registerSidewalkWalker({
          id:"walker",x:start.x,z:start.z+1.1,crossingAxis:"ew",crossingDelay:0,baseSpeed:1.05,
        });
        let steps=0;
        for(let i=0;i<1400;i++){
          t.signals.update(i*.05);
          const obs=t.pedestrians.update(.05,100,0,[]);
          if(ped.phase==="crossing"){
            expect(obs[0]?.inCrosswalkId).toBe(id);
            const across=((ped.z-cw.a.z)*(cw.b.x-cw.a.x)-(ped.x-cw.a.x)*(cw.b.z-cw.a.z))/cw.length;
            expect(Math.abs(across)+ped.radius).toBeLessThan(cw.halfWidth);
            steps++;
          }else if(steps)break;
        }
        expect(steps).toBeGreaterThan(100);
        expect(ped.phase).toBe("sidewalk");
        expect(Math.hypot(ped.x-end.x,ped.z-end.z)).toBeLessThan(.25);
      }
    });
});
