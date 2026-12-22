import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { initI18n } from "../../src/i18n";
import { setTranslator } from "../../src/features/roomv2/game/strings";
import { BEDSIDE_SECONDS, createAlexBedPresentation, type AlexOutfit } from "../../src/features/chapter1/alex-bed/createAlexBedPresentation";
import { labels, type View } from "./labels";
import { makeStage } from "./stage";

const query = new URLSearchParams(location.search);
const locale = query.get("lang") === "vi" ? "vi" : "en";
const ui = labels[locale];
const i18n = initI18n(locale);
setTranslator((key, options) => i18n.t(key as never, { ...options, ns: "worlds" }));
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const status = get("status");
const play = get<HTMLButtonElement>("play");
const bones = get<HTMLButtonElement>("bones");
const timeline = get<HTMLInputElement>("timeline");
const view = get<HTMLSelectElement>("view");
const outfit = get<HTMLSelectElement>("outfit");
for (const key of ["subject", "flag", "restart", "skip", "bones"] as const) {
  get(key === "restart" ? "reset" : key).textContent = ui[key];
}
for (const [value, label] of Object.entries(ui.sets)) outfit.add(new Option(label, value));
for (const [value, label] of Object.entries(ui.views)) view.add(new Option(label, value));
view.value = Object.hasOwn(ui.views, query.get("view") ?? "") ? query.get("view")! : "room";
outfit.value = query.get("outfit") === "campus" ? "campus" : "home";
timeline.ariaLabel = ui.timeline;
view.ariaLabel = ui.view;
outfit.ariaLabel = ui.outfit;
status.textContent = ui.loading;

async function start() {
  const model = await new GLTFLoader().loadAsync(new URL("../../src/features/chapter1/alex-bed/alex-607.glb", import.meta.url).href);
  const clip = model.animations.find(c => c.name === "AlexBed");
  if (!clip) throw new Error("Missing AlexBed take");
  if (query.get("walk") === "compare" || query.get("walk") === "hands") {
    const { reviewAlexWalk } = await import("./reviewAlexWalk");
    reviewAlexWalk(model, clip, query);
    return;
  }
  const stage = makeStage(document.querySelector("canvas")!, model.scene);
  const evidence = { done: 0, skipped: 0 };
  let running = false;
  let previous = 0;
  let frame = 0;
  let showBones = query.has("bones");
  const create = () => createAlexBedPresentation({
    actor: model.scene, clip, outfit: outfit.value as AlexOutfit,
    startAt: query.has("bedside") ? "bedside" : "door",
    onDone() { evidence.done++; pause(); },
    onSkip() { evidence.skipped++; pause(); },
  });
  let take = create();
  if (query.get("expression") === "demo") {
    const { reviewAlexExpressions } = await import("./reviewAlexExpressions");
    reviewAlexExpressions(take, stage, query);
    return;
  }
  if (query.get("speech") === "thesisStart") {
    const { reviewAlexSpeech } = await import("./reviewAlexSpeech");
    reviewAlexSpeech(take, stage, query);
    return;
  }
  timeline.min = String(take.time);
  // glTF timestamps are float32. End must reach the last tick of the 1 ms slider.
  timeline.max = String(Math.ceil(take.duration * 1000) / 1000);
  function draw() {
    const time = take.time;
    const beat = [0, .53, 2.65, BEDSIDE_SECONDS, 4.36, 5.46, 5.92, 8.17, 9.78].findLastIndex(t => time >= t);
    timeline.value = String(time);
    get("marker").textContent = ui.beats[beat] + "   ·   " + ui.sets[outfit.value as AlexOutfit];
    get("stamp").textContent = time.toFixed(2) + " / " + take.duration.toFixed(2) + " s";
    bones.setAttribute("aria-pressed", String(showBones));
    play.textContent = running ? ui.pause : ui.play;
    stage.render(time, view.value as View, showBones);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(frame);
    play.textContent = ui.play;
  }
  function sample(time: number) {
    pause();
    if (time < take.time || take.status !== "playing") {
      take.dispose();
      take = create();
    }
    take.update(time - take.time);
    draw();
  }
  function advance(now: number) {
    if (!running) return;
    take.update((now - previous) / 1000);
    previous = now;
    draw();
    if (running) frame = requestAnimationFrame(advance);
  }
  function toggle() {
    if (running) return pause();
    if (take.status !== "playing") sample(0);
    running = true;
    previous = performance.now();
    frame = requestAnimationFrame(advance);
  }
  play.onclick = toggle;
  get("skip").onclick = () => { take.skip(); draw(); };
  get("reset").onclick = () => sample(0);
  timeline.oninput = () => sample(timeline.valueAsNumber);
  outfit.onchange = () => { take.setOutfit(outfit.value as AlexOutfit); draw(); };
  view.onchange = draw;
  bones.onclick = () => { showBones = !showBones; draw(); };
  window.addEventListener("resize", draw);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  document.querySelector("nav")!.hidden = query.has("capture");
  status.hidden = true;
  sample(Number(query.get("t")) || 0);
  // Development entry only. Capture the identical model, room and clip used above.
  Object.assign(window, { alexReview: { sample, stage, evidence, current: () => take } });
  if (!query.has("still") && !query.has("t") && !matchMedia("(prefers-reduced-motion: reduce)").matches) toggle();
}

start().catch(error => {
  status.hidden = false;
  status.textContent = ui.error;
  console.error(error);
});
