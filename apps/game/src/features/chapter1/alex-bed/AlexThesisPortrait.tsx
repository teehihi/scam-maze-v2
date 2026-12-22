import { useLayoutEffect, useRef } from "react";
import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, PerspectiveCamera,
  Quaternion, Scene, SkinnedMesh, Vector3, WebGLRenderer,
} from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { createAlexBedPresentation } from "./createAlexBedPresentation";
import { sampleThesisFace } from "./thesisFace";

// The laptop fills the player's view when the line starts. Use a small transparent
// portrait of the same loaded character, without moving the player or the bed rig.
export function createThesisPortrait(canvas: HTMLCanvasElement, model: GLTF) {
  const clip = model.animations.find(animation => animation.name === "AlexBed");
  if (!clip) throw new Error("Missing AlexBed pose");
  const actor = clone(model.scene);
  actor.visible = true;
  const head = actor.getObjectByName("head");
  if (!head) throw new Error("Missing Alex head");
  const scene = new Scene();
  scene.add(actor);
  const camera = new PerspectiveCamera(26.4, 1, .025, 4);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setSize(320, 320, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const take = createAlexBedPresentation({
    actor, clip, startAt: "door", outfit: "home", onDone() {}, onSkip() {},
  });
  const rotation = head.getWorldQuaternion(new Quaternion());
  const centre = head.getWorldPosition(new Vector3()).add(new Vector3(0, -.015, .061).applyQuaternion(rotation));
  const place = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(rotation).add(centre);
  camera.position.copy(place(-.16, .022, .84));
  camera.up.applyQuaternion(rotation);
  camera.lookAt(centre);
  scene.add(new HemisphereLight(0xf6f7ff, 0xf5ddcd, 1.1));
  const light = (color: number, intensity: number, x: number, y: number, z: number) => {
    const sun = new DirectionalLight(color, intensity);
    sun.position.copy(place(x, y, z));
    sun.target.position.copy(centre);
    scene.add(sun, sun.target);
  };
  light(0xffebd5, 2, -3.25, 4.4, 4.1);
  light(0xc9dfff, .92, 3.7, 1.1, 2.9);
  light(0xd3e4ff, 2.55, 2.3, 2.7, -2);
  light(0xffefe0, 1.35, -2.5, 1.45, -1.95);
  const hide = () => { canvas.hidden = true; take.setSpeech(); };
  return {
    warm() {
      hide();
      // Compile the existing mouth material while the desk opens, before playback.
      take.setMouthOpen(.2);
      renderer.render(scene, camera);
      take.setMouthOpen(0);
    },
    draw(ms: number) {
      if (renderer.getContext().isContextLost() || !sampleThesisFace(take, ms)) {
        hide();
        return;
      }
      renderer.render(scene, camera);
      canvas.hidden = false;
    },
    hide,
    dispose() {
      hide();
      take.dispose();
      // SkeletonUtils cloned the skeletons. The source meshes and maps still belong to Room.
      actor.traverse(node => { if (node instanceof SkinnedMesh) node.skeleton.dispose(); });
      renderer.dispose();
    },
  };
}

export function AlexThesisPortrait({ model, clock }: { model: GLTF; clock: (() => number) | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<ReturnType<typeof createThesisPortrait> | null>(null);
  useLayoutEffect(() => {
    try {
      portrait.current = createThesisPortrait(canvas.current!, model);
      portrait.current.warm();
    } catch {
      // A device without a second WebGL context still has the normal voice and captions.
      portrait.current?.dispose();
      portrait.current = null;
    }
    return () => { portrait.current?.dispose(); portrait.current = null; };
  }, [model]);
  useLayoutEffect(() => {
    const face = portrait.current;
    if (!face || !clock) return;
    let frame = 0;
    const draw = () => {
      if (document.hidden) { face.hide(); frame = requestAnimationFrame(draw); return; }
      try { face.draw(clock()); }
      catch { face.hide(); return; }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(frame); face.hide(); };
  }, [clock, model]);
  return <canvas ref={canvas} hidden aria-hidden="true" data-testid="alex-thesis-portrait"
    className="pointer-events-none fixed bottom-0 left-[1.5vw] z-[49]"
    style={{ width: "min(19vw, 31vh, 240px)", maskImage: "linear-gradient(black 80%, transparent)" }} />;
}
