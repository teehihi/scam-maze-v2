import { createMarketFace, cubOfferBeat } from "./marketFace";
import { landlordTrackId } from "./landlordVisemes";
import { lineVoiceClock } from "../../../chapter1/device/lineVoice";
import { mission03VoiceSeconds, superCubVoiceHoldSeconds } from "../../../chapter1/voice/mission02Voice";
import { i18n } from "../../../../i18n";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import {
  OPEN_WORLD_STORY_NPCS,
  resolveNpcSchedule,
  resolveStoryNpcDialogue,
  type LocalizedPair,
  type StoryNpcDialogueTurn,
  type StoryNpcId,
  type StoryNpcMood,
  type StoryNpcProfile,
  type StoryNpcPropKind,
  type StoryNpcRuntimeContext,
} from "../../../../game/narrative/chapter1/storyCast";
import { disposeScene, material, rounded } from "./scene-kit";
import { attachHumanGroundShadow, type HumanGroundLight } from "./humanGroundShadow";
import { streetClips } from "./streetClips";
import { mission03Lines } from "../../../../game/narrative/chapter1/mission03Lines";
import { createLandlordCourtyard, type LandlordFurniturePart } from "./landlordCourtyard";
import { createLandlordLivingDriver, type LandlordGatePort, type LandlordLivingSnapshot } from "./landlordLivingDriver";
import type { LandlordStoragePort } from "./landlordKeys";
import { createLandlordNavigation } from "./landlordNavigation";
import { createLandlordMobility } from "./landlordMobility";
import type { Solid } from "./boarding";
import type { BoardingGateLayout } from "../world/boardingHouseGate";
import { atMarket, createMarketScene } from "./marketScene";
import type { MarketGuideState } from "./marketGuide";
import {
  createHumanRealismRig,
  upgradeHumanMaterials,
  type HumanActivity,
  type HumanRealismRig,
} from "./humanRealism";
import type { HumanPresenceSystem } from "./humanPresence";
import { initialApproachState, stepApproach, type ApproachConfig, type ApproachState } from "./approachBehavior";

/** Seconds into the driver's goodbye line when he glances at the arriving bus, and when he looks back at Alex. */
export const BUS_GLANCE_WINDOW: readonly [number, number] = [0.6, 2.1];

import { fleetTextureLOD } from "./streetFleetTexture";

export interface ActiveStoryNpcDialogue {
  /** Scripted turns use E to continue and only show choices at decision points. */
  scripted?: boolean;
  npcId: StoryNpcId;
  turn: StoryNpcDialogueTurn;
  /** Currently displayed spoken line (opening line or NPC response to Alex's chosen reply). */
  currentText: LocalizedPair;
  /**
   * Stable recording key of the line being spoken now, or null for subtitle-only lines. A voice
   * player resolves this against its manifest; nothing here loads audio by itself.
   */
  /** Stable recording key for the currently displayed NPC line, when one is authored. */
  currentVoiceId?: string | null;
  /** Brief echo of the reply Alex just chose (makes dialogue feel naturally two-way). */
  lastPlayerReply?: LocalizedPair | null;
  /** Stable recording key of Alex saying that reply (spoken before the NPC answers), or null. */
  lastPlayerReplyVoiceId?: string | null;
  currentMood: StoryNpcMood;
  /** Optional scam-awareness / mission insight revealed by a reply. */
  activeInsight: LocalizedPair | null;
  /** Reply IDs already asked during this conversation. */
  askedReplyIds: readonly string[];
  /** True once the player picked a "leave" reply and is reading the farewell line. */
  closing: boolean;
  /** Monotonic counter incremented on every spoken turn (syncs cinema subtitle cadence & voice). */
  lineKey: number;
}

export interface AmbientStreetBark {
  npcId: StoryNpcId;
  speaker: LocalizedPair;
  text: LocalizedPair;
  /** Stable recorded voice ID for this ambient callout, when one exists. */
  voiceId?: string | null;
}

export interface StoryNpcInteractionTarget {
  npc: StoryNpcProfile;
  distance: number;
}

export interface StoryNpcRadarBlip {
  id: StoryNpcId;
  x: number;
  z: number;
}

export interface StoryNpcDirector {
  readonly group: T.Group;
  update(dt: number, time: number, playerPos: T.Vector3, rain: number, groundLight?: HumanGroundLight, playerFeet?: T.Vector3): void;
  setContext(ctx: Partial<StoryNpcRuntimeContext>): void;
  courtyardFurniture?(origin: T.Vector3, direction: T.Vector3): { part: LandlordFurniturePart; open: boolean; toggle(): boolean } | null;
  nearestInteractable(playerPos: T.Vector3, maxDistance?: number): StoryNpcInteractionTarget | null;
  beginDialogue(npcId: StoryNpcId): ActiveStoryNpcDialogue;
  /** Select an interactive RDR2/GTA-6 style reply by 0-based index (keys 1 / 2 / 3 or click). */
  selectReply(index: number): ActiveStoryNpcDialogue | null;
  advanceDialogue(): ActiveStoryNpcDialogue | null;
  /**
   * Re-resolves the open conversation's turn against the current context while keeping the line
   * being spoken. Used when the player's reply changed story state that the dialogue branches on.
   */
  refreshDialogue(): ActiveStoryNpcDialogue | null;
  closeDialogue(): void;
  getActiveDialogue(): ActiveStoryNpcDialogue | null;
  getAmbientBark(): AmbientStreetBark | null;
  /** World-space eye position of the NPC currently speaking with Alex (drives smooth camera framing). */
  getConversationEyePos(out: T.Vector3): boolean;
  /** Alex is on foot on the street (not on the bus, not indoors): NPCs that walk up to him may do so. */
  setPlayerOnFoot(onFoot: boolean): void;
  /** True while an NPC who walks up to Alex is noticing him, walking over or standing with him (the driver's pitch). */
  isSoliciting(): boolean;
  /**
   * Where an arriving Bus 06 is (world, at head height), or null. During his goodbye line the street driver glances at
   * it, then looks back at Alex.
   */
  setBusFocus(position: T.Vector3 | null): void;
  /** Lightweight world-space coordinates of currently visible Story NPCs for the live Saigon radar. */
  getRadarBlips(): readonly StoryNpcRadarBlip[];
  getMarketGuide(): MarketGuideState;
  checkpointLandlord(): LandlordLivingSnapshot | undefined;
  restoreLandlord(checkpoint: LandlordLivingSnapshot): void;
  dispose(): void;
}

interface SpawnedStoryNpc {
  profile: StoryNpcProfile;
  groundShadow: ReturnType<typeof attachHumanGroundShadow>;
  root: T.Group;
  baseYaw: number;
  eyeHeight: number;
  realism: HumanRealismRig;
  marketFace?: ReturnType<typeof createMarketFace>;
  mixer?: T.AnimationMixer;
  /** Walks up to Alex and back (`worldAnchor.approach`): the pure behavior and its live state. */
  approach?: { config: ApproachConfig; state: ApproachState };
  idleAction?: T.AnimationAction;
  walkAction?: T.AnimationAction;
  walkSpeed: number;
  courtyard: ReturnType<typeof createLandlordCourtyard>;
  living?: ReturnType<typeof createLandlordLivingDriver>;
  lifeLag?: number;
  /** 0 standing .. 1 walking: the idle / walk blend, eased over a few frames. */
  walkBlend: number;
  /** 0..1, eased: how far his shoulders turn toward the arriving bus during the goodbye glance. */
  glance: number;
  handBone: T.Object3D | null;
  handProp: T.Group | null;
  lastBarkTime: number;
  /** Keep greetings to one per approach, including when Alex opened the dialogue first. */
  greetedNearby: boolean;
}

const DEFAULT_CONTEXT: StoryNpcRuntimeContext = {
  elapsedMinutes: 0,
  thesisProgress: 60,
  fatigue: 20,
  money: 3_500_000,
  flags: { minhTrustsAlex: true },
};

/**
 * Build realistic lightweight 3D physical props for each Story NPC so every character has
 * authentic Saigon environmental staging (zero glowing arcade circles on the pavement!).
 */
function buildStoryNpcProps(
  propKind: StoryNpcPropKind,
  npcRoot: T.Group,
  worldGroup: T.Group,
): { handProp: T.Group | null } {
  if (propKind === "none") return { handProp: null };
  const handProp = new T.Group();
  handProp.name = `Prop_${propKind}`;

  if (propKind === "phone_chat" || propKind === "phone_gold") {
    // No phone in the hand (owner): it read as a floating box on the rigged models. The NPC just stands.
    return { handProp: null };
  }

  if (propKind === "clipboard") {
    // Wooden landlord rent ledger clipboard with clipped paper notice!
    rounded(handProp, [0, -0.05, 0.02], [0.23, 0.31, 0.012], 0.005, material(0x7c4e2a, 0.72));
    rounded(handProp, [0, -0.05, 0.028], [0.2, 0.27, 0.003], 0.002, material(0xf3efe4, 0.85));
    rounded(handProp, [0, 0.095, 0.032], [0.08, 0.026, 0.012], 0.003, material(0x9ca3af, 0.35, 0.75));
    handProp.rotation.set(-0.25, 0.15, 0.05);
    npcRoot.add(handProp);
    return { handProp };
  }

  if (propKind === "portfolio") {
    // Sleek Bitexco HR leather interview portfolio folder
    rounded(handProp, [0, -0.08, 0.01], [0.25, 0.33, 0.028], 0.008, material(0x1f242c, 0.48, 0.12));
    rounded(handProp, [0, -0.08, 0.026], [0.16, 0.025, 0.004], 0.002, material(0xd1b16a, 0.32, 0.75));
    handProp.rotation.set(0.08, 0.2, 0.12);
    npcRoot.add(handProp);
    return { handProp };
  }

  if (propKind === "helmet") {
    // Glossy Saigon motorbike half-helmet held casually at the hip beside his parked Super Cub!
    const shell = new T.Mesh(
      new T.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      material(0x1a3454, 0.22, 0.2),
    );
    shell.position.set(0, -0.08, 0.04);
    shell.rotation.x = Math.PI * 0.45;
    handProp.add(shell);
    const visor = new T.Mesh(
      new T.CylinderGeometry(0.148, 0.148, 0.065, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
      material(0x14181e, 0.15, 0.4),
    );
    visor.position.set(0, -0.1, 0.05);
    visor.rotation.x = Math.PI * 0.45;
    handProp.add(visor);
    npcRoot.add(handProp);
    return { handProp };
  }

  if (propKind === "cafe_laptop") {
    // Minh's open laptop + Vietnamese cà phê sữa đá staged directly on the Lý Thái Tổ café table (`x=4.4, z=-19`)!
    const tableProps = new T.Group();
    tableProps.name = "MinhCafeTableProps";
    tableProps.position.set(4.24, 0.89, -19.02);
    tableProps.rotation.y = -1.25;

    // Open ultrabook laptop
    rounded(tableProps, [0, 0.008, 0], [0.33, 0.012, 0.22], 0.004, material(0xcbd2db, 0.32, 0.75));
    const lid = new T.Group();
    lid.position.set(0, 0.014, -0.105);
    lid.rotation.x = -0.22;
    rounded(lid, [0, 0.105, 0], [0.33, 0.21, 0.008], 0.004, material(0xbfc7d1, 0.32, 0.75));
    const screen = new T.Mesh(
      new T.PlaneGeometry(0.3, 0.185),
      new T.MeshStandardMaterial({
        color: 0xeef3fb,
        emissive: 0xdbeafe,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      }),
    );
    screen.position.set(0, 0.105, 0.005);
    lid.add(screen);
    tableProps.add(lid);

    // Tall Saigon cà phê sữa đá cup + green straw!
    const cup = new T.Mesh(
      new T.CylinderGeometry(0.036, 0.028, 0.125, 14),
      material(0x6b3e1f, 0.25, 0.05),
    );
    cup.position.set(0.24, 0.064, 0.04);
    tableProps.add(cup);
    const milkLayer = new T.Mesh(
      new T.CylinderGeometry(0.031, 0.028, 0.03, 14),
      material(0xe7d6bd, 0.35, 0.02),
    );
    milkLayer.position.set(0.24, 0.016, 0.04);
    tableProps.add(milkLayer);
    const straw = new T.Mesh(
      new T.CylinderGeometry(0.003, 0.003, 0.17, 6),
      material(0x16a34a, 0.45),
    );
    straw.position.set(0.248, 0.095, 0.04);
    straw.rotation.z = -0.16;
    tableProps.add(straw);

    worldGroup.add(tableProps);
    return { handProp: null };
  }

  return { handProp: null };
}

/**
 * Spawns and directs the canonical Chapter 1 (Missions 01–05) Story NPCs physically inside
 * Saigon with verified architectural staging, authentic 3D props, ambient street callouts,
 * GTA-6 human realism, and RDR2-style interactive branching replies.
 */
export function createStoryNpcDirector(
  onAssetLoaded?: (obj: T.Object3D) => void,
  humanPresence?: HumanPresenceSystem,
  lodging?: { gateLayout?:BoardingGateLayout; gate?:LandlordGatePort; storage?:LandlordStoragePort; solidsGround?:readonly Solid[] },
  lowTextures = false,
): StoryNpcDirector {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (lowTextures) loader.register(fleetTextureLOD);
  const group = new T.Group();
  group.name = "SaigonStoryNPCs";

  let disposed = false;
  let context: StoryNpcRuntimeContext = { ...DEFAULT_CONTEXT };
  let activeDialogue: ActiveStoryNpcDialogue | null = null;
  let activeBark: AmbientStreetBark | null = null;
  let barkExpiresAt = 0;
  const voiceHold = (id: string | null | undefined, fallback: number) =>
    mission03VoiceSeconds(id, i18n.language?.startsWith("vi") ? "vi" : "en") ??
    superCubVoiceHoldSeconds(id, i18n.language?.startsWith("vi") ? "vi" : "en", fallback);
  let currentTime = 0;
  let lineKeySeq = 1;
  let lineStartedAt = 0;
  let lineDurationSec = 4.0;
  let playerOnFoot = true;
  let busFocus: T.Vector3 | null = null;
  let pendingLandlordRestore: LandlordLivingSnapshot | undefined;
  const spawned: SpawnedStoryNpc[] = [];
  const presenceCleanups: (() => void)[] = [];
  const _handPos = new T.Vector3();
  const approximateFeet=new T.Vector3();
  const market = createMarketScene(group, humanPresence);
  const canTalk = (id: StoryNpcId) => {
    const phase = context.story?.phase;
    if (id === "landlord_q10") {
      const npc=spawned.find(n=>n.profile.id===id);
      if(!npc?.living) return phase==="home"||phase==="tuan"||phase==="backHome"||phase==="returnTuan";
      if(phase==="home" || phase==="tuan")return npc.living.atDesk;
      // His ordinary S03 greeting cannot pre-empt the S09 hand-off or key turn.
      if(phase==="returning" || (phase==="backHome" && !npc.living.readyForReturn))return false;
      return npc.living.mode!=="rise" && npc.living.mode!=="sit";
    }
    if (id === "interviewee_q5" && phase) return atMarket(phase) && phase !== "guide";
    return true;
  };

  const loadAll = async () => {
    let seed = 101;
    for (const profile of OPEN_WORLD_STORY_NPCS) {
      if (disposed || !profile.worldAnchor) return;
      const anchor = profile.worldAnchor;
      const gltf = await loader
        .loadAsync(`/assets/testbus/ow/models/${anchor.modelFile}`)
        .catch(() => null);
      if (!gltf || disposed) continue;
      const clips = await streetClips(anchor.modelFile, gltf.scene, gltf.animations);
      if (disposed) {
        disposeScene(gltf.scene);
        return;
      }

      const obj = cloneSkinned(gltf.scene);
      const box = new T.Box3().setFromObject(obj, true);
      const scale = anchor.height / Math.max(0.1, box.max.y - box.min.y);
      obj.scale.setScalar(scale);
      obj.position.set(
        -((box.max.x + box.min.x) * scale) / 2,
        -box.min.y * scale,
        -((box.max.z + box.min.z) * scale) / 2,
      );
      upgradeHumanMaterials(obj);

      const root = new T.Group();
      root.name = `StoryNPC_${profile.id}`;
      root.position.set(anchor.x, anchor.y, anchor.z);
      root.rotation.y = anchor.yaw;
      root.add(obj);

      const restModel = profile.id === "landlord_q10" ? cloneSkinned(obj) : null;
      const courtyard = profile.id === "landlord_q10" ? createLandlordCourtyard(root, obj) : null;
      const body = courtyard && restModel ? createLandlordMobility(obj,restModel,clips) : null;
      const living = courtyard && body?.canWalk ? createLandlordLivingDriver(root,createLandlordNavigation({
        gate: lodging?.gateLayout, blockers:lodging?.solidsGround, gateOpen: () => lodging?.gate?.state().sweeping ?? false,
      }),body,lodging?.gate,lodging?.storage) : undefined;
      const { handProp } = buildStoryNpcProps(profile.id === "landlord_q10" ? "none" : anchor.propKind, root, group);
      // Hand props follow the same animation; they cannot enter the cached sun map either.
      handProp?.traverse(node => { if (node instanceof T.Mesh) node.castShadow = false; });
      const groundShadow = attachHumanGroundShadow(root);

      const handBone =
        obj.getObjectByName("hand_r") ??
        obj.getObjectByName("mixamorig:RightHand") ??
        obj.getObjectByName("RightHand") ??
        null;

      let mixer: T.AnimationMixer | undefined;
      let idleAction: T.AnimationAction | undefined;
      let walkAction: T.AnimationAction | undefined;
      if (clips.idle && !courtyard) {
        mixer = new T.AnimationMixer(obj);
        const action = mixer.clipAction(clips.idle);
        action.timeScale = 0.85;
        action.time = ((seed * 0.37) % 1) * clips.idle.duration;
        action.play();
        idleAction = action;
      }
      // An NPC who walks up to Alex needs a walk clip; without one he stays at his spot (never slides).
      let approach: SpawnedStoryNpc["approach"];
      const walkSpeed = clips.walk ? clips.walkSpeedAt(anchor.height) : 0;
      if ((anchor.approach || profile.id === "interviewee_q5") && clips.walk) {
        mixer ??= new T.AnimationMixer(obj);
        walkAction = mixer.clipAction(clips.walk);
        walkAction.setEffectiveWeight(0);
        walkAction.play();
      }
      if (anchor.approach && clips.walk) {
        const config: ApproachConfig = {
          homeX: anchor.x,
          homeZ: anchor.z,
          homeYaw: anchor.yaw,
          noticeRadius: anchor.approach.noticeRadius,
          stopDistance: anchor.approach.stopDistance,
          leash: anchor.approach.leash,
          walkSpeed,
          turnSeconds: 0.9,
          giveUpRadius: anchor.approach.noticeRadius + 7,
          cooldownSeconds: 35,
          farewellSeconds: 1.4,
          minX: anchor.approach.minX,
          maxX: anchor.approach.maxX,
        };
        approach = { config, state: initialApproachState(config) };
      }

      const realism = createHumanRealismRig(root, obj, seed++);
      group.add(root);
      courtyard?.pinFixtures(group);
      if(living && pendingLandlordRestore && context.story?.phase!=="home" && context.story?.phase!=="tuan"){
        if(living.restore(pendingLandlordRestore)) courtyard?.setFurnitureRequests(
          pendingLandlordRestore.furniture.drawer,pendingLandlordRestore.furniture.door);
        pendingLandlordRestore=undefined;
      }
      if (humanPresence) {
        presenceCleanups.push(
          humanPresence.register({
            id: `story_${profile.id}`,
            label: profile.name,
            object: root,
            radius: courtyard ? .53 : .36,
            canSidestep: false,
            onBump: (dx, dz, strength) => realism.triggerBump(dx, dz, strength),
            onPersonalSpace: (closeness) => realism.setPersonalSpace(closeness),
            isConversing: () => activeDialogue?.npcId === profile.id ||
              (profile.id === "landlord_q10" && (context.story?.phase === "home" || context.story?.phase === "tuan")) ||
              (profile.id === "interviewee_q5" && atMarket(context.story?.phase)),
          }),
        );
        courtyard?.blockers.forEach((object, i) => {
          presenceCleanups.push(humanPresence.register({
            id: `tuan_desk_${i}`, label: { en: "Desk", vi: "Bàn gỗ" },
            object, radius: .30, canSidestep: false, isConversing: () => true,
          }));
        });
      }
      onAssetLoaded?.(root);

      spawned.push({
        profile,
        groundShadow,
        root,
        baseYaw: anchor.yaw,
        eyeHeight: courtyard?.eyeHeight ?? anchor.height * 0.89,
        courtyard,
        living,
        walkSpeed,
        realism,
        marketFace: profile.id === "interviewee_q5" ? createMarketFace(obj,"coba") :
          profile.id === "unverified_driver" ? createMarketFace(obj,"driver") : undefined,
        mixer,
        approach,
        idleAction,
        walkAction,
        walkBlend: 0,
        glance: 0,
        handBone,
        handProp,
        lastBarkTime: -999,
        greetedNearby: false,
      });
    }
  };

  loadAll().catch((err) => console.warn("Story NPC loader warning:", err));

  function commitStory(action: import("../../../../game/narrative/chapter1/mission03").MainStoryAction) {
    const story = context.dispatchStory?.(action);
    if (story) {
      context = { ...context, story };
      market.sync(story);
    }
    return story;
  }

  function stepLine(director: StoryNpcDirector, reply?: string) {
    if (!activeDialogue?.scripted || !activeDialogue.currentVoiceId) return activeDialogue;
    const story = commitStory({ type: "STORY_TURN", line: activeDialogue.currentVoiceId, ...(reply && { reply }) });
    if (!story) return activeDialogue;
    if (story.line) return director.beginDialogue(activeDialogue.npcId);
    activeDialogue = null;
    return null;
  }

  return {
    group,
    getMarketGuide: market.guide,
    setContext(patch) {
      context = {
        ...context,
        ...patch,
        flags: { ...context.flags, ...(patch.flags ?? {}) },
      };
      market.sync(context.story);
    },
    update(dt, time, playerPos, rain, groundLight, playerFeet) {
      // Pause/Settings still render the last scene. Three's mixer can skip
      // reapplying the same sample; adding a procedural pose again would bend
      // the character each frozen frame instead of holding the current pose.
      if (dt <= 0) return;
      currentTime = time;
      const walkingPlayer=playerFeet??approximateFeet.copy(playerPos).setY(playerPos.y-1.55);
      if (playerOnFoot && context.story && !activeDialogue && context.dispatchStory) {
        if (context.story.phase === "guide") {
          const guide = this.getMarketGuide();
          // Quantise for the replay log, never the live walk.
          const metres = Math.floor(guide.metres);
          if (metres > context.story.metres) commitStory({ type: "STORY_WALK", metres });
          if (guide.arrived && Math.hypot(playerPos.x - guide.x, playerPos.z - guide.z) < 2.7 &&
              commitStory({ type: "STORY_ARRIVE", place: "fish" })) this.beginDialogue("interviewee_q5");
        } else if (context.story.phase === "home") {
          const tuan = spawned.find(n => n.profile.id === "landlord_q10");
          if (tuan && (!tuan.living || tuan.living.atDesk) && Math.abs(walkingPlayer.y-tuan.root.position.y)<.85 && Math.hypot(playerPos.x - tuan.root.position.x, playerPos.z - tuan.root.position.z) < 3.2) {
            this.beginDialogue("landlord_q10");
          }
        }
      }
      if (activeBark && (time >= barkExpiresAt || activeDialogue !== null)) {
        activeBark = null;
      }

      const phase = context.story?.phase;
      const returnVisit=phase==="returning" ? "stage" :
        phase==="backHome" || phase==="returnTuan" ? "meet" : undefined;
      const inScene = atMarket(phase) || phase === "tuan" || phase === "returning" || phase === "returnTuan" ||
        (phase === "home" && spawned.some(n => n.courtyard && n.root.position.distanceTo(playerPos) < 9));
      if (inScene && activeBark?.voiceId !== "m02.s01.coba.04") activeBark = null;
      const line = activeDialogue?.currentVoiceId ?? null;
      let closestGreeting: SpawnedStoryNpc | undefined;
      let closestGreetingDistance = 7.2;
      for (const npc of spawned) {
        const isBa = npc.profile.id === "interviewee_q5";
        const isDriver = npc.profile.id === "unverified_driver";
        const marketClock = activeDialogue && (isBa || (isDriver && activeDialogue.npcId === npc.profile.id)) ? lineVoiceClock(`street-line:${activeDialogue.lineKey}`) : null;
        const marketStep = isBa ? market.move(npc.root, dt, time, playerPos, line, playerOnFoot, marketClock) : null;
        if (marketStep?.call && !activeDialogue) {
          const voiceId = "m02.s01.coba.04";
          activeBark = { npcId: npc.profile.id, speaker: npc.profile.name, text: mission03Lines[voiceId], voiceId };
          barkExpiresAt = time + Math.max(2.5, voiceHold(voiceId, 2.5));
        }
        const dx = playerPos.x - npc.root.position.x;
        const dz = playerPos.z - npc.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist >= 8.2) npc.greetedNearby = false;
        // V6 delegates the same man's model to the chapter bike, not another copy at the old stop.
        const visible = dist < 78 && !(npc.profile.id === "unverified_driver" &&
          (phase === "leavingMarket" || context.story?.returnRide));
        npc.root.visible = visible;
        if(npc.courtyard)npc.courtyard.fixtureVisible(npc.courtyard.furnitureDistanceSq(playerPos)<78*78);
        if (!visible){
          if(npc.living){
            npc.lifeLag=(npc.lifeLag??0)+dt;
            if(npc.lifeLag>=.18){npc.living.tick({dt:npc.lifeLag,time,hour:groundLight?.timeOfDay??14,
              narrative:phase==="home"||phase==="tuan",returnVisit,engaged:false,playerNearby:false,rain,player:walkingPlayer,animate:false});
              npc.lifeLag=0;}
          }
          continue;
        }

        const isTalkingToPlayer = activeDialogue?.npcId === npc.profile.id;
        // Auto-close conversation naturally if Alex walks away (> 6.5m).
        if (isTalkingToPlayer && dist > 6.5) {
          activeDialogue = null;
        }

        // An NPC who walks up to Alex: the behavior moves and turns him; his callout is the moment he notices Alex.
        let approachSpeed = marketStep?.speed ?? 0;
        if (npc.approach) {
          const before = npc.approach.state.phase;
          const out = stepApproach(npc.approach.state, npc.approach.config, {
            dt,
            time,
            playerX: playerPos.x,
            playerZ: playerPos.z,
            playerAvailable: playerOnFoot && !inScene,
            conversing: isTalkingToPlayer,
          });
          // Never inside another person (waiting passengers): he is pushed aside, then kept on the sidewalk.
          if (humanPresence && out.speed > 0) {
            const free = humanPresence.separate(`story_${npc.profile.id}`, out.state.x, out.state.z, npc.root.position.y, 0.36);
            out.state.x = Math.min(npc.approach.config.maxX, Math.max(npc.approach.config.minX, free.x));
            out.state.z = free.z;
          }
          npc.approach.state = out.state;
          approachSpeed = out.speed;
          npc.root.position.x = out.state.x;
          npc.root.position.z = out.state.z;
          // The goodbye glance: the bus comes up behind him, so the head alone cannot see it. His shoulders turn part of
          // the way toward it (eased in and out), then back to Alex; the head follows the bus (focus point below).
          const glanceElapsed = time - lineStartedAt;
          const wantsGlance =
            busFocus !== null &&
            isTalkingToPlayer &&
            activeDialogue?.closing === true &&
            glanceElapsed >= BUS_GLANCE_WINDOW[0] &&
            glanceElapsed < BUS_GLANCE_WINDOW[1];
          npc.glance += ((wantsGlance ? 1 : 0) - npc.glance) * (1 - Math.exp(-dt * 5));
          let yaw = out.state.yaw;
          if (busFocus && npc.glance > 0.001) {
            let toBus = Math.atan2(busFocus.x - out.state.x, busFocus.z - out.state.z) - yaw;
            while (toBus > Math.PI) toBus -= Math.PI * 2;
            while (toBus < -Math.PI) toBus += Math.PI * 2;
            yaw += toBus * 0.55 * npc.glance;
          }
          npc.root.rotation.y = yaw;
          if (before === "home" && out.state.phase === "noticed" && !activeDialogue && !activeBark) {
            npc.lastBarkTime = time;
            const turn = resolveStoryNpcDialogue(npc.profile.id, context);
            activeBark = { npcId: npc.profile.id, speaker: turn.speaker, text: turn.ambientBark, voiceId: turn.ambientVoiceId ?? null };
            barkExpiresAt = time + voiceHold(turn.ambientVoiceId, 4.8);
          }
        }
        if (npc.walkAction) {
          // Idle and walk blend with the speed; the walk plays at the speed he really moves (no foot sliding).
          const target = approachSpeed > 0.05 ? 1 : 0;
          npc.walkBlend += (target - npc.walkBlend) * (1 - Math.exp(-dt * 7));
          npc.walkAction.setEffectiveWeight(npc.walkBlend);
          npc.idleAction?.setEffectiveWeight(1 - npc.walkBlend);
          if (approachSpeed > 0.05 && npc.walkSpeed > 0) {
            npc.walkAction.timeScale = Math.min(1.25, Math.max(0.6, approachSpeed / npc.walkSpeed));
          }
        }

        // Ordinary NPCs share a single proximity greeting rule. The street driver's
        // deliberate walk-up pitch above stays tied to the start of his approach.
        if (!npc.approach && !inScene && npc.profile.id !== "landlord_q10" && !(isBa && phase) &&
            playerOnFoot && !activeDialogue && !activeBark &&
            !npc.greetedNearby && time - npc.lastBarkTime > 28 && dist < closestGreetingDistance) {
          closestGreeting = npc;
          closestGreetingDistance = dist;
        }

        npc.groundShadow.update(dist, groundLight);
        npc.mixer?.update(dt);

        const slot = resolveNpcSchedule(npc.profile.id, context.elapsedMinutes);
        const isBarkingNow = activeBark?.npcId === npc.profile.id;
        const speechElapsed = time - lineStartedAt;
        const ownLine = !line || !/^m0[23]\.(?:s0[0-3]|s10)\./.test(line) ||
          (isBa ? line.includes(".coba.") : line.includes(".landlord."));
        const isActivelySpeaking =
          (isTalkingToPlayer && ownLine && speechElapsed < lineDurationSec) || isBarkingNow;
        const speechIntensity = isActivelySpeaking
          ? 0.55 + 0.4 * Math.abs(Math.sin(time * 6.8))
          : 0;
        const activity: HumanActivity = isActivelySpeaking
          ? "talking"
          : isTalkingToPlayer
            ? "listening"
            : (slot?.activity ?? "idle");

        // The driver's goodbye while Bus 06 pulls in: a glance at the bus, then back to Alex to finish the line.
        const glancingAtBus =
          busFocus !== null &&
          isTalkingToPlayer &&
          activeDialogue?.closing === true &&
          speechElapsed >= BUS_GLANCE_WINDOW[0] &&
          speechElapsed < BUS_GLANCE_WINDOW[1];
        const facing = npc.approach ? npc.approach.state.phase !== "home" && npc.approach.state.phase !== "returning" : false;
        // Tuấn has a dedicated motion and facial owner. The generic street
        // layer otherwise writes another speech-driven nod and jaw/blink on
        // the same skeleton, especially visible when the hero is on reduced LOD.
        // Keep ambient gaze and balance, but not the generic talking/listening
        // nod or arm oscillators when the market director owns her performance.
        const baIsEngaged = isBa && (atMarket(phase) || isTalkingToPlayer || isBarkingNow);
        const directed = baIsEngaged || (isDriver && (isTalkingToPlayer || isBarkingNow));
        const bark = isBarkingNow ? activeBark?.voiceId : null;
        const faceClock = npc.marketFace && bark ? lineVoiceClock(`street-bark:${bark}`) : marketClock;
        if (!npc.courtyard) npc.realism.update({
          leftArmCue: isDriver && directed ? cubOfferBeat(bark ?? line,faceClock) : 0,
          dt,
          time,
          playerPos,
          focusPoint: marketStep?.look ?? (glancingAtBus ? busFocus : isTalkingToPlayer || isBarkingNow || facing || dist < 7.2 ? playerPos : null),
          moveSpeed: approachSpeed,
          activity: directed ? "idle" : activity,
          rain,
          hasActiveMixer: Boolean(npc.mixer),
          speechIntensity: directed ? 0 : speechIntensity,
          steadyHead: baIsEngaged && approachSpeed < .2,
          holdingProp: Boolean(npc.handProp),
        });

        if (npc.courtyard) {
          const current = activeDialogue;
          const clock = current && current.npcId === npc.profile.id && current.currentVoiceId
            ? lineVoiceClock(`street-line:${current.lineKey}`) : null;
          const track = landlordTrackId(current?.currentVoiceId, clock?.clipUrl);
          const engaged=isTalkingToPlayer && dist<=6.5;
          const narrative=phase==="home" || phase==="tuan";
          const life=npc.living?.tick({dt,time,hour:groundLight?.timeOfDay??14,narrative,returnVisit,engaged,
            playerNearby:playerOnFoot && !narrative && dist<1.45 && Math.abs(walkingPlayer.y-npc.root.position.y)<.85,rain,player:walkingPlayer});
          if(life && life.mode!=="seat"){
            npc.courtyard.animateAway(life.mode,npc.living!.transition,dt,time,track!==undefined,engaged,
              playerPos,groundLight?.night??0,rain,track?clock?.time:undefined,track,life.keys);
          }else{
            npc.courtyard.update(dt,time,track!==undefined,engaged,playerPos,groundLight?.timeOfDay,
              groundLight?.night,rain,track?clock?.time:undefined,track,
              life?.mode==="seat"?{kind:life.action,seconds:life.elapsed??0}:undefined,life?.keys);
          }
        }
        const stallYaw = isBa ? market.pose(dt, line, time, playerPos) : null;
        if (!npc.approach && npc.profile.id !== "landlord_q10") {
          const desiredYaw = stallYaw ?? marketStep?.yaw ??
            (isTalkingToPlayer || dist < 3.6 ? Math.atan2(dx, dz) : npc.baseYaw);
          const diff = desiredYaw - npc.root.rotation.y;
          npc.root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) *
            (1 - Math.exp(-dt * (isTalkingToPlayer || isBa ? 6.8 : 3.2)));
        }

        if (npc.marketFace && dist < 12) {
          npc.marketFace(dt,time,bark ?? line,faceClock,
            marketStep?.look ?? (glancingAtBus ? busFocus : directed ? playerPos : null));
        }
        // Update hand prop AFTER realism raises the right forearm so clipboard/phone/helmet sits in hand!
        if (npc.handProp && npc.handBone) {
          npc.root.updateMatrixWorld(true);
          npc.root.worldToLocal(npc.handBone.getWorldPosition(_handPos));
          npc.handProp.position.copy(_handPos);
        }
      }
      market.shift(dt, time, playerPos);
      if (closestGreeting && !activeBark && !activeDialogue) {
        closestGreeting.greetedNearby = true;
        closestGreeting.lastBarkTime = time;
        const npcId = closestGreeting.profile.id;
        const turn = resolveStoryNpcDialogue(npcId, context);
        activeBark = { npcId, speaker: turn.speaker, text: turn.ambientBark, voiceId: turn.ambientVoiceId ?? null };
        barkExpiresAt = time + voiceHold(turn.ambientVoiceId, 4.8);
      }
    },
    courtyardFurniture(origin, direction) {
      if (activeDialogue || !group.visible) return null;
      const npc = spawned.find(candidate => candidate.profile.id === "landlord_q10");
      const courtyard = npc?.courtyard;
      if (!courtyard || courtyard.furnitureDistanceSq(origin)>12) return null;
      const part = courtyard.findPart(origin, direction);
      return part ? { part, open: courtyard.isOpen(part), toggle: () => {
        const open=courtyard.toggle(part);
        npc?.living?.setFurniture(courtyard.isOpen("drawer"),courtyard.isOpen("door"));
        return open;
      }} : null;
    },
    nearestInteractable(playerPos, maxDistance = 3.5) {
      let best: StoryNpcInteractionTarget | null = null;
      for (const npc of spawned) {
        if (!npc.root.visible || !canTalk(npc.profile.id)) continue;
        if(npc.courtyard&&Math.abs(playerPos.y-npc.root.position.y)>.85)continue;
        const d = Math.hypot(
          playerPos.x - npc.root.position.x,
          playerPos.z - npc.root.position.z,
        );
        if (d <= maxDistance && (!best || d < best.distance)) {
          best = { npc: npc.profile, distance: d };
        }
      }
      return best;
    },
    beginDialogue(npcId) {
      if (npcId === "landlord_q10" && (context.story?.phase === "home" || context.story?.phase === "backHome")) {
        commitStory({ type: "STORY_ARRIVE", place: "courtyard" });
      }
      activeBark = null;
      const npc = spawned.find((candidate) => candidate.profile.id === npcId);
      if (npc) npc.greetedNearby = true;
      const routineGreeting = npcId==="landlord_q10" && context.story?.phase!=="home" && context.story?.phase!=="tuan" && context.story?.phase!=="returnTuan";
      const greeting=mission03Lines["m03.s03.landlord.01"];
      const turn:StoryNpcDialogueTurn = routineGreeting && npc ? {
        npcId,speaker:npc.profile.name,role:npc.profile.role,missionBadge:"",
        mood:"calm",ambientBark:greeting,lines:[greeting],replies:[],openingVoiceId:"m03.s03.landlord.01",
      } : resolveStoryNpcDialogue(npcId, context);
      const firstLine = turn.lines[0] ?? turn.ambientBark;
      lineStartedAt = currentTime;
      lineDurationSec = voiceHold(turn.openingVoiceId, Math.max(2.6, Math.min(6.0, (npcId === "unverified_driver" ? firstLine.en : firstLine.vi).length * 0.042)));
      activeDialogue = {
        npcId,
        turn,
        scripted: !!context.story?.line && turn.openingVoiceId === context.story.line,
        currentText: firstLine,
        currentVoiceId: turn.openingVoiceId ?? null,
        lastPlayerReply: null,
        lastPlayerReplyVoiceId: null,
        currentMood: turn.mood,
        activeInsight: turn.hookNote ?? null,
        askedReplyIds: [],
        closing: false,
        lineKey: lineKeySeq++,
      };
      return activeDialogue;
    },
    selectReply(index) {
      if (!activeDialogue) return null;
      const reply = activeDialogue.turn.replies[index];
      if (!reply) return activeDialogue;
      if (activeDialogue.scripted) return stepLine(this, reply.id);
      const asked = activeDialogue.askedReplyIds.includes(reply.id)
        ? activeDialogue.askedReplyIds
        : [...activeDialogue.askedReplyIds, reply.id];
      lineStartedAt = currentTime;
      lineDurationSec = voiceHold(reply.voiceId, Math.max(2.6, Math.min(6.0, (activeDialogue.npcId === "unverified_driver" ? reply.response.en : reply.response.vi).length * 0.042)));
      activeDialogue = {
        ...activeDialogue,
        currentText: reply.response,
        currentVoiceId: reply.voiceId ?? null,
        lastPlayerReply: reply.label,
        lastPlayerReplyVoiceId: reply.labelVoiceId ?? null,
        currentMood: reply.nextMood,
        activeInsight: reply.insight ?? activeDialogue.activeInsight,
        askedReplyIds: asked,
        closing: reply.tone === "leave",
        lineKey: lineKeySeq++,
      };
      return activeDialogue;
    },
    advanceDialogue() {
      if (!activeDialogue) return null;
      if (activeDialogue.scripted) return stepLine(this);
      if (activeDialogue.closing || activeDialogue.turn.replies.length === 0) {
        activeDialogue = null;
        return null;
      }
      // Pressing [E] again picks the next unasked reply or wraps cleanly if all asked.
      const nextIdx = activeDialogue.turn.replies.findIndex(
        (r) => !activeDialogue!.askedReplyIds.includes(r.id),
      );
      if (nextIdx === -1) {
        activeDialogue = null;
        return null;
      }
      return this.selectReply(nextIdx);
    },
    refreshDialogue() {
      if (!activeDialogue) return null;
      if(activeDialogue.npcId==="landlord_q10" && !activeDialogue.scripted && !activeDialogue.turn.missionBadge &&
          context.story?.phase!=="home" && context.story?.phase!=="tuan" && context.story?.phase!=="backHome")return activeDialogue;
      if (activeDialogue.npcId === "landlord_q10" && !activeDialogue.scripted && context.story?.phase === "backHome") {
        return this.beginDialogue(activeDialogue.npcId);
      }
      if (context.story?.line && activeDialogue.npcId === "interviewee_q5" && !activeDialogue.scripted) {
        return this.beginDialogue(activeDialogue.npcId);
      }
      const turn = resolveStoryNpcDialogue(activeDialogue.npcId, context);
      activeDialogue = { ...activeDialogue, turn };
      return activeDialogue;
    },
    closeDialogue() {
      activeDialogue = null;
    },
    setPlayerOnFoot(onFoot) {
      playerOnFoot = onFoot;
    },
    isSoliciting() {
      return spawned.some((npc) => npc.approach !== undefined && ["noticed", "approaching", "engaged"].includes(npc.approach.state.phase));
    },
    setBusFocus(position) {
      if (position === null) busFocus = null;
      else (busFocus ??= new T.Vector3()).copy(position);
    },
    getActiveDialogue() {
      return activeDialogue;
    },
    getAmbientBark() {
      return activeBark;
    },
    getConversationEyePos(out) {
      if (!activeDialogue) return false;
      const line = activeDialogue.currentVoiceId;
      if (line && market.eye(line, out)) return true;
      const target = spawned.find((n) => n.profile.id === activeDialogue!.npcId);
      if (!target) return false;
      if(target.courtyard){target.courtyard.actorEyes(out);return true;}
      out.set(
        target.root.position.x,
        target.root.position.y + target.eyeHeight,
        target.root.position.z,
      );
      return true;
    },
    getRadarBlips() {
      const out: StoryNpcRadarBlip[] = [];
      for (const npc of spawned) {
        if (!npc.root.visible) continue;
        out.push({
          id: npc.profile.id,
          x: Number(npc.root.position.x.toFixed(1)),
          z: Number(npc.root.position.z.toFixed(1)),
        });
      }
      return out;
    },
    checkpointLandlord(){
      return spawned.find(n=>n.profile.id==="landlord_q10")?.living?.snapshot() ?? pendingLandlordRestore;
    },
    restoreLandlord(checkpoint){
      if(context.story?.phase==="home"||context.story?.phase==="tuan")return;
      const npc=spawned.find(n=>n.profile.id==="landlord_q10");
      if(!npc?.living){pendingLandlordRestore=checkpoint;return;}
      if(npc.living.restore(checkpoint))npc.courtyard?.setFurnitureRequests(checkpoint.furniture.drawer,checkpoint.furniture.door);
    },
    dispose() {
      disposed = true;
      for (const cleanup of presenceCleanups) cleanup();
      presenceCleanups.length = 0;
      for (const npc of spawned) {
        npc.living?.dispose();
        npc.courtyard?.dispose();
        disposeScene(npc.root);
      }
      market.dispose();
      spawned.length = 0;
    },
  };
}
