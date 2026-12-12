// Keep the original script path for existing build checks; this now checks all Chapter 1 labs.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
if (!existsSync(resolve(root, "index.html"))) throw Error("Build the game first: index.html not found");
const files = readdirSync(root, { recursive: true }).filter(path => /\.(?:html|js|mjs|css)$/.test(path));
if (!files.some(path => /\.(?:js|mjs)$/.test(path))) throw Error("No production JavaScript was built");

// Deliberately test entry and UI markers, not shared game logic: the live
// story, servings, mouth tracks, actor rigs and phone must stay in the build.
const labs = [
  ["Tuấn", /tuan-lab|tuanLab(?:Entry|Stage|Takes)|actor-lab|Đặt lại phòng thử/i],
  ["Chapter 1", /chapter-lab|chapterLab(?:Entry|Sessions)|Phòng kiểm thử Chapter 1|F2 opens lab/i],
  ["Meal", /chapter-meal-lab|scammaze-v2:dev:isolated-meal|(?:^|[/"])RiceScene(?:\.(?:tsx|js)|-)|id=["']meal-lab["']/i],
];
for (const path of files) {
  const source = readFileSync(resolve(root, path), "utf8");
  for (const [name, marker] of labs) {
    if (marker.test(path + "\n" + source)) {
      throw Error(`Development-only ${name} lab found in ${path}`);
    }
  }
}
console.log(`All three Chapter 1 labs absent from ${files.length} built HTML, JS and CSS files.`);
