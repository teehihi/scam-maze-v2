import * as T from "three";
import { createCoffeeFoley } from "../features/testbus/openworld/simulation/landlordCoffeeFoley";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { STORY_NPC_MAP } from "../game/narrative/chapter1/storyCast";
import { buildBoardingHouse } from "../features/testbus/openworld/world/boardingHouse";
import { AtmosphereSystem } from "../features/testbus/openworld/world/AtmosphereSystem";
import { createLandlordCourtyard } from "../features/testbus/openworld/simulation/landlordCourtyard";
import { createLandlordMobility } from "../features/testbus/openworld/simulation/landlordMobility";
import { upgradeHumanMaterials } from "../features/testbus/openworld/simulation/humanRealism";
import { streetClips } from "../features/testbus/openworld/simulation/streetClips";
import { attachLandlordFace, type LandlordMood } from "../features/testbus/openworld/simulation/landlordFace";
import { attachLandlordSkinLight } from "../features/testbus/openworld/simulation/landlordSkinLight";
import { loadLandlordEarbuds } from "../features/testbus/openworld/simulation/landlordPersonalProps";
import { createLandlordViseme } from "../features/testbus/openworld/simulation/landlordVisemes";
import { LANDLORD_KEY_FACING, LANDLORD_STOREROOM, commandLandlordStorage, landlordKeyBeat } from "../features/testbus/openworld/simulation/landlordKeys";
import { byStore, type Branch, type Mode } from "./tuanLabTakes";

export interface ActorFrame {
  mode: Mode;
  branch: Branch;
  hour: number;
  dt: number;
  time: number;
  seconds: number;
  voice?: string;
  lips: boolean;
  cues: boolean;
  mood: LandlordMood;
  gaze: number;
  camera: string;
  running?: boolean;
}

export async function createActorLab(stage: HTMLElement) {
  const anchor = STORY_NPC_MAP.landlord_q10.worldAnchor!;
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/assets/testbus/ow/models/" + anchor.modelFile);
  const clips = await streetClips(anchor.modelFile,gltf.scene,gltf.animations);
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  stage.append(renderer.domElement);
  const camera = new T.PerspectiveCamera(36,1,.02,32);
  const resize = new ResizeObserver(() => {
    const w = Math.max(1,stage.clientWidth), h = Math.max(1,stage.clientHeight);
    camera.aspect = w/h;
    renderer.setSize(w,h,false);
  });
  resize.observe(stage);
  const house = buildBoardingHouse(scene,undefined,true);
  const door = house.storeroom;
  const env = new AtmosphereSystem(scene,renderer,true,undefined,false,true);
  env.state.autoCycle = env.autoWeather = false;
  env.setWeather("clear",{immediate:true});
  env.setReflectorSuppressed(true);
  env.setPrecipitationVisible(false);

  // Same measured fit and glTF clone path as StoryNpcDirector. No save or mission owner.
  const root = new T.Group();
  const model = cloneSkinned(gltf.scene);
  const box = new T.Box3().setFromObject(model,true);
  const scale = anchor.height / (box.max.y-box.min.y);
  model.scale.setScalar(scale);
  model.position.set(-(box.max.x+box.min.x)*scale/2,-box.min.y*scale,-(box.max.z+box.min.z)*scale/2);
  upgradeHumanMaterials(model);
  root.position.set(anchor.x,anchor.y,anchor.z);
  root.rotation.y = anchor.yaw;
  root.add(model);
  scene.add(root);
  const rest = cloneSkinned(model);
  // The manual expression sampler owns a separate copy, not a second writer on
  // the live face. Share decoded geometry / textures, isolate mutable materials.
  const portrait = cloneSkinned(model);
  portrait.traverse(o=>{
    if (o instanceof T.Mesh) o.material = Array.isArray(o.material)
      ? o.material.map(m=>m.clone()) : o.material.clone();
  });
  const court = createLandlordCourtyard(root,model,true);
  if (!court) throw Error("Không nạp được tư thế C");
  const body = createLandlordMobility(model,rest,clips);
  body.captureSeated();
  court.pinFixtures(scene);
  const bust = new T.Group();
  bust.add(portrait);
  scene.add(bust);
  bust.position.set(...LANDLORD_STOREROOM.approach);
  bust.rotation.y = .8;
  const portraitBody = createLandlordMobility(portrait,rest,clips);
  portraitBody.apply({mode:"idle",quiet:true,groundY:bust.position.y});
  const relight = attachLandlordSkinLight(portrait);
  const manual = attachLandlordFace(portrait);
  if (!manual) throw Error("Không tìm thấy khuôn mặt đã duyệt");
  const removeBuds = loadLandlordEarbuds(portrait.getObjectByName("head")!);
  const restMouth = createLandlordViseme();
  const focus = new T.Vector3(), player = new T.Vector3();
  const keyhole = new T.Vector3(), handle = new T.Vector3();
  let doorClock = -1, restoreSeat = false;

  // Rebuild only the door clock for backward scrubs. Forward seek still runs
  // each real latch and hinge transition. This never dispatches a story event.
  function stageDoor(t: number) {
    if (t < doorClock || doorClock < 0) {
      door.requestOpen(false);
      for (let i=0; i<8 && door.state().progress>0; i++) door.step(.12);
      door.setLocked(true);
      doorClock = 0;
    }
    while (doorClock < t) {
      const dt = Math.min(1/60,t-doorClock);
      doorClock += dt;
      commandLandlordStorage(door,landlordKeyBeat(doorClock).operation);
      door.step(dt);
    }
  }

  const effects = createCoffeeFoley();
  const draw = (f: ActorFrame) => {
    const { mode, hour, time, seconds, dt } = f;
    effects.sample(seconds,mode==="coffee" && f.running ? 1 : 0);
    const face = mode === "face", keys = mode === "keys";
    const standing = keys || mode === "listen" || (mode === "story" && byStore(f.branch));
    const talk = mode === "story" || mode === "listen";
    const actor = face ? bust : root;
    root.visible = !face;
    bust.visible = face;
    if (standing) {
      root.position.set(...LANDLORD_STOREROOM.approach);
      root.rotation.y = keys ? LANDLORD_KEY_FACING : .8;
    } else {
      root.position.set(anchor.x,anchor.y,anchor.z);
      root.rotation.y = anchor.yaw;
    }
    if (keys || doorClock > 0) stageDoor(keys ? seconds : 0);
    door.keyholeWorld(keyhole);
    actor.localToWorld(player.set(f.gaze,1.55,1.6));
    const seated = !standing && !face;
    const targetY = seated ? 1.12 : 1.60;
    const view = face ? "face" : f.camera;
    if (keys) {
      camera.position.set(20.73,1.71,-11.89);
      focus.set(19.53,1.34,-13.06);
      camera.fov = 48;
      if (view === "hands") {
        // Frame the closed lock, not the moving leaf as the door swings away.
        focus.set(19.2315,1.15,-13.14);
        camera.position.set(19.5915,1.58,-12.43);
        camera.fov = 35;
      } else if (view === "wide") {
        camera.position.set(21.24,1.5,-11.61);
        focus.y = 1.02;
        camera.fov = 53;
      } else if (view === "face") {
        focus.y = 1.73;
        camera.fov = 24;
      }
    } else {
      const wide = view === "wide", close = view === "face";
      actor.localToWorld(camera.position.set(wide ? .72 : 0,1.55,wide ? 2.28 : 1.55));
      actor.localToWorld(focus.set(0,wide ? (seated ? .73 : .86) : targetY+(close ? (seated ? .02 : 0) : -.13),0));
      camera.fov = wide ? 49 : close ? 18 : 37;
      if (view === "hands") {
        actor.localToWorld(camera.position.set(.59,seated?1.23:1.29,.87));
        actor.localToWorld(focus.set(.015,seated ? .84 : .82,seated ? .29 : 0));
        camera.fov = seated ? 35 : 53;
        if(mode==="coffee") {
          // The phone camera is on the opposite side and cuts off the straw
          // at the top of the lift. Keep the entire right-hand path in view.
          actor.localToWorld(camera.position.set(-.50,1.10,.84));
          actor.localToWorld(focus.set(-.08,.945,.326));
          camera.fov=44;
        }
      }
    }
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    env.state.timeOfDay = hour;
    env.update(0,time,camera.position,camera);
    const {nightFactor,wetness,windStrength} = env.state;
    house.setEnvironment(nightFactor,wetness,windStrength);
    env.updateOutdoorLightPool(house.lightSpecs,camera.position,false);
    court.setContextualHeadCues(f.cues);
    const voice = f.lips ? f.voice : undefined;
    if (face) {
      relight(nightFactor,0);
      manual.update(seconds,1,restMouth,false,player,undefined,undefined,false,f.mood);
    } else if (standing) {
      restoreSeat = true;
      body.apply({mode:"idle",groundY:root.position.y,time,dt,quiet:true});
      court.animateAway("idle",1,dt,time,!!f.voice,talk,player,nightFactor,0,
        voice ? seconds : undefined,voice,{carrying:true,seatBeat:0,lowering:false,
          lockBeat:keys ? seconds : -1,keyhole,handle:door.handleWorld(handle)});
    } else {
      // Direct mode cuts bypass the walking driver’s sit transition.
      if (restoreSeat) {
        body.apply({mode:"rise",progress:0,groundY:root.position.y});
        restoreSeat = false;
      }
      court.update(dt,talk ? time : seconds,!!f.voice,talk,talk ? player : undefined,hour,nightFactor,0,
        voice ? seconds : undefined,voice, talk ? undefined : {kind:mode,seconds});
    }
    renderer.render(scene,camera);
  };

  return { draw, stopEffects:effects.stop, dispose() {
    effects.dispose();
    resize.disconnect();
    manual.dispose(); removeBuds?.(); portraitBody.dispose();
    body.dispose(); court.dispose(); house.dispose(); env.dispose(); renderer.dispose();
    renderer.domElement.remove();
  }};
}
