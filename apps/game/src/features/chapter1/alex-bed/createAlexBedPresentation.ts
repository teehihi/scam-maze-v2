import { AnimationMixer, LoopOnce, SkinnedMesh } from "three";
import type { AnimationClip, Material, Object3D } from "three";
import { createHauPose, sampleHauPose, type HauTrack } from "../../citymap/saigonCentre/hauVisemes";
import { createAlexExpressions, type AlexExpression } from "./createAlexExpressions";
import { createAlexOralRig } from "./createAlexOralRig";
import { ALEX_THESIS_START_VI } from "./alexSpeech";
import { createAlexSpeechGaze } from "./createAlexSpeechGaze";

export type AlexOutfit = "campus" | "home";
export type AlexBedStatus = "playing" | "done" | "skipped" | "disposed";

export interface AlexBedOptions {
  /** One independently loaded actor in room-local coordinates. Never the player's rig. */
  actor: Object3D;
  clip: AnimationClip;
  outfit?: AlexOutfit;
  /** The host can already be at the bed. Starting there omits the approach. */
  startAt?: "door" | "bedside";
  onDone: () => void;
  onSkip: () => void;
}

export const BEDSIDE_SECONDS = 4.1;

/**
 * Manual, deterministic playback. This function owns no camera, input, async loads, timers
 * or story state. The host decides when to play, skip, remove the actor and release its assets.
 */
export function createAlexBedPresentation(options: AlexBedOptions) {
  const { actor, clip, onDone, onSkip } = options;
  const start = options.startAt === "bedside" ? BEDSIDE_SECONDS : 0;
  if (!Number.isFinite(clip.duration) || clip.duration <= start || !clip.tracks.length) {
    throw new RangeError("A non-empty bed take is required for this entry point");
  }

  let mouth: { mesh: SkinnedMesh; weights: number[]; index: number } | undefined;
  let rig: ReturnType<typeof createAlexOralRig>;
  let gaze: ReturnType<typeof createAlexSpeechGaze>;
  const speech = createHauPose();
  let aperture = 0;
  const garments: { mesh: SkinnedMesh; outfit: AlexOutfit }[] = [];
  const restore: (() => void)[] = [];
  actor.traverse(mesh => {
    if (!(mesh instanceof SkinnedMesh)) return;
    const index = mesh.morphTargetDictionary?.MouthOpen;
    const weights = mesh.morphTargetInfluences;
    if (index !== undefined && weights) {
      mouth = { mesh, weights, index };
      const rest = weights[index];
      restore.push(() => { weights[index] = rest; });
    }
    const { visible, frustumCulled, material } = mesh;
    // A rig crossing the room rapidly leaves its bind-pose bounding sphere.
    mesh.frustumCulled = false;
    const outfit = mesh.userData.outfit;
    const copies: Material[] = [];
    if (outfit === "campus" || outfit === "home") {
      garments.push({ mesh, outfit });
      const show = (source: Material) => {
        // The alternate set has a transparent mask in neutral glTF viewers.
        if (source.opacity !== 0) return source;
        const copy = source.clone();
        copy.opacity = 1;
        copies.push(copy);
        return copy;
      };
      mesh.material = Array.isArray(material) ? material.map(show) : show(material);
    }
    restore.push(() => {
      mesh.visible = visible;
      mesh.frustumCulled = frustumCulled;
      mesh.material = material;
      for (const copy of copies) copy.dispose();
    });
  });

  const expressions = createAlexExpressions(actor);
  let status: AlexBedStatus = "playing";
  const mixer = new AnimationMixer(actor);
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play();
  action.clampWhenFinished = true;
  action.paused = true;

  function sample(seconds: number) {
    expressions?.reset();
    gaze?.reset();
    action.time = seconds;
    mixer.update(0);
    // glTF packs blink and jaw weights into the same track. Reapply the host's
    // optional articulation after sampling so blinks cannot close the mouth.
    if (mouth) mouth.weights[mouth.index] = aperture;
    actor.updateMatrixWorld(true);
  }

  function setOutfit(selected: AlexOutfit) {
    if (status === "disposed") return;
    for (const { mesh, outfit } of garments) mesh.visible = outfit === selected;
  }

  function finish(reason: "done" | "skipped") {
    if (status !== "playing") return;
    // Settle before invoking a possibly re-entrant host, even on skip.
    status = reason;
    expressions?.reset();
    aperture = 0;
    rig?.pose(0);
    sample(clip.duration);
    if (reason === "done") onDone();
    else onSkip();
  }

  setOutfit(options.outfit ?? "home");
  sample(start);

  return {
    get status() { return status; },
    /** Absolute clip time. A bedside start begins at BEDSIDE_SECONDS. */
    get time() { return action.time; },
    get duration() { return clip.duration; },
    setOutfit,
    /** Call after setSpeech for this sample. Each new speech sample or
     * bed update releases the overlay. Omitting the mix restores speech alone. */
    setExpression(mix?: AlexExpression) {
      if (status !== "playing" || action.time !== 0) return;
      if (mix) expressions?.apply(mix, aperture);
      else expressions?.reset();
    },
    /** 0 is the resting seal. 1 is a conversational opening. */
    setMouthOpen(amount: number) {
      if (status !== "playing" || !mouth || !Number.isFinite(amount)) return;
      expressions?.reset();
      gaze?.reset();
      aperture = Math.min(1, Math.max(0, amount));
      if (aperture) rig ??= createAlexOralRig(mouth.mesh);
      mouth.weights[mouth.index] = aperture;
      rig?.pose(aperture);
    },
    /** Pass the audio clock. Pause seals the lips and holds the look at
     * the selected time. Omitting the track releases the entire expression. */
    setSpeech(track?: HauTrack, seconds = 0, paused = false) {
      if (status !== "playing" || !mouth) return;
      expressions?.reset();
      // Only the stationary rehearsal borrows the lids. Once the authored
      // bed take starts, the mixer has exclusive control of every blink.
      if (action.time === 0 && track === ALEX_THESIS_START_VI && seconds > 0 && seconds * 1000 < track.durationMs) {
        gaze ??= createAlexSpeechGaze(actor);
        gaze?.sample(seconds);
      } else gaze?.reset();
      sampleHauPose(paused ? undefined : track, seconds, speech);
      aperture = Math.max(0, Math.min(1, speech.jawRotation + .13 * speech.lowerLipDrop
        + .09 * speech.upperLipRaise - .08 * speech.lowerLipRaise));
      if (aperture) rig ??= createAlexOralRig(mouth.mesh);
      mouth.weights[mouth.index] = aperture;
      rig?.pose(aperture, speech);
    },
    update(deltaSeconds: number) {
      if (status !== "playing" || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
      const time = action.time + deltaSeconds;
      if (time >= clip.duration - 1e-7) finish("done");
      else sample(time);
    },
    skip() { finish("skipped"); },
    dispose() {
      if (status === "disposed") return;
      status = "disposed";
      expressions?.dispose();
      gaze?.dispose();
      action.stop();
      mixer.uncacheRoot(actor);
      rig?.dispose();
      for (const undo of restore) undo();
      actor.updateMatrixWorld(true);
    },
  };
}

export type AlexBedPresentation = ReturnType<typeof createAlexBedPresentation>;
