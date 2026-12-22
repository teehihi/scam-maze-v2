import type { AlexBedPresentation } from "../../src/features/chapter1/alex-bed/createAlexBedPresentation";
import { expressionDemo, expressionDemoDuration as duration } from "./expressionBeats";
import { labels, type View } from "./labels";
import type { makeStage } from "./stage";

/** Silent, opt-in range of motion. No narrative or game clock. */
export function reviewAlexExpressions(
  take: AlexBedPresentation, stage: ReturnType<typeof makeStage>, query: URLSearchParams,
) {
  const vi = query.get("lang") === "vi";
  const ui = labels[vi ? "vi" : "en"];
  const names = vi
    ? { neutral: "Trung tính", joy: "Vui", sadness: "Buồn", anger: "Giận", surprise: "Ngạc nhiên" }
    : { neutral: "Neutral", joy: "Joy", sadness: "Sadness", anger: "Anger", surprise: "Surprise" };
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const slider = get<HTMLInputElement>("timeline");
  const play = get<HTMLButtonElement>("play");
  const view = get<HTMLSelectElement>("view");
  const outfit = get<HTMLSelectElement>("outfit");
  slider.min = "0";
  slider.max = String(duration);
  if (!query.has("view")) view.value = "front";
  document.querySelector("nav")!.hidden = query.has("capture");
  get("skip").hidden = get("bones").hidden = get("status").hidden = true;
  let time = 0;
  let start: number | undefined;
  let frame = 0;

  function draw() {
    cancelAnimationFrame(frame);
    if (start !== undefined) {
      time = Math.min(duration, (performance.now() - start) / 1000);
      if (time === duration) start = undefined;
    }
    const { name, pose } = expressionDemo(time);
    take.setExpression(pose);
    slider.value = String(time);
    get("marker").textContent = names[name ?? "neutral"];
    get("stamp").textContent = time.toFixed(2) + " / " + duration.toFixed(2) + " s";
    play.textContent = start === undefined ? ui.play : ui.pause;
    stage.render(0, view.value as View, false);
    if (start !== undefined) frame = requestAnimationFrame(draw);
  }

  function seek(t: number) {
    time = t;
    if (start !== undefined) start = performance.now() - time * 1000;
    draw();
  }
  play.onclick = () => {
    if (start === undefined) {
      if (time >= duration) time = 0;
      start = performance.now() - time * 1000;
    } else start = undefined;
    draw();
  };
  get("reset").onclick = () => { start = undefined; seek(0); };
  slider.oninput = () => seek(slider.valueAsNumber);
  view.onchange = draw;
  outfit.onchange = () => { take.setOutfit(outfit.value === "campus" ? "campus" : "home"); draw(); };
  window.addEventListener("resize", draw);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) start = undefined;
    draw();
  });
  window.addEventListener("pagehide", () => { start = undefined; cancelAnimationFrame(frame); take.setExpression(); });
  draw();
}
