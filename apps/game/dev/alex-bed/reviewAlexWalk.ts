import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { createAlexBedPresentation } from "../../src/features/chapter1/alex-bed/createAlexBedPresentation";
import { createAlexGait } from "../../src/features/chapter1/alex-bed/createAlexGait";
import { createAlexJeansWalk } from "../../src/features/chapter1/alex-bed/createAlexJeansWalk";
import { labels } from "./labels";
import { createWalkTrial } from "./createWalkTrial";
import { readWalk, WALK_BYTES, type WalkData } from "./readWalk";
import { reviewPath } from "./reviewPath";

const fps = 30;
const path = reviewPath(fps);

// Sample each player once. Pausing or seeking then shows the same resolved pose
// on both sides without stepping a live solver backwards or adding root travel.
function performer(model: GLTF, clip: T.AnimationClip, trial?: WalkData | "before" | "after") {
  const actor = clone(model.scene);
  const take = createAlexBedPresentation({ actor, clip, startAt: "door", onDone() {}, onSkip() {} });
  const gait = typeof trial === "string"
    ? createAlexJeansWalk(actor, { relaxed: trial === "after" })
    : trial ? createWalkTrial(actor, trial) : createAlexGait(actor);
  const body = actor.getObjectByName("Body") as T.SkinnedMesh;
  const { bones } = body.skeleton;
  const lids = [body, actor.getObjectByName("Lashes") as T.SkinnedMesh];
  const poses = path.map((p) => {
    gait.update(p.x, p.z, p.yaw, p.dt, false);
    const pose = new Float32Array(bones.length * 7 + 1);
    bones.forEach((b, i) => {
      b.position.toArray(pose, 7 * i);
      b.quaternion.toArray(pose, 7 * i + 3);
    });
    pose[pose.length - 1] = body.morphTargetInfluences![0];
    return pose;
  });
  actor.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  return {
    actor,
    apply(i: number, campus: boolean) {
      take.setOutfit(campus ? "campus" : "home");
      const pose = poses[i];
      bones.forEach((b, j) => {
        b.position.fromArray(pose, 7 * j);
        b.quaternion.fromArray(pose, 7 * j + 3);
      });
      for (const mesh of lids) mesh.morphTargetInfluences![0] = pose[pose.length - 1];
      actor.updateMatrixWorld(true);
    },
  };
}

export function reviewAlexWalk(model: GLTF, clip: T.AnimationClip, query: URLSearchParams) {
  const vi = query.get("lang") === "vi";
  const ui = labels[vi ? "vi" : "en"];
  const get = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
  const play = get<HTMLButtonElement>("play");
  const picker = get<HTMLButtonElement>("bones");
  const slider = get<HTMLInputElement>("timeline");
  const reset = get<HTMLButtonElement>("reset");
  const view = get<HTMLSelectElement>("view");
  const outfit = get<HTMLSelectElement>("outfit");
  const status = get("status");
  const canvas = document.querySelector("canvas")!;
  const file = document.createElement("input");
  file.type = "file";
  file.accept = ".glb";
  file.hidden = true;
  document.querySelector("nav")!.append(file);
  document.querySelector("nav")!.hidden = false;
  get("skip").hidden = true;
  get("subject").textContent = vi ? "ALEX / DÁNG ĐI" : "ALEX / WALK";
  picker.removeAttribute("aria-pressed");
  get("flag").textContent = vi ? "THỬ RIÊNG · CHƯA TÍCH HỢP" : "PRIVATE WALK TEST";
  get("marker").textContent = vi ? "Trái · Hiện tại" : "Left · Original";
  view.replaceChildren(
    new Option(vi ? "Theo dõi" : "Tracking", "track"),
    new Option(vi ? "Chính diện" : "Front", "front"),
    new Option(vi ? "Góc ngang" : "Side", "side"),
  );
  picker.textContent = vi ? "Chọn tệp dáng đi" : "Select walk file";
  play.textContent = ui.play;
  slider.max = String(path.length - 1);
  slider.step = "1";
  slider.value = "0";
  slider.disabled = reset.disabled = play.disabled = true;
  status.textContent = vi
    ? "Chọn alex.optimized.glb để thử trên máy. Tệp không được tải lên."
    : "Select alex.optimized.glb for a local comparison. The file stays on your device.";
  picker.onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files?.[0];
    if (!selected) return;
    picker.disabled = true;
    try {
      if (selected.size !== WALK_BYTES) throw Error("Unexpected size");
      const data = await readWalk(await selected.arrayBuffer());
      try {
        run(data);
      } catch (error) {
        status.hidden = false;
        status.textContent = ui.error;
        console.error(error);
      }
    } catch {
      status.textContent = vi ? "Kiểm tra lại tệp alex.optimized.glb." : "Check the supplied alex.optimized.glb.";
      picker.disabled = false;
    } finally {
      file.value = "";
    }
  };

  if (query.get("walk") === "hands") {
    get("subject").textContent = vi ? "ALEX / BÀN TAY" : "ALEX / HANDS";
    get("marker").textContent = vi ? "Trái · Trước" : "Left · Before";
    outfit.value = "home";
    outfit.disabled = true;
    view.add(new Option(vi ? "Tay trái" : "Left hand", "left"));
    view.add(new Option(vi ? "Tay phải" : "Right hand", "right"));
    run();
  }

  function run(data?: WalkData) {
    const figures = data
      ? [performer(model, clip), performer(model, clip, data)]
      : [performer(model, clip, "before"), performer(model, clip, "after")];
    const rightLabel = data ? (vi ? "Phải · Thử" : "Right · Trial") : (vi ? "Phải · Sau" : "Right · After");
    const scene = new T.Scene();
    scene.background = new T.Color(0x505f70);
    scene.fog = new T.Fog(0x505f70, 5, 11);
    const camera = new T.PerspectiveCamera(30, 1, 0.04, 35);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    const key = new T.DirectionalLight(0xffede1, 2.15);
    key.position.set(1, 7.2, 8);
    key.target.position.set(5, 0.8, 3.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    key.shadow.normalBias = 0.002;
    const fill = new T.DirectionalLight(0xc6ddff, 1.62);
    fill.position.set(3, 2, -3);
    const ground = new T.Mesh(
      new T.PlaneGeometry(48, 48),
      new T.MeshStandardMaterial({ color: 0x515d69, roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    const lines = new T.GridHelper(48, 96, 0x526071, 0x526071);
    lines.position.y = 0.0001;
    scene.add(key, key.target, fill, new T.HemisphereLight(0xf1f4ff, 0xffddc4, 1.45), ground, lines);
    picker.hidden = true;
    slider.disabled = reset.disabled = play.disabled = false;
    status.hidden = true;
    let running = false,
      tick = 0,
      start = 0;
    function draw() {
      const i = slider.valueAsNumber;
      const { x, z, yaw } = path[i];
      const h = Math.max(1, canvas.clientHeight),
        w = Math.max(1, Math.floor(canvas.clientWidth / 2));
      if (canvas.width !== 2 * w || canvas.height !== h) renderer.setSize(2 * w, h, false);
      const angle = view.value === "track" ? 0 : yaw + (view.value === "side" ? Math.PI / 2 : 0);
      const radius = 4.08 * Math.max(1, (0.64 * h) / w);
      camera.position.set(x + radius * Math.sin(angle), 1.13, z + radius * Math.cos(angle));
      camera.aspect = w / h;
      camera.lookAt(x, 0.876, z);
      for (const figure of figures) figure.apply(i, outfit.value === "campus");
      if (view.value === "left" || view.value === "right") {
        const left = view.value === "left";
        const a = yaw + (left ? 1 : -1) * 1.1;
        const hand = figures[0].actor.getObjectByName(left ? "hand_l" : "hand_r")!;
        const target = hand.getWorldPosition(new T.Vector3());
        target.y -= .082;
        const distance = .77 * Math.max(1, (.9 * h) / w);
        camera.position.copy(target).add(new T.Vector3(Math.sin(a), .04, Math.cos(a)).multiplyScalar(distance));
        camera.lookAt(target);
      }
      camera.updateProjectionMatrix();
      renderer.setScissorTest(true);
      figures.forEach((f, side) => {
        renderer.setViewport(w * side, 0, w, h);
        renderer.setScissor(w * side, 0, w, h);
        scene.add(f.actor);
        renderer.render(scene, camera);
        scene.remove(f.actor);
      });
      get("stamp").textContent = rightLabel + "   " + (i + 1) + " / " + path.length;
    }
    function pause() {
      running = false;
      cancelAnimationFrame(tick);
      play.textContent = ui.play;
    }
    function advance(now: number) {
      if (!running) return;
      slider.value = String(Math.min(path.length - 1, Math.floor(((now - start) * fps) / 1000)));
      draw();
      if (slider.valueAsNumber === path.length - 1) pause();
      else tick = requestAnimationFrame(advance);
    }
    play.onclick = () => {
      if (running) return pause();
      if (slider.valueAsNumber === path.length - 1) slider.value = "0";
      start = performance.now() - (slider.valueAsNumber * 1000) / fps;
      running = true;
      play.textContent = ui.pause;
      tick = requestAnimationFrame(advance);
    };
    reset.onclick = () => {
      pause();
      slider.value = "0";
      draw();
    };
    slider.oninput = () => {
      pause();
      draw();
    };
    outfit.onchange = view.onchange = draw;
    window.addEventListener("resize", draw);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    draw();
  }
}
