import type { Feature } from "../map-editor/types";
import type { SaigonRoadGraph } from "../testbus/openworld/traffic/roadGraph";
import type { CrosswalkSpec } from "../testbus/openworld/traffic/types";
import type { DraftCityPlan } from "./draftCityPlan";

export function crossingFeature(c: CrosswalkSpec): Feature {
  return { id:c.id.startsWith("draft:")?c.id:"crosswalk:"+c.id, kind:"crosswalk", geometry:"line",
    points:[[c.a.x,c.a.z],[c.b.x,c.b.z]], width:c.halfWidth*2, label:c.id };
}

/** Apply before mounting native masts/residents and again after generated junctions exist.
 * A moved crossing is not a second visual decal: replace its yield links and phase too. */
export function applyDraftCrossings(graph:SaigonRoadGraph, plan:DraftCityPlan) {
  const signals=new Map(plan.edits.filter(e=>e.before?.kind==="signal").map(e=>[e.id,e.after]));
  for(const edge of graph.edges.values()){
    const key="signal:"+edge.toNode+":"+edge.id;
    if(!signals.has(key))continue;
    const point=signals.get(key)?.points[0];
    edge.authoredPole=point?{x:point[0],z:point[1]}:null;
  }
  for (const junction of graph.intersections.values()) {
    if(!junction.midblockPedOnly)continue;
    const incoming=[...graph.edges.values()].filter(e=>e.toNode===junction.id);
    if(incoming.length&&incoming.every(e=>e.authoredPole===null))junction.signalized=false;
  }
  for (const {id:editorId,before,after} of plan.edits) {
    if (before?.kind!=="crosswalk" && after?.kind!=="crosswalk")continue;
    const id=editorId.replace(/^crosswalk:/,"");
    const old=graph.crosswalks.get(id);
    if (old) graph.removeCrosswalk(id);
    if(!after || after.geometry!=="line" || after.points.length<2) continue;
    const [ax,az]=after.points[0], [bx,bz]=after.points[after.points.length-1];
    if(Math.hypot(ax-bx,az-bz)<.05)continue;
    const cx=(ax+bx)/2,cz=(az+bz)/2;
    let owner:string|undefined, nearest=Infinity;
    for(const node of graph.intersections.values()){
      if(!node.signalized)continue;
      const d=Math.hypot(node.center.x-cx,node.center.z-cz);
      if(d<nearest && d<=Math.max(16,Math.hypot(ax-bx,az-bz)*.85)){
        owner=node.id;nearest=d;
      }
    }
    // A stand-alone marked walk has no signal controller. Vehicles still see
    // pedestrians in the obstacle pass, without borrowing a distant lamp.
    const pedAxis=Math.abs(bx-ax)>Math.abs(bz-az)?"ew":"ns";
    graph.addCityCrosswalk({id,intersectionId:owner??"uncontrolled:"+id,pedAxis,
      parallelVehicleAxis:pedAxis,a:{x:ax,z:az},b:{x:bx,z:bz},halfWidth:(after.width??2.8)/2});
  }

  // Bus distances and Bézier joins remain fixed. Only the line where incoming
  // bumpers stop moves upstream if the approved zebra reaches onto its approach.
  for(const edge of graph.edges.values()){
    if(!edge.toNode.startsWith("J_LTT_"))continue;
    const node=graph.intersections.get(edge.toNode);
    let inset=0;
    for(const id of node?.crosswalkIds??[]){
      const cw=graph.crosswalks.get(id)!;
      if(cw.pedAxis===edge.axis)continue;
      const a=(edge.end.x-cw.a.x)*edge.tx+(edge.end.z-cw.a.z)*edge.tz;
      const b=(edge.end.x-cw.b.x)*edge.tx+(edge.end.z-cw.b.z)*edge.tz;
      if(Math.max(a,b)<-cw.halfWidth-.6)continue;
      inset=Math.max(inset,Math.max(a,b)+cw.halfWidth+.5);
      for(const turnId of edge.outgoingTurns){
        const turn=graph.turns.get(turnId);
        if(turn&&!turn.crosswalks.includes(id))turn.crosswalks.push(id);
      }
    }
    edge.zebraInset=Math.min(inset,Math.max(0,edge.length-1));
  }
}

export const nativeLttCrossings=(graph:SaigonRoadGraph) =>
  [...graph.crosswalks.values()].filter(c=>c.id.startsWith("CW_LTT_") || c.id.startsWith("draft:") &&
    c.intersectionId.startsWith("J_LTT_")).map(crossingFeature);
