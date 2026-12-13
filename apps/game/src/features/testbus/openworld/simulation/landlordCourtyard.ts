import * as T from "three";
import { sitClip } from "../../../khupho/world/retarget";
import { batch, box, contact, contactMaterial, disposeScene, material, mesh, rod, rounded } from "./scene-kit";
import { LANDLORD_CHAIR_PATROL_TRAVEL, LANDLORD_DESK, createLandlordFurniture } from "./landlordFurniture";
import { loadLandlordEarbuds, loadLandlordPhone, makeLandlordCigarette, makeLandlordSlides } from "./landlordPersonalProps";
import { attachLandlordSkinLight } from "./landlordSkinLight";
import { attachLandlordFace, createLandlordHeadCue } from "./landlordFace";
import { createLandlordViseme, sampleLandlordViseme } from "./landlordVisemes";
import { createLandlordBodyActing } from "./landlordConversation";
import { landlordFingers } from "./landlordFingers";
import { createLandlordAttention } from "./landlordAttention";
import { createLandlordCoffee, createSipTarget } from "./landlordCoffee";
import { createLandlordEarbudGesture } from "./landlordEarbudGesture";
import { landlordCallPose } from "./landlordCall";
import { LANDLORD_KEY_FACING, landlordKeyBeat,type LandlordKeysVisual } from "./landlordKeys";
import { landlordRoutine } from "./landlordRoutine";
import { createLandlordChairClearance } from "./landlordChairClearance";
import { createLandlordArmPose } from "./landlordArmPose";

export type LandlordFurniturePart = "drawer" | "door";

const SEAT_HEIGHT = 0.398;

/** Keep static details batched within each moving prop, outside the cached sun map. */
function finishProp(group: T.Group) {
  batch(group);
  group.traverse((node) => {
    if (node instanceof T.Mesh) node.castShadow = false;
  });
  return group;
}

function rentLedger() {
  const book = new T.Group();
  book.name = "Tuan_RentLedger";
  const cover = material(0x683120);
  const paper = material(0xfff1cf);
  const ink = material(0x315778);
  const ruling = material(0xb9b19e);
  rounded(book, [0, -0.009, 0], [0.306, 0.012, 0.207], 0.005, cover);
  rod(book, [0, -0.009, -0.104], [0, -0.009, 0.104], 0.009, cover);
  for (const side of [-1, 1]) {
    const x = side * 0.075;
    rounded(book, [x, 0, 0], [0.145, 0.01, 0.197], 0.003, paper);
    box(book, [x, 0.006, 0.077], [0.125, 0.001, 0.004], cover);
    box(book, [x - 0.02, 0.006, 0], [0.001, 0.001, 0.158], ruling);
    for (let row = 0; row < 8; row++) {
      const z = 0.057 - 0.019 * row;
      box(book, [x, 0.006, z], [0.125, 0.001, 0.001], ruling);
      if (row === 3 || (side > 0 && row > 4)) continue;
      box(book, [x - 0.046, 0.006, z + 0.006], [0.022, 0.001, 0.003], ink);
      box(book, [x + 0.017, 0.006, z + 0.006], [0.034 + 0.015 * (row % 3), 0.001, 0.002], ink);
    }
  }
  return finishProp(book);
}

function keyRing() {
  const keys = new T.Group();
  keys.name = "Tuan_RoomKeys";
  const steel = material(0xcdcfd0, 0.3, 0.58);
  const brass = material(0xe0ad53, 0.34, 0.48);
  mesh(keys, new T.TorusGeometry(0.026, 0.0024, 6, 24), steel, [0, -0.026, 0]);
  for (let i = -1; i <= 1; i++) {
    const key = new T.Group();
    key.position.set(i * 0.011, -0.05, i * 0.003);
    key.rotation.set(i * 0.19, -i * 0.4, i * 0.37 + 0.07);
    keys.add(key);
    const metal = i ? brass : steel;
    mesh(key, new T.TorusGeometry(0.009, 0.003, 5, 12), metal, [0, -0.008, 0]);
    box(key, [0, -0.038, 0], [0.008, 0.045, 0.004], metal);
    for (const h of [0.043, 0.055]) box(key, [0.005, -h, 0], [0.009, 0.006, 0.004], metal);
  }
  rounded(keys, [0.031, -0.058, -0.01], [0.025, 0.059, 0.006], 0.003, material(0x299d99)).rotation.z = 0.48;
  return finishProp(keys);
}

/** The rig is scaled to metres before this is called. Seat it in actor space, independent
 * of the courtyard's translation and yaw. No standing idle may overwrite the leg pose. */
export function createLandlordCourtyard(root: T.Group, model: T.Object3D, loadAccessories = typeof window !== "undefined", earbudAsset?: string, lateralSeat = 0, ergonomics: "A"|"B"|"C" = "C") {
  // Capture Tuấn's original hand/arm bind before generating the body seat pose.
  root.updateWorldMatrix(true, true);
  const bone = (name: string) => model.getObjectByName(name)!;
  function arms(side: "l" | "r") {
    const upper = bone(`upperarm_${side}`), fore = bone(`lowerarm_${side}`), hand = bone(`hand_${side}`);
    if (!(upper instanceof T.Bone && fore instanceof T.Bone && hand instanceof T.Bone)) return null;
    return { ...createLandlordArmPose(root, { upper, fore, hand }, side), fingers: landlordFingers(hand, side, model) };
  }
  const left = arms("l"), right = arms("r");
  root.remove(model);
  const clip = sitClip(model, SEAT_HEIGHT);
  root.add(model);
  if (!clip) return null;
  const updateSkinLight = attachLandlordSkinLight(model);
  const face = attachLandlordFace(model);
  const contextualHead = createLandlordHeadCue();
  const bodyActing = createLandlordBodyActing();
  let allowHeadCues = true;
  const lips = createLandlordViseme();
  const eyeFocus = new T.Vector3();
  let lastFaceTime=-Infinity;
  const pose = new T.AnimationMixer(model);
  // Keep arm DOFs owned by the anatomical solver. Mixing the generic seat
  // arm tracks with IK would bring the previous wrist orientation back.
  clip.tracks = clip.tracks.filter(({ name }) => !/^(?:upperarm|lowerarm|hand|tuan_.+)_[lr]\.quaternion$/.test(name));
  pose.clipAction(clip).play();
  pose.update(0);
  root.updateWorldMatrix(true, true);

  const local = (node: T.Object3D, out: T.Vector3) => root.worldToLocal(node.getWorldPosition(out));
  const hip = local(bone("thigh_l"), new T.Vector3()).lerp(local(bone("thigh_r"), new T.Vector3()), 0.5);
  const desktopLift = ergonomics === "A" ? 0 : ergonomics === "B" ? .055 : .047;
  const raised = desktopLift > 0;
  const furniture = createLandlordFurniture(SEAT_HEIGHT, desktopLift);
  const { chair, desk, drawer, door } = furniture;
  const ledger = rentLedger(), keys = keyRing();
  const carriedKeys=new T.Group();
  const looseKeys=keyRing();
  looseKeys.name="Tuan_LooseKeys";
  carriedKeys.add(looseKeys);
  carriedKeys.name="Tuan_CarriedRoomKeys";
  carriedKeys.visible=false;
  const page=new T.Group();
  page.name="Tuan_LedgerPage";
  page.position.set(0,.007,0);
  const paperSurface=new T.MeshStandardMaterial({color:0xfff0cf,roughness:.92,side:T.DoubleSide});
  const writtenSurface=new T.MeshStandardMaterial({color:0x818784,roughness:.95,side:T.DoubleSide});
  const pageShape=new T.PlaneGeometry(.138,.186);
  pageShape.rotateX(-Math.PI/2);pageShape.translate(.071,0,0);
  page.add(new T.Mesh(pageShape,paperSurface));
  for(let i=0;i<7;i++)box(page,[.073,.0008,.063-i*.019],[.104,.0003,.0012],writtenSurface,false);
  ledger.add(page);page.visible=false;
  const ledgerAt=new T.Vector3();
  const phone = new T.Group(), cigarette = makeLandlordCigarette();
  phone.name = "Tuan_WhitePhone";
  const phoneScreen = loadAccessories ? loadLandlordPhone(phone) : undefined;
  chair.position.set(hip.x, 0, hip.z + .039);
  desk.position.set(hip.x - .22, 0, hip.z + .52);
  // The book is open on the desk, no longer tracking the hands.
  ledger.position.set(desk.position.x - .12, .747+desktopLift, desk.position.z + .076);
  ledger.rotation.y = -.12;
  keys.position.set(desk.position.x - .37, .739+desktopLift, desk.position.z - .092);
  keys.rotation.set(-Math.PI / 2, 0, .37);
  const chairDepthOffset = -.069;
  const feet = ["foot_l", "foot_r"].map(name => {
    const foot = local(bone(name), new T.Vector3());
    foot.z += chairDepthOffset;
    return foot;
  });
  const sandals = makeLandlordSlides(feet);
  const fixtures = new T.Group();
  fixtures.name="Tuan_FixedFurniture";
  fixtures.add(chair,desk,ledger,keys);
  root.add(fixtures,phone,cigarette,sandals,carriedKeys);
  function pinFixtures(parent:T.Object3D){
    // The local layout and exact seated coordinate are invariant. Detach
    // furniture from the walking actor rather than duplicating the scene.
    fixtures.position.copy(root.position);
    fixtures.quaternion.copy(root.quaternion);
    parent.add(fixtures);
  }
  const fixedWorld = new T.Vector3();
  const shoeShadows = new T.Group();
  if (typeof document !== "undefined") {
    const mat = contactMaterial(.54);
    for (const foot of feet) {
      contact(shoeShadows, foot.x, .008, foot.z + .054, .17, .32, mat);
    }
    root.add(shoeShadows);
  }
  chair.position.x += lateralSeat;
  model.position.x += lateralSeat;
  sandals.position.x = shoeShadows.position.x = lateralSeat;
  // Chair depth is set from shirt-to-desk clearance; drawer travel starts there,
  // rather than pretending the original chair never moved.
  const chairHomeZ = chair.position.z + chairDepthOffset, modelHomeZ = model.position.z + chairDepthOffset;
  const seat = createLandlordChairClearance(chair.position.x - desk.position.x, chairHomeZ - desk.position.z);
  const workingEdge = desk.position.z - LANDLORD_DESK.depth * .5;
  const deskTop = desk.position.y + LANDLORD_DESK.height + desktopLift;
  const forearmDatum = deskTop - desktopLift*.72;
  const coffee = createLandlordCoffee(desk.position,deskTop,loadAccessories);
  fixtures.add(coffee.cup);
  const head = bone("head"), neck = bone("neck_01"), chest = bone("spine_03");
  const cancelEarbuds = head && loadAccessories ? loadLandlordEarbuds(head, earbudAsset) : undefined;
  const refitEarbud = head && right ? createLandlordEarbudGesture(root, head, right) : undefined;
  const eyeHeight = head ? local(head, new T.Vector3()).y + .046 : 1.18;
  const delta = new T.Quaternion(), rotation = new T.Euler(0, 0, 0, "YXZ");
  const actor = root.getWorldQuaternion(new T.Quaternion());

  function swivel(joint: T.Object3D) {
    const rest = joint.quaternion.clone();
    const axes = joint.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(actor);
    const inverse = axes.clone().invert();
    return (pitch: number, yaw: number, roll = 0) => {
      delta.setFromEuler(rotation.set(pitch, yaw, roll));
      joint.quaternion.copy(axes).multiply(delta).multiply(inverse).multiply(rest);
    };
  }
  const look = head && swivel(head), incline = neck && swivel(neck), turn = chest && swivel(chest);
  const spine = bone("spine_01");
  const lean = spine && swivel(spine);
  const up = new T.Vector3(0, 0, 1), aim = new T.Vector3(), smokeAt = new T.Vector3();
  const target = new T.Vector3(), wrist = new T.Vector3(), tapWrist = new T.Vector3();
  const holdingSocket = new T.Object3D();
  holdingSocket.name = "Tuan_PhoneGrip";
  // The authored grip offset comes from the physical silver model fit.
  // It is hand-local; moving the settled hand cannot uncouple the device.
  holdingSocket.position.set(.083195846, -.034227468, .02465677);
  holdingSocket.quaternion.set(.633909787, .090798546, -.256975358, .723793942).normalize();
  if (left) left.hand.add(holdingSocket);
  // Calibrated against the skinned finger pad surfaces after the 15° tilt.
  // Offsets are in the existing grip frame, not added to the hand rotation.
  const gripPosition = new T.Vector3(.09076421, -.04274227, .01863604);
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), T.MathUtils.degToRad(15));
  holdingSocket.quaternion.multiply(tilt);
  const rootInverse = new T.Quaternion(), handSocketRotation = new T.Quaternion();
  const hits = new T.Raycaster();
  hits.far = 1.95;
  const requests = { drawer: 0, door: 0 };
  let shown = { drawer: 0, door: 0, offsetZ: 0 };
  let handling = 0;
  const blockers = [-.42, 0, .42].map(x => {
    const blocker = new T.Object3D();
    blocker.position.set(x, 0, 0);
    desk.add(blocker);
    return blocker;
  });

  const toggle = (part: LandlordFurniturePart) => {
    requests[part] = 1 - requests[part];
    return requests[part] === 1;
  };
  function findPart(origin: T.Vector3, direction: T.Vector3) {
    desk.updateWorldMatrix(true, true);
    hits.set(origin, direction);
    const hit = hits.intersectObject(desk, true)[0]?.object;
    for (let node = hit as T.Object3D | undefined; node && node !== desk; node = node.parent ?? undefined) {
      if (node === drawer) return "drawer";
      if (node === door) return "door";
    }
    return null;
  }
  const leftPalm = new T.Vector3(0, .32, -.95).normalize();
  const leftReach = new T.Vector3(-.87, .15, .46).normalize();
  const rightIdlePalm = new T.Vector3(.46, -.73, .20).normalize();
  const rightIdleReach = new T.Vector3(.81, .12, .57).normalize();
  const rightPalm = new T.Vector3(), rightReach = new T.Vector3();
  const elbowBlend=new T.Vector3();
  const cupElbow = new T.Vector3(-.80,-1,.22);
  const deskElbow = new T.Vector3(-.30,-1,.54);
  const filterGrip = new T.Vector3(-.086, .005, .012);
  const smokeOut = new T.Vector3(-.56, -.08, .83).normalize();
  const smokePalmar = new T.Vector3(.90, -.11, -.41).normalize();
  const smokeReach = new T.Vector3(.61, .60, .41).normalize();
  const sipTarget=createSipTarget(model,head);
  const sipMouth = new T.Vector3(), mouth = new T.Vector3(), touch = new T.Vector3(), fingerTip = new T.Vector3();
  const smokeGrip = new T.Vector3(.075, .025, .02);
  const wristWorld = new T.Vector3();
  const e = new T.Euler();
  const trackAttention = createLandlordAttention();
  let bearing = 0, resumeBrowse = 1;
  const holdKey = new T.Vector3(), keySocket = new T.Vector3(), keyDelta = new T.Vector3();
  const keyPalm = new T.Vector3(.75,-.26,-.61).normalize();
  const keyReach = new T.Vector3(.48,.12,.87).normalize();
  const keyVertical = new T.Vector3(0,-1,0), keyZAxis = new T.Vector3(0,0,1);
  const keyBladeLength=.052;
  const lockAxis = new T.Vector3(), bladeBase = new T.Quaternion();
  const hangingKeys = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI*.5);
  const keyHandQ = new T.Quaternion(), keyFixQ = new T.Quaternion();
  const handGripLocal = (bone("tuan_middle_01_r")?.position.clone()??new T.Vector3(-1,0,0))
    .normalize().multiplyScalar(.069).add(new T.Vector3(0,-.016,0));
  const stem = new T.Mesh(new T.BoxGeometry(.005,keyBladeLength,.007),new T.MeshStandardMaterial({color:0xb38b4c,roughness:.38,metalness:.8}));
  stem.name="Tuan_ActiveKeyBlade"; stem.position.set(0,-keyBladeLength*.5,0); stem.visible=false;carriedKeys.add(stem);
  const handGripWorld = () => right?.hand.localToWorld(holdKey.copy(handGripLocal));
  function updateCarriedKey(carrying:boolean, lockStrength=0, twist=0) {
    keys.visible=!carrying;
    carriedKeys.visible=carrying;
    if(!carrying||!right)return;
    handGripWorld();
    root.worldToLocal(carriedKeys.position.copy(holdKey));
    root.getWorldQuaternion(rootInverse).invert();
    right.hand.getWorldQuaternion(keyHandQ);
    const carried=bladeBase.copy(rootInverse).multiply(keyHandQ).multiply(keyFixQ.setFromAxisAngle(keyZAxis,1.57));
    // The hand socket and inserted blade still share their existing axis.
    // Only the selected key turns in the lock. The ring must hang from
    // its eye, not drive every spare through the metal door as well.
    looseKeys.quaternion.copy(carried);
    stem.visible=lockStrength>.68;
    if(lockStrength>0){
      // The blade remains attached to the fingers while the hand solves for
      // the lock. The same mechanism is used for the return turn.
      // Storeroom panel faces east (+X); the key enters toward -X.
      looseKeys.quaternion.slerp(keyFixQ.copy(rootInverse).multiply(hangingKeys),
        T.MathUtils.smoothstep(lockStrength,0,.68));
      lockAxis.set(-1,0,0).applyQuaternion(rootInverse);
      keyFixQ.setFromUnitVectors(keyVertical,lockAxis);
      carried.slerp(keyFixQ,lockStrength).premultiply(keyFixQ.setFromAxisAngle(lockAxis,twist));
    }
    carriedKeys.quaternion.copy(carried);
    looseKeys.quaternion.premultiply(keyFixQ.copy(carried).invert());
  }
  function update(dt: number, time: number, speaking: boolean, engaged = speaking, playerPos?: T.Vector3, timeOfDay = 14, night = 0, rain = 0, voiceTime?: number, voiceId?: string, deskAction?: {kind:string;seconds:number}, keyPose?:LandlordKeysVisual) {
    if (dt <= 0) return;
    updateSkinLight(night, rain);
    const keyBeat=keyPose?.seatBeat??0;
    const keyReachWeight=T.MathUtils.smoothstep(keyBeat,.02,.64);
    const readingLedger=deskAction?.kind==="ledger"&&!engaged;
    const bookTurn=readingLedger ? T.MathUtils.smoothstep(deskAction.seconds,2.65,3.77) : 0;
    page.visible=readingLedger;
    page.rotation.z=Math.PI*bookTurn;
    phone.visible=Boolean(loadAccessories)&&!readingLedger;
    if(previousAway){resetSlidePose();previousAway=null;}
    sandals.visible=true;
    shoeShadows.visible=true;
    if (playerPos) root.worldToLocal(target.copy(playerPos));
    const distance = Math.hypot(target.x, target.z);
    const focus = trackAttention(dt, distance, target.z, !!playerPos, speaking, engaged);
    const {gaze: attention, speech, attending: noticesAlex} = focus;
    bearing = T.MathUtils.damp(bearing, T.MathUtils.clamp(Math.atan2(target.x, target.z), -1.0, 1.0), 5, dt);
    const yaw = bearing * attention;
    const action = landlordRoutine(time, attention);
    const call = landlordCallPose(deskAction?.kind,deskAction?.seconds,engaged||speaking);
    if(call.active)Object.assign(action,{tap:call.touch,smoking:0,phone:1,scroll:0,stroke:.5,cigarette:0});
    const sipping=coffee.ready&&deskAction?.kind==="coffee"&&!engaged&&!speaking;
    if(sipping||coffee.returning||keyBeat>0)Object.assign(action,{tap:0,smoking:0,phone:0,scroll:0,cigarette:0});
    // A swipe can already be in progress when the glass docks. Let the
    // released hand ease back to the screen instead of snapping there.
    resumeBrowse = sipping || coffee.returning ? 0 : Math.min(1,resumeBrowse+dt/.65);
    const freeHand = T.MathUtils.smoothstep(resumeBrowse,0,1);
    action.phone *= freeHand;
    const authoredHead = contextualHead(dt, engaged, speaking, voiceId, voiceTime);
    const acting = bodyActing(dt,engaged,speaking,voiceId,voiceTime);
    const pitch = ((readingLedger ? .61 : sipping ? .31 : .47) - (readingLedger?0:action.smoking) * .27) * (1 - attention)
      - attention * Math.atan2(.30, Math.max(1, distance))
      + (allowHeadCues ? authoredHead : 0) + call.pitch;
    const prev = shown;
    shown = seat.update(dt, requests);
    chair.position.z = chairHomeZ + shown.offsetZ;
    model.position.z = modelHomeZ + shown.offsetZ;
    sandals.position.z = shoeShadows.position.z = shown.offsetZ;
    furniture.setOpen(shown.drawer, shown.door);
    const movingDoor = Math.abs(shown.door - prev.door);
    const movingDrawer = Math.abs(shown.drawer - prev.drawer);
    handling = T.MathUtils.damp(handling, movingDoor + movingDrawer > .001 ? 1 : 0, 10, dt);
    const movingPart = movingDoor > movingDrawer ? door : drawer;
    const motionLean = handling * (movingPart === door ? .26 : .12);
    const breath = (1 - attention) * (Math.sin(time * 1.60) * .010 + Math.sin(time * .53) * .004);
    // Pulling the shoulders upright to look at Alex puts the glass outside
    // the reachable IK arc on one flank. Keep seated support, shifting the
    // acknowledgement to neck/head while the right hand owns a prop.
    const torso = attention * .12 * (1-call.reach) * freeHand;
    lean?.(.214 - .019*torso + breath*.24, 0);
    turn?.((.141 + breath)*(1-torso) + motionLean, bearing * torso * .20 -.12 * handling + breath * .32, .003 * acting.stance);
    const neckTurn = yaw + .20 * bearing * (attention - torso);
    incline?.(pitch * .32, neckTurn * .26);
    look?.(pitch * .68, neckTurn * .54);

    let screenSlide: number | null = null;
    let screenTap: { x: number; y: number } | null = null;
    if (left && right) {
      const refit = refitEarbud?.update(dt,call.active ? call.elapsed : undefined,handling>.02) ?? 0;
      if(refit)Object.assign(action,{tap:0,smoking:0,phone:0,scroll:0,cigarette:0});
      const browseWave = .5 + .5 * Math.sin(time * 1.15);
      const point = call.active ? call.reach * (1-handling) : T.MathUtils.smoothstep(browseWave, .29, .75) * (1 - attention) * Number(!readingLedger)
        * action.phone * (1 - handling);
      left.solve(wrist.set(.109 + lateralSeat, (raised ? deskTop+.042 : deskTop+.059) - attention * .010 * (1-call.reach), workingEdge + (raised ? .199 : .229) + shown.offsetZ), leftPalm, leftReach);
      left.fingers?.apply(readingLedger ? .35 : .96, 0, 0);
      // Socket translation is authored in model metres; keep grip offsets
      // invariant when the existing actor height normalization is applied.
      left.hand.getWorldScale(wristWorld);
      holdingSocket.position.copy(gripPosition).divide(wristWorld);
      local(holdingSocket, phone.position);
      root.getWorldQuaternion(rootInverse).invert();
      holdingSocket.getWorldQuaternion(handSocketRotation);
      phone.quaternion.copy(rootInverse.multiply(handSocketRotation));
      // Plane target in the *actual* loaded iPhone mesh, rather than a
      // second independently positioned phone graphic.
      const glass = phone.userData.tapGlass as { front: number; minX: number; maxX: number; minY: number; maxY: number } | undefined;
      const glassZ = glass?.front ?? .0062;
      const tapHome = raised ? -.016 : -.040;
      const minuteGesture = T.MathUtils.euclideanModulo(time,52);
      // Turn one idle touch into a Like only when the currently painted
      // action row falls within the approved reach envelope.
      const likeIntent = call.active ? 0 : T.MathUtils.smoothstep(minuteGesture,.45,.83)
        * (1-T.MathUtils.smoothstep(minuteGesture,1.57,1.95));
      const likeY = likeIntent > .01 && action.scroll < .01
        ? phoneScreen?.likeTargetY(tapHome,.017) : undefined;
      const tapY = T.MathUtils.lerp(tapHome,likeY ?? tapHome,likeIntent)
        + (action.stroke - .5) * .021 * T.MathUtils.smoothstep(action.scroll, 0, .20);
      const screenX = glass ? T.MathUtils.clamp(.013, glass.minX + .008, glass.maxX - .008) : .013;
      const screenY = glass ? T.MathUtils.clamp(tapY, glass.minY + .008, glass.maxY - .008) : tapY;
      aim.set(0, 0, -1).applyQuaternion(phone.quaternion);
      rightPalm.copy(rightIdlePalm).lerp(aim, point * .79).lerp(smokePalmar, action.smoking).normalize();
      rightReach.copy(rightIdleReach).lerp(smokeReach, action.smoking).normalize();
      const reaching = T.MathUtils.smoothstep(point, .32, .82);
      tapWrist.set(-.248 + lateralSeat, forearmDatum + (raised ? .079 : .057), workingEdge + (raised ? .097 : .094) + shown.offsetZ)
        .lerp(wrist.set(-.135 + lateralSeat, forearmDatum + (raised ? .083 : .084) + speech*.003, workingEdge + (raised ? .186 : .205) + shown.offsetZ), reaching);
      if (right.fingers && point > .001) {
        // Aim the settled *hover* shape once; the tapping shape below
        // changes the index hinges, not the wrist target. A small lift keeps
        // the fingers away from the edge during the approach/withdrawal.
        phone.localToWorld(touch.set(screenX, screenY, glassZ + (raised ? .0075 : .0008) + .030 * (1-point)));
        root.worldToLocal(touch);
        for (let i = 0; i < 7; i++) {
          right.solve(tapWrist, rightPalm, rightReach, 0, 5);
          right.fingers.apply(0, point, 0);
          right.fingers.tipOffset(fingerTip);
          right.hand.localToWorld(fingerTip);
          root.worldToLocal(fingerTip);
          aim.copy(touch).sub(fingerTip).clampLength(0, .075).multiplyScalar(point*.63);
          const supportedY = tapWrist.y;
          tapWrist.add(aim);
          tapWrist.y = T.MathUtils.clamp(T.MathUtils.lerp(supportedY, tapWrist.y, reaching), forearmDatum + (raised ? .071 : .075), forearmDatum + (raised ? .104 : .101));

        }
      }
      // In transit, approach from the front of the display and retreat
      // before descending. A direct diagonal from the new low wrist home
      // intersects the lower edge as the forearm rotates.
      aim.set(0, 0, 1).applyQuaternion(phone.quaternion);
      tapWrist.addScaledVector(aim, .057 * Math.sin(Math.PI * T.MathUtils.clamp(point,0,1)));
      head.localToWorld(mouth.set(0, -.008, .081));
      root.worldToLocal(mouth);
      smokeAt.copy(mouth).addScaledVector(smokeOut, .022).sub(smokeGrip);
      const smoking = readingLedger ? 0 : action.smoking * (1 - handling);
      tapWrist.lerp(smokeAt, smoking);
      // Withdraw around the *outside* of the phone before lowering from
      // the mouth; a straight return clips the left hand's held display.
      const cigaretteArc = Math.sin(Math.PI * smoking);
      tapWrist.x -= .110 * cigaretteArc;
      tapWrist.z -= .013 * cigaretteArc;
      const grasp = movingPart === door ? wrist.set(.34, .432, -.05) : wrist.set(-.38, .609, -.05);
      movingPart.localToWorld(grasp);
      root.worldToLocal(grasp);
      tapWrist.lerp(grasp, handling * .81);
      if(readingLedger && handling<.1){
        ledger.localToWorld(ledgerAt.set(.070*Math.cos(Math.PI*bookTurn),.085+Math.sin(Math.PI*bookTurn)*.068,-.067));
        root.worldToLocal(ledgerAt);
        const reach=T.MathUtils.smoothstep(deskAction.seconds,1.96,2.52) *
          (1-T.MathUtils.smoothstep(deskAction.seconds,3.84,4.52));
        tapWrist.lerp(ledgerAt,reach*.67);
        // Arc over the near desk edge on entry and withdrawal.
        tapWrist.y+=.004 + .022 * 4 * reach * (1-reach);
      }
      // Cup and straw targets live in the fixed fixture frame, so visible
      // furniture remains fixed while the actor leaves or returns.
      if (sipping || coffee.returning) root.worldToLocal(sipTarget(sipMouth));
      const drinking=coffee.update(dt,coffee.ready?deskAction?.kind:undefined,deskAction?.seconds??0,engaged||speaking||handling>.02,sipMouth);
      const explaining = acting.arm * attention * (1-handling) * (1-drinking.reach);
      tapWrist.lerp(drinking.wrist, drinking.reach).addScaledVector(explainingOffset, explaining);
      rightPalm.lerp(drinking.palm,drinking.align).normalize();
      rightReach.lerp(drinking.direction,drinking.align).normalize();
      rightPalm.lerp(explainingPalm, explaining*.8).normalize();
      rightReach.lerp(explainingReach, explaining*.9).normalize();
      if(keyReachWeight>0){
        keys.getWorldPosition(keySocket);
        root.worldToLocal(keySocket);
        keySocket.y+=.023 + (keyPose?.lowering?0:T.MathUtils.smoothstep(keyBeat,.64,1)*.045);
        tapWrist.lerp(keySocket.addScaledVector(keyReach,-.071),keyReachWeight);
        right.solve(tapWrist,keyPalm,keyReach,.72,5,deskElbow,1-keyReachWeight);
        right.fingers?.apply(.76*T.MathUtils.smoothstep(keyBeat,.47,.77),0,0);
      } else if (refit && refitEarbud) refitEarbud.apply(refit,tapWrist,rightPalm,rightReach,deskElbow);
      else {
        if(drinking.reach>0) {
          right.solve(tapWrist,rightPalm,rightReach,0,5,elbowBlend.copy(deskElbow).lerp(cupElbow,T.MathUtils.smoothstep(drinking.reach,0,.42)),1);
          right.orientGrip(drinking.rotation,drinking.align);
        } else right.solve(tapWrist,rightPalm,rightReach,Math.max(handling, action.smoking),5,deskElbow,1-reaching);
        right.fingers?.apply(.20 * action.smoking, point, action.tap, (1 - point) * (1 - handling) * (1 - smoking)*(1-drinking.reach));
        if(drinking.open>0) right.fingers?.wrapCup(drinking.open,drinking.grip);
      }
      if (right.fingers && glass && point > .20 && handling < .02 && smoking < .02) {
        const activation=T.MathUtils.smoothstep(Math.max(action.tap, action.scroll), .16, .74) * T.MathUtils.smoothstep(point, .75, .94);
        let clearance=right.fingers.settleOnGlass(phone,glass,activation,raised);
        // At this desk height a bounded finger curl can occasionally run out
        // of space. Back the wrist off by that measured error and let the
        // finger retry, rather than allowing it through the glass.
        if(raised && Number.isFinite(clearance) && clearance<0){
          aim.set(0,0,1).applyQuaternion(phone.quaternion);
          for(let i=0;i<3&&clearance<0;i++){
            tapWrist.addScaledVector(aim,Math.min(.006,.00065-clearance));
            right.solve(tapWrist,rightPalm,rightReach,0,5,deskElbow,1-reaching);
            right.fingers.apply(0,point,action.tap,1-point);
            clearance=right.fingers.settleOnGlass(phone,glass,activation,true);
          }
        }
        const indexPadOnGlass = right.fingers.glassContact(fingerTip);
        if (indexPadOnGlass && activation > .30 && clearance >= -.0009 && clearance < .0019
          && fingerTip.x > glass.minX && fingerTip.x < glass.maxX
          && fingerTip.y > glass.minY && fingerTip.y < glass.maxY) {
          const screenFraction = (fingerTip.y - glass.minY) / (glass.maxY - glass.minY);
          if (action.scroll > .16) screenSlide = screenFraction;
          else if (action.tap > .64 && likeIntent > .9 && likeY !== undefined) screenTap = {x:(fingerTip.x-glass.minX)/(glass.maxX-glass.minX), y:screenFraction};
        }
      }
      right.hand.localToWorld(cigarette.position.copy(filterGrip));
      root.worldToLocal(cigarette.position);
      cigarette.visible = !readingLedger && action.cigarette * (1 - handling) > .2;
      // The roll meets the grip socket and tips toward his lips.
      aim.copy(cigarette.position).sub(mouth).normalize().lerp(smokeOut, 1 - action.smoking).normalize();
      cigarette.quaternion.setFromUnitVectors(up, aim);
    } else {
      phone.position.set(desk.position.x + .25, deskTop+.010, desk.position.z - .10);
      phone.quaternion.setFromEuler(e.set(-Math.PI / 2, 0, 0));
      cigarette.visible = false;
    }
    updateCarriedKey(!!keyPose&&(keyPose.lowering ? keyPose.carrying&&keyBeat<.77 : keyPose.carrying||keyBeat>.69));
    phoneScreen?.update(dt, distance, timeOfDay, night, screenSlide, screenTap, readingLedger || sipping || !!noticesAlex || handling > .02, call);
    const interval = engaged || distance < 3.5 ? 0 : distance < 11 ? 1/15 : .4;
    if(face && (time < lastFaceTime || time-lastFaceTime >= interval)){
      lastFaceTime=time;
      (readingLedger?ledger:sipping?coffee.cup:phone).getWorldPosition(eyeFocus);
      if(playerPos) eyeFocus.lerp(playerPos,T.MathUtils.smoothstep(attention,.16,.8));
      face.update(time,attention,sampleLandlordViseme(voiceId,voiceTime,lips),speaking,eyeFocus,voiceId,voiceTime,engaged,readingLedger?"focused":undefined);
    }
  }
  const pocket = new T.Vector3(), pocketWrist = new T.Vector3();
  const slideBindings = sandals.children.map((shoe,i)=>({
    shoe, foot:bone(i===0?"foot_l":"foot_r"), bind:new T.Matrix4(),
    p:shoe.position.clone(),q:shoe.quaternion.clone(),s:shoe.scale.clone(),
  }));
  const shoeMatrix=new T.Matrix4(), inverseRoot=new T.Matrix4();
  const resetSlidePose=()=>{for(const {shoe,p,q,s} of slideBindings){shoe.position.copy(p);shoe.quaternion.copy(q);shoe.scale.copy(s);}};
  function poseSlides(){
    root.updateWorldMatrix(true,true);inverseRoot.copy(sandals.matrixWorld).invert();
    for(const {shoe,foot,bind} of slideBindings){
      if(!foot)continue;
      shoeMatrix.copy(inverseRoot).multiply(foot.matrixWorld).multiply(bind).decompose(shoe.position,shoe.quaternion,shoe.scale);
    }
  }
  let previousAway:string|null=null;
  const explainingOffset = new T.Vector3(-.033,.132,.006);
  const explainingPalm = new T.Vector3(.56,.49,.66).normalize();
  const explainingReach = new T.Vector3(.50,.51,.69).normalize();
  const standingWrist = new T.Vector3();
  const rightActingBones = ["upperarm_r","lowerarm_r","hand_r","tuan_fore_twist_1_r","tuan_fore_twist_2_r","tuan_fore_twist_3_r"]
    .flatMap(n=>{const joint=bone(n);return joint?[{joint,base:new T.Quaternion()}]:[];});
  const stoodHead = new T.Vector3(), actorQ = new T.Quaternion(), layerQ = new T.Quaternion();
  const worldSide = new T.Vector3(), worldFwd = new T.Vector3();
  let awayLookPitch = 0, awayLookYaw = 0;
  const applyWorldLayer = (joint:T.Object3D | undefined, axis:T.Vector3, angle:number) => {
    if (!joint?.parent || Math.abs(angle) < 1e-6) return;
    joint.parent.getWorldQuaternion(layerQ).invert();
    stoodHead.copy(axis).applyQuaternion(layerQ);
    joint.quaternion.premultiply(layerQ.setFromAxisAngle(stoodHead,angle)).normalize();
  };
  function animateAway(mode:"rise"|"walk"|"idle"|"sit", progress:number, _dt:number,time:number, speaking:boolean, engaged:boolean, player:T.Vector3, night:number, rain:number, voiceTime?:number,voiceId?:string,keyPose?:LandlordKeysVisual){
    updateSkinLight(night,rain);
    previousAway=mode;
    coffee.reset();
    resumeBrowse = 1;
    refitEarbud?.reset();
    page.visible=false;
    cigarette.visible=false;
    const sliding = mode==="rise"?T.MathUtils.smoothstep(progress,0,.26):mode==="sit"?1-T.MathUtils.smoothstep(progress,.74,1):1;
    chair.position.z=chairHomeZ+shown.offsetZ-LANDLORD_CHAIR_PATROL_TRAVEL*sliding;
    poseSlides();
    sandals.visible=true;
    shoeShadows.visible=false;
    phone.visible=loadAccessories&&(mode==="rise"&&progress<.38);
    if(phone.visible&&left){
      const hip=bone("thigh_l");
      if(hip) root.worldToLocal(hip.getWorldPosition(pocket));
      pocket.x+=.10;pocket.y+=.15;pocket.z+=.06;
      local(left.hand,pocketWrist);
      pocketWrist.lerp(pocket,T.MathUtils.smoothstep(progress,.05,.38));
      left.solve(pocketWrist,leftPalm,leftReach);
      left.fingers?.apply(.96,0,0);
      local(holdingSocket,phone.position);
      root.getWorldQuaternion(rootInverse).invert();
      phone.quaternion.copy(rootInverse.multiply(holdingSocket.getWorldQuaternion(handSocketRotation)));
    }
    const acting=bodyActing(_dt,mode==="idle"&&engaged,speaking,voiceId,voiceTime);
    const cue=contextualHead(_dt,mode==="idle"&&engaged,speaking,voiceId,voiceTime);
    if(mode==="idle"){
      root.getWorldQuaternion(actorQ);
      worldSide.set(1,0,0).applyQuaternion(actorQ);
      worldFwd.set(0,0,1).applyQuaternion(actorQ);
      // The standing base pose writes these joints every frame. Shift the
      // torso/shoulder over the supporting side without moving foot plants.
      // The living driver already turns the feet toward Alex. Retain at
      // most 14° of shoulder bias toward the lock; no turn when the two
      // directions coincide. Do not write to root or the key/lock IK.
      const toAlex=Math.atan2(player.x-root.position.x,player.z-root.position.z);
      const workYaw=engaged ? .24*Math.sin(LANDLORD_KEY_FACING-toAlex)*acting.workBias : 0;
      applyWorldLayer(spine,yAxis,workYaw*.42);
      applyWorldLayer(chest,yAxis,workYaw*.58);
      applyWorldLayer(spine,worldFwd,acting.stance*.065);
      applyWorldLayer(chest,worldFwd,acting.stance*-.028);
      applyWorldLayer(bone("clavicle_r"),worldFwd,-acting.arm*.060);
      if(right&&acting.arm>.004){
        local(right.hand,standingWrist);
        const scale=T.MathUtils.smoothstep(acting.arm,.004,.22);
        for(const {joint,base} of rightActingBones)base.copy(joint.quaternion);
        standingWrist.lerp(wrist.set(standingWrist.x-.032, standingWrist.y+.26, standingWrist.z+.17), acting.arm);
        right.solve(standingWrist,explainingPalm,explainingReach,1,5);
        for(const {joint,base} of rightActingBones)joint.quaternion.slerp(base,1-scale);
        right.fingers?.apply(.23*scale,.055*scale,0,.35*scale);
      }
      root.worldToLocal(eyeFocus.copy(player));
      if(head) local(head,standingWrist);
      eyeFocus.sub(standingWrist);
      awayLookYaw=T.MathUtils.damp(awayLookYaw,engaged?T.MathUtils.clamp(Math.atan2(eyeFocus.x,eyeFocus.z),-.42,.42):0,6,_dt);
      awayLookPitch=T.MathUtils.damp(awayLookPitch,engaged?T.MathUtils.clamp(-Math.atan2(eyeFocus.y,Math.hypot(eyeFocus.x,eyeFocus.z)),-.19,.13):0,6,_dt);
      // Counter-rotate the neck/head pair to keep his eyes on Alex, not
      // the lock. The gesture is authored independently of the mouth.
      const lookYaw=awayLookYaw-workYaw;
      if (neck) {
        applyWorldLayer(neck,yAxis,lookYaw*.37);
        applyWorldLayer(neck,worldSide,awayLookPitch*.33);
      }
      if (head) {
        applyWorldLayer(head,yAxis,lookYaw*.63);
        applyWorldLayer(head,worldSide,awayLookPitch*.67 + (allowHeadCues ? cue : 0));
      }
    }
    if(keyPose?.carrying&&right&&mode==="idle"&&keyPose.keyhole&&keyPose.lockBeat>=0&&!engaged){
      const beat=landlordKeyBeat(keyPose.lockBeat);
      const towardHandle=keyPose.handle ? beat.handle : 0;
      const reachStrength=Math.max(beat.reach,towardHandle);
      if(reachStrength>.005){
        root.getWorldQuaternion(actorQ);
        worldSide.set(1,0,0).applyQuaternion(actorQ);
        applyWorldLayer(spine,worldSide,reachStrength*.20);
        applyWorldLayer(chest,worldSide,reachStrength*.10);
        local(right.hand,standingWrist);
        keySocket.copy(keyPose.keyhole);
        // Blade enters wall from the east; give the thumb a short stand-off.
        keySocket.x+=keyBladeLength-.006;
        if(keyPose.handle&&towardHandle>0)keySocket.lerp(keyPose.handle,towardHandle);
        root.worldToLocal(keySocket);
        keyReach.set(-1,0,0).applyQuaternion(root.getWorldQuaternion(rootInverse).invert());
        keyPalm.set(.22,.72,-.66).normalize();
        standingWrist.lerp(keyDelta.copy(keySocket).addScaledVector(keyReach,-.072),reachStrength);
        for(let i=0;i<8;i++){
          right.solve(standingWrist,keyPalm,keyReach,.82,5);
          right.fingers?.apply(.83,0,0);
          handGripWorld();
          root.worldToLocal(holdKey);
          keyDelta.copy(keySocket).sub(holdKey);
          if(keyDelta.lengthSq()<.000001||i===7)break;
          standingWrist.addScaledVector(keyDelta.clampLength(0,.065),reachStrength*.83);
        }
        keyPalm.set(.75,-.26,-.61).normalize();
        keyReach.set(.48,.12,.87).normalize();
      }
      updateCarriedKey(true,beat.reach*(1-towardHandle),beat.twist*(1-towardHandle));
    }else updateCarriedKey(!!keyPose?.carrying);
    if(face&&(engaged||time-lastFaceTime>.095)){
      lastFaceTime=time;
      const mood=engaged?undefined:"neutral";
      face.update(time,engaged?1:0,sampleLandlordViseme(voiceId,voiceTime,lips),speaking,
        engaged?player:undefined,voiceId,voiceTime,engaged,mood);
    }
  }
  function actorEyes(out:T.Vector3){return (head??root).getWorldPosition(out).addScaledVector(yAxis,head? .047:eyeHeight);}
  const yAxis=new T.Vector3(0,1,0);
  update(1 / 60, 0, false);
  root.updateWorldMatrix(true,true);
  for(const {shoe,foot,bind} of slideBindings)if(foot) bind.copy(foot.matrixWorld).invert().multiply(shoe.matrixWorld);

  return {
    update, eyeHeight, toggle, findPart, blockers, pinFixtures, animateAway, actorEyes,
    setContextualHeadCues(enabled:boolean){allowHeadCues=enabled;},
    furnitureDistanceSq(point:T.Vector3){return point.distanceToSquared(desk.getWorldPosition(fixedWorld));},
    fixtureVisible(visible:boolean){fixtures.visible=visible;blockers.forEach(b=>{b.visible=visible;});},
    setFurnitureRequests(drawerOpen:boolean,doorOpen:boolean){requests.drawer=Number(drawerOpen);requests.door=Number(doorOpen);},
    /** Localized action chosen by the same ray used to interact. */
    isOpen: (part: LandlordFurniturePart) => !!requests[part],
    dispose() {
      coffee.dispose();
      face?.dispose();
      phoneScreen?.cancel();
      refitEarbud?.dispose();
      cancelEarbuds?.();
      for (const prop of [chair, desk, ledger, keys, phone, cigarette, sandals, shoeShadows, coffee.cup, carriedKeys]) {
        prop.removeFromParent();
        disposeScene(prop);
      }
      fixtures.removeFromParent();
      holdingSocket.removeFromParent();
      pose.stopAllAction();
      pose.uncacheRoot(model);
    },
  };
}
