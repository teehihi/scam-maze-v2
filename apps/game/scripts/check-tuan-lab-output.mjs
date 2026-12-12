// Usage: node scripts/check-tuan-lab-output.mjs [directory of production vite build]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
if (!existsSync(resolve(root,"index.html"))) throw Error("Build the game first: index.html not found");
const files = readdirSync(root,{recursive:true}).filter(path=>/\.(?:html|js|mjs|css)$/.test(path));
if (!files.some(path=>path.endsWith(".js"))) throw Error("No production JavaScript was built");
for (const path of files) {
  const source = readFileSync(resolve(root,path),"utf8");
  if (/tuan-lab|tuanLabEntry|tuanLabStage|tuanLabTakes|actor-lab|Đặt lại phòng thử/.test(path+"\n"+source)) {
    throw Error("Development-only Tuấn lab found in " + path);
  }
}
console.log("Tuấn lab absent from "+files.length+" built HTML, JS and CSS files.");
