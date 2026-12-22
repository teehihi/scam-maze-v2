import { MathUtils, Mesh, PerspectiveCamera, Quaternion, SkinnedMesh, Texture, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import type { ChapterStore } from "../../../game/narrative/store";
import type { Engine } from "../../roomv2/game/engine";
import { createAlexBedCamera } from "./createAlexBedCamera";
import { createAlexBedPresentation } from "./createAlexBedPresentation";
import { createAlexJeansWalk } from "./createAlexJeansWalk";
import type { AlexSleepCallbacks, AlexSleepGate } from "./createAlexSleepGate";

interface AlexRoomOptions {
  paused: () => boolean;
  gate: AlexSleepGate;
  onReady(model: GLTF): void;
  onUnavailable(): void;
}

function release({ scene }: GLTF) {
  scene.removeFromParent();
  const resources = new Set<{ dispose(): void }>();
  scene.traverse(child => {
    if (!(child instanceof Mesh)) return;
    if (child instanceof SkinnedMesh) resources.add(child.skeleton);
    resources.add(child.geometry);
    for (const mat of Array.isArray(child.material) ? child.material : [child.material]) {
      resources.add(mat);
      for (const value of Object.values(mat)) if (value instanceof Texture) resources.add(value);
    }
  });
  for (const resource of resources) resource.dispose();
}

function install(engine: Engine, store: ChapterStore, model: GLTF, options: AlexRoomOptions) {
  const actor = model.scene;
  const clip = model.animations.find(c => c.name === "AlexBed");
  const { composer, scene } = engine;
  const index = composer.passes.findIndex(p => p instanceof RenderPass && p.scene === scene);
  if (index < 0 || !clip) throw new Error("Missing Room 607 render pass or AlexBed animation");
  const original = composer.passes[index] as RenderPass;
  const camera = new PerspectiveCamera(54, engine.camera.aspect, .03, engine.camera.far);
  const head = actor.getObjectByName("head")!;
  const hip = actor.getObjectByName("pelvis")!;
  const aim = new Vector3(), orientation = new Quaternion();
  let afterFrame: (() => void) | null = null;
  let pending: AlexSleepCallbacks | null = null;
  const create = (startAt: "door" | "bedside") => createAlexBedPresentation({
    actor, clip, startAt, outfit: "home",
    onDone: () => { afterFrame = pending?.onDone ?? null; },
    onSkip: () => pending?.onSkip(),
  });
  let take = create("door");
  const gait = createAlexJeansWalk(actor);
  actor.visible = false;
  scene.add(actor);
  const views = ["player", "wide", "front", "angle"] as const;
  const lens = createAlexBedCamera();
  const origin = new Vector3();
  let view = 0, bedside = false, firstFrame = false;
  const reveal = { value: 1 };
  actor.traverse(node => {
    if (!(node instanceof Mesh) || !node.visible) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      // One screen-space threshold for every surface. Preserve depth writes and
      // the native alpha of brows, hair and eyelashes without drawing through skin.
      material.onBeforeCompile = (shader: import("three").WebGLProgramParametersWithUniforms) => {
        shader.uniforms.alexReveal = reveal;
        shader.fragmentShader = "uniform float alexReveal;\n" + shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
           if (alexReveal < 1. && fract(52.982 * fract(dot(floor(gl_FragCoord.xy),
                 vec2(.06711056, .00583715)))) >= alexReveal) discard;`,
        );
      };
    }
  });

  function changeView(e: KeyboardEvent) {
    if (engine.outdoors || bedside || engine.inspect || e.repeat || e.altKey || e.ctrlKey || e.metaKey || options.paused() ||
        e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable=true]")) return;
    if (e.code === "KeyV") view = views[view] === "player" ? views.indexOf("wide") : views.indexOf("player");
    if (e.code === "KeyC") view = views[view] === "front" ? views.indexOf("angle") : views.indexOf("front");
  }

  function reset() {
    lens.reset();
    pending = null;
    bedside = false;
    reveal.value = 1;
    afterFrame = null;
    firstFrame = false;
    gait.reset();
    take.dispose();
    take = create("door");
  }

  const unsubscribe = options.gate.mount(callbacks => {
    const inspect = engine.inspect;
    if (!bedside || pending || engine.disposed || engine.outdoors || options.paused() || document.hidden ||
        engine.isEntryCovered || !engine.ui.started || engine.ui.ended || engine.entrance || engine.seat !== "none" ||
        inspect?.id !== "bed" || inspect.dir !== 1 || !inspect.ready ||
        engine.renderer.getContext().isContextLost()) return null;
    // E already staged the opening pose. The room's real R starts its clock.
    pending = callbacks;
    firstFrame = true;
    origin.copy(engine.pos);
    return {
      skip: () => take.skip(),
      cancel: () => { pending = null; afterFrame = null; },
    };
  });

  function positionCamera() {
    const mode = views[view];
    camera.aspect = engine.camera.aspect;
    camera.layers.mask = engine.camera.layers.mask;
    camera.up.set(0, 1, 0);
    camera.clearViewOffset();
    if (mode === "front" || mode === "angle") {
      head.getWorldQuaternion(orientation);
      const yaw = MathUtils.degToRad(mode === "angle" ? 35 : 0);
      head.getWorldPosition(aim).add(new Vector3(0, .033, .063).applyQuaternion(orientation));
      const line = new Vector3(Math.sin(yaw), .02, Math.cos(yaw)).normalize().applyQuaternion(orientation);
      camera.up.applyQuaternion(orientation);
      camera.position.copy(aim).addScaledVector(line, .69);
      camera.fov = 26.4;
      // Keep both eyes clear of the real centre reticle and the active objective.
      const width = 1000 * camera.aspect;
      camera.setViewOffset(width, 1000, -.18 * width, 0, width, 1000);
    } else {
      hip.getWorldPosition(aim);
      aim.y = .87;
      camera.position.set(-1.69, 1.32, .55);
      camera.fov = 2 * MathUtils.radToDeg(Math.atan(1.12 / Math.max(.7, camera.position.distanceTo(aim))));
    }
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
  }

  function frame(delta: number) {
    // Same capped game delta as Room, including slow GPU frames and pausing.
    const dt = options.paused() || document.hidden ? 0 : delta;
    if (engine.disposed || engine.isEntryCovered || !engine.ui.started || engine.ui.ended || engine.outdoors ||
        engine.entrance || engine.seat !== "none") {
      if (options.gate.pending) options.gate.cancel();
      if (bedside) reset();
      gait.reset();
      return false;
    }
    const inspect = engine.inspect;
    if (inspect?.id === "bed") {
      if (!bedside) {
        if (inspect.dir !== 1) return false;
        view = views.indexOf("player");
        gait.reset();
        take.dispose();
        take = create("bedside");
        bedside = true;
      }
      if (options.gate.pending) {
        if (inspect.dir !== 1 || engine.pos.distanceToSquared(origin) > .01 ||
            engine.renderer.getContext().isContextLost()) options.gate.cancel();
        else if (!firstFrame) take.update(dt);
      }
      camera.aspect = engine.camera.aspect;
      camera.layers.mask = engine.camera.layers.mask;
      reveal.value = lens.frame(camera, inspect) ?? 0;
      return true;
    }
    if (options.gate.pending) options.gate.cancel();
    if (bedside) reset();
    if (inspect || views[view] === "player") {
      gait.reset();
      return false;
    }
    const state = store.getState();
    const listening = state.status === "not-started" || state.call.status === "active" || state.conversation !== null;
    gait.update(engine.pos.x, engine.pos.z, engine.yaw + Math.PI, dt, listening);
    positionCamera();
    return true;
  }

  // Use the existing scene and post chain. A separate render camera leaves the gameplay
  // ray, first-person listener, door, controls, save pose and physics untouched.
  class AlexRoomPass extends RenderPass {
    override render(...args: Parameters<RenderPass["render"]>) {
      const wasVisible = engine.arms.group.visible;
      let presented = false;
      try {
        if (frame(args[3])) {
          actor.visible = reveal.value > 0;
          if (actor.visible) engine.arms.group.visible = false;
          super.render(...args);
          // Enter the take at t=0 even when the preceding GPU frame stalled.
          if (pending) firstFrame = false;
          presented = true;
        }
      } catch (error) {
        // Leave the original room playable if the optional pass fails.
        unsubscribe();
        const slot = composer.passes.indexOf(this);
        if (slot >= 0) composer.passes[slot] = original;
        options.onUnavailable();
        console.error(error);
      } finally {
        engine.arms.group.visible = wasVisible;
        actor.visible = false;
      }
      if (!presented) return original.render(...args);
      // Only a successfully rendered final pose can release the deferred room action.
      const done = afterFrame;
      afterFrame = null;
      if (done && !engine.renderer.getContext().isContextLost()) done();
      else if (done) options.gate.cancel();
    }
  }
  const pass = new AlexRoomPass(scene, camera);
  composer.passes[index] = pass;
  const lost = () => options.gate.cancel();
  engine.renderer.domElement.addEventListener("webglcontextlost", lost);
  window.addEventListener("keydown", changeView);
  return () => {
    unsubscribe();
    engine.renderer.domElement.removeEventListener("webglcontextlost", lost);
    window.removeEventListener("keydown", changeView);
    const slot = composer.passes.indexOf(pass);
    if (slot >= 0) composer.passes[slot] = original;
    pass.dispose();
    gait.reset();
    take.dispose();
    release(model);
  };
}

export function mountAlex607(engine: Engine, store: ChapterStore, options: AlexRoomOptions) {
  let dead = false;
  let unmount: (() => void) | undefined;
  new GLTFLoader().load(new URL("./alex-607.glb", import.meta.url).href, model => {
    if (dead || engine.disposed) return release(model);
    try { unmount = install(engine, store, model, options); }
    catch (error) { release(model); options.onUnavailable(); console.error(error); return; }
    options.onReady(model);
  }, undefined, error => {
    if (!dead) { options.onUnavailable(); console.error(error); }
  });
  return () => {
    dead = true;
    unmount?.();
  };
}
