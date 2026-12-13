import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const checker = fileURLToPath(new URL("./check-tuan-lab-output.mjs", import.meta.url));

function testBundle(run) {
  const dir = mkdtempSync(join(tmpdir(), "scammaze-lab-scan-"));
  try {
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), '<script type="module" src="/assets/game.js"></script>');
    writeFileSync(join(dir, "assets/game.js"), 'const available = ["RiceMeal", "livingMarket", "tuanMouthTracks"];');
    run(dir, () => spawnSync(process.execPath, [checker, dir], { encoding: "utf8" }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("passes a production game with actual chapter and actor content", () => testBundle((_, scan) => {
  const result = scan();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /All three Chapter 1 labs absent/);
}));

for (const [title, file, marker] of [
  ["Tuấn", "tuan-lab.html", "actor-lab"],
  ["Chapter 1", "assets/game.js", '"Phòng kiểm thử Chapter 1"'],
  ["Meal", "assets/RiceScene-8a9f.js", "export const dev = true"],
  ["Meal", "assets/game.js", '"scammaze-v2:dev:isolated-meal"'],
  ["Meal", "assets/game.js", '"<div id=\'meal-lab\'></div>"'],
]) {
  test(`rejects the ${title} dev fixture in ${file}`, () => testBundle((dir, scan) => {
    writeFileSync(join(dir, file), marker);
    const result = scan();
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`Development-only ${title} lab found in ${file}`), result.stderr);
  }));
}
