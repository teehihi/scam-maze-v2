import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { IndoorStall } from "./binhTayIndoorStalls";

export type CounterJob = "inspect-ware" | "check-seal" | "tally-order";
export interface CounterBeat { lift: number; touch: number; turn: number; }
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function counterJob(category: IndoorStall["category"]): CounterJob | null {
  if (category === "housewares") return "inspect-ware";
  if (category === "dry-goods") return "check-seal";
  if (category === "wholesale") return "tally-order";
  return null;
}

/** A repeatable lift, specific handling beat and return; starts/ends at rest. */
export function counterBeat(job: CounterJob, progress: number): CounterBeat {
  const t = clamp(progress);
  if (t <= .05 || t >= .96) return { lift: 0, touch: 0, turn: 0 };
  const lift = ease((t - .05) / .23) * (1 - ease((t - .77) / .19));
  const middle = ease((t - .31) / .12) * (1 - ease((t - .68) / .10));
  if (job === "inspect-ware") return { lift, touch: .56 * middle, turn: .78 * middle * Math.sin(t * 8.2) };
  if (job === "check-seal") return { lift, touch: middle, turn: .43 * middle * Math.sin(t * 15) };
  return { lift, touch: middle * (.74 + .26 * Math.sin(t * 18)), turn: -.16 * middle };
}

function stockSample(job: CounterJob, id: string) {
  const pieces: T.BufferGeometry[] = [];
  const add = (raw: T.BufferGeometry, hex: number) => {
    const geo = raw.index ? raw.toNonIndexed() : raw;
    // All components use the same attributes and a single draw call.
    geo.deleteAttribute("uv");
    const color = new T.Color(hex), a = new Float32Array(geo.getAttribute("position").count * 3);
    for (let i = 0; i < a.length; i += 3) color.toArray(a, i);
    geo.setAttribute("color", new T.BufferAttribute(a, 3));
    pieces.push(geo);
    if (geo !== raw) raw.dispose();
  };
  const ring = (r: number, y: number, color: number, pipe = .004) =>
    add(new T.TorusGeometry(r, pipe, 4, 16).rotateX(Math.PI / 2).translate(0, y, 0), color);
  const lathe = (profile: [number, number][], color: number) =>
    add(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 16), color);

  if (job === "inspect-ware") {
    const body = id === "E04" ? 0xdbe4df : id === "E05" ? 0xbad4c9 : 0xe7dfcc;
    lathe([[0,-.052],[.039,-.052],[.041,-.043],[.056,.011],[.058,.046],[.052,.046],
      [.048,.010],[.037,-.043],[0,-.043]], body);
    ring(.056,.046,id === "E04" ? 0x294c46 : 0x284d69,.0033);
    ring(.041,-.044,0x9d9784,.002);
  } else if (job === "check-seal") {
    // Opaque worn containers stay legible in shade; cap and stuck-on label
    // use matte materials rather than glowing or transparent stock.
    const tea = id==="E08", candy = id==="E07";
    lathe([[0,-.061],[.036,-.061],[.043,-.056],[.043,.047],[.036,.061],[0,.061]],
      candy ? 0x9a5529 : tea ? 0x626748 : 0x82512e);
    add(new T.CylinderGeometry(.041,.041,.026,16).translate(0,.067,0), tea?0x8a3c29:0x465c47);
    add(new T.CylinderGeometry(.0438,.0438,.038,16,1,true).translate(0,-.006,0),0xcdbd90);
    ring(.041,.057,0x89724c,.0014);
  } else {
    // Pocket wholesale order book, with cover, stacked paper and three ruled
    // lines. Not a phone and not a duplicate of another live worker's prop.
    add(new T.BoxGeometry(.189,.014,.123).translate(0,-.005,0), 0x535d48);
    add(new T.BoxGeometry(.178,.008,.113).translate(.002,.005,0), 0xd4cdb4);
    for (const z of [-.028,-.004,.020]) {
      add(new T.BoxGeometry(.122,.0007,.0014).translate(.009,.0095,z), 0x8c8777);
    }
  }
  const geo = mergeGeometries(pieces);
  for (const part of pieces) part.dispose();
  if (!geo) throw new Error("Cannot build market counter sample");
  const prop = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .68, metalness: .02 }));
  prop.name = "BinhTay-counter-sample-" + id;
  prop.castShadow = false;
  prop.receiveShadow = true;
  return prop;
}

/** Analytic, clamped two-bone reach from the actual HY3D shoulder/elbow/wrist lengths.
 * The elbow pole is outside and below the chest. Feet, hips and stance never move.
 */
function limbSolver(upper: T.Bone, elbow: T.Bone, wrist: T.Bone, bendPole: T.Vector3) {
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const axis = new T.Vector3(), pole = new T.Vector3(), bend = new T.Vector3(), end = new T.Vector3();
  const from = new T.Vector3(), to = new T.Vector3();
  const delta = new T.Quaternion(), world = new T.Quaternion(), local = new T.Quaternion(), parent = new T.Quaternion();
  function aim(bone: T.Bone, current: T.Vector3, desired: T.Vector3, weight: number) {
    from.copy(current).normalize();
    to.copy(desired).normalize();
    delta.setFromUnitVectors(from,to);
    bone.getWorldQuaternion(world);
    bone.parent!.getWorldQuaternion(parent).invert();
    local.copy(world).premultiply(delta).premultiply(parent);
    bone.quaternion.slerp(local, weight);
    bone.updateWorldMatrix(true, true);
  }
  return {
    wrist,
    elbow,
    point(target: T.Vector3, actor: T.Object3D, weight: number) {
      if (weight < 1e-4) return;
      upper.getWorldPosition(a); elbow.getWorldPosition(b); wrist.getWorldPosition(c);
      const first = a.distanceTo(b), second = b.distanceTo(c);
      if (first < .05 || second < .05) return;
      axis.subVectors(target,a);
      const magnitude=axis.length();
      if (magnitude < 1e-4) return;
      axis.multiplyScalar(1/magnitude);
      const d = T.MathUtils.clamp(magnitude, Math.abs(first-second)+.025, first+second-.019);
      end.copy(a).addScaledVector(axis,d);
      const along = (first * first - second * second + d * d) / (2 * d);
      const radius = Math.sqrt(Math.max(0, first * first - along * along));
      pole.copy(bendPole).transformDirection(actor.matrixWorld);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      bend.copy(a).addScaledVector(axis, along).addScaledVector(pole,radius);
      aim(upper, b.sub(a), bend.sub(a), weight);
      elbow.getWorldPosition(b); wrist.getWorldPosition(c);
      aim(elbow, c.sub(b), end.sub(b), weight);
    },
  };
}

export function mountCounterTask(actor: T.Group, skin: T.SkinnedMesh, stall: IndoorStall, modelHeight: number) {
  const job = counterJob(stall.category);
  if (!job) return undefined;
  const bone = (name: string) => skin.skeleton.getBoneByName(name);
  const r = [bone("UpperArm_R"), bone("Forearm_R"), bone("Hand_R")] as const;
  const l = [bone("UpperArm_L"), bone("Forearm_L"), bone("Hand_L")] as const;
  if (!(r[0] && r[1] && r[2] && l[0] && l[1] && l[2])) return undefined;
  // R/L are skeleton names. Match the prop and elbow to their actual side in
  // model space rather than relying on a mirrored Blender export convention.
  actor.updateWorldMatrix(true,true);
  const rightX = actor.worldToLocal(r[2].getWorldPosition(new T.Vector3())).x;
  const side = Math.sign(rightX) || 1;
  const primary = limbSolver(r[0],r[1],r[2],new T.Vector3(side,-.72,-.16));
  const secondary = limbSolver(l[0],l[1],l[2],new T.Vector3(-side,-.72,-.16));
  const prop = stockSample(job,stall.id);
  const goal = new T.Vector3(), wrist = new T.Vector3(), elbow = new T.Vector3(), grip = new T.Vector3();
  prop.visible=false;
  actor.add(prop);
  const head = bone("Head"), glance = new T.Quaternion(), view = new T.Vector3(1,0,0);
  return {
    job,
    prop,
    apply(progress: number, working: boolean, close: boolean, weight: number) {
      prop.visible=close;
      // The mixer writes the underlying keyed pose before each application.
      if (!close) return;
      actor.updateWorldMatrix(true,true);
      const { lift, touch, turn } = working ? counterBeat(job,progress) : { lift:0,touch:0,turn:0 };
      const factor = modelHeight / 1.6;
      const scaledLift = lift*weight;
      const holderX = side * (.19 - (job === "tally-order" ? .09 : .052)*scaledLift);
      const holderY = factor * (.85 + (.22 + (job === "check-seal" ? .045 : 0))*scaledLift);
      const holderZ = .15 + .15*scaledLift;
      goal.set(holderX, holderY, holderZ);
      actor.localToWorld(goal);
      primary.point(goal,actor,.94);
      primary.wrist.getWorldPosition(wrist);primary.elbow.getWorldPosition(elbow);
      grip.subVectors(wrist,elbow).normalize();
      wrist.addScaledVector(grip, job === "tally-order" ? .076 : .062);
      actor.worldToLocal(wrist);
      prop.position.copy(wrist);
      prop.position.y += job === "tally-order" ? .012 : .018;
      prop.rotation.set(job === "tally-order" ? .43 - .155*scaledLift : .06 - .12*scaledLift,
        turn*weight, job === "inspect-ware" ? -.15*scaledLift*side : 0);

      if (touch*weight>.003) {
        // Free hand touches the underside of a bowl, turns a lid, or follows
        // the page of the order book. It releases before lowering the item.
        goal.copy(prop.position);
        goal.x -= side*(job === "tally-order" ? .14 : .123);
        goal.y += job === "check-seal" ? .078 : job === "tally-order" ? .045 : -.018;
        goal.z -= job === "tally-order" ? .053 : .045;
        actor.localToWorld(goal);
        secondary.point(goal,actor,touch*weight*.85);
      }
      if (head) {
        glance.setFromAxisAngle(view,.18*scaledLift);
        head.quaternion.multiply(glance);
      }
    },
  };
}

/** Two hands meet the cart grip; foot lift and reach are limited by the rig’s real limb lengths. */
export function mountPackPose(actor:T.Group, skin:T.SkinnedMesh) {
  const legs = [-1,1].flatMap(sign=>{
    const side = sign < 0 ? "L" : "R";
    const bone=(name:string)=>skin.skeleton.getBoneByName(name+"_"+side);
    const thigh=bone("Thigh"), shin=bone("Shin"), foot=bone("Foot");
    if(!thigh||!shin||!foot)return [];
    const rest=actor.worldToLocal(foot.getWorldPosition(new T.Vector3()));
    return [{leg:limbSolver(thigh,shin,foot,new T.Vector3(0,0,1)),offset: sign<0?0:.5,rest}];
  });
  const hands = [-1,1].flatMap(sign=>{
    const side = sign < 0 ? "L" : "R";
    const bone=(name:string)=>skin.skeleton.getBoneByName(name+"_"+side);
    const upper=bone("UpperArm"), elbow=bone("Forearm"), hand=bone("Hand");
    if(!upper||!elbow||!hand)return [];
    const actualSide=Math.sign(actor.worldToLocal(hand.getWorldPosition(new T.Vector3())).x)||sign;
    return [{arm:limbSolver(upper,elbow,hand,new T.Vector3(actualSide,-.7,-.2)), sign:actualSide, offset:sign<0?0:.5}];
  });
  const goal=new T.Vector3();
  return (gait:number, walking:boolean, grip:number, shut:number, cycleLength=.48) => {
    actor.updateWorldMatrix(true,true);
    for(const {leg,offset,rest} of legs) {
      const phase = (gait + .29 + offset) % 1;
      // The stance shoe travels back by exactly the root's travel during contact.
      const stride = cycleLength * (phase<.58 ? .29-phase : -.29+(phase-.58)*.58/.42);
      const lift = phase<.58 ? 0 : .052*Math.sin(Math.PI*(phase-.58)/.42);
      goal.copy(rest);
      if(walking) {goal.z += stride*(grip>.3?-1:1); goal.y += lift;}
      leg.point(actor.localToWorld(goal),actor,.96);
    }
    const hold=Math.max(grip,shut);
    if (hold<.001) {
      // Idle keys leave both arms frozen in mid-stride. Counter-swing each
      // wrist opposite the same-side leg, only while the hands are empty.
      if (walking) for (const {arm,offset} of hands) {
        const swing = Math.sin(2*Math.PI*(gait+offset));
        actor.worldToLocal(arm.wrist.getWorldPosition(goal));
        goal.z += .131*swing;
        goal.y += .032*swing*swing;
        arm.point(actor.localToWorld(goal),actor,.84);
      }
      return;
    }
    for(const {arm,sign} of hands) {
      if (shut>.01 && sign<0) continue;
      goal.set(sign*.205,grip>=shut?.61:.83+.28*shut,grip>=shut?.168:.255);
      arm.point(actor.localToWorld(goal),actor,hold*.97);
    }
  };
}
