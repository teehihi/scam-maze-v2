import { ShaderLib, type WebGLRenderer } from "three";
import { StreetIrradiance } from "./streetIrradiance";
import { expect, it } from "vitest";
import { BANK_CHUNK_METRES, canalBankParts, canalMasonry } from "./cityThiNgheBank";
import { THI_NGHE_DECK } from "./cityThiNgheBridge";

it("keeps the raised bank inside blocked water and leaves every bridge open", () => {
  const canal = { x0:120, x1:720, z0:-312, z1:-288 };
  const decks = [THI_NGHE_DECK, { x0:198, x1:211, z0:-320, z1:-276 }];
  const { stone, rail, runs } = canalBankParts(canal, decks);
  for (const run of runs) {
    const posts = stone.filter(p => p.z === run.z && p.sy === .87 && p.x >= run.start && p.x <= run.end + 1e-6);
    // Every original bay still has three rails in the same distance cell.
    const pipes = rail.filter(p => p.z === run.z && p.x > run.start && p.x < run.end);
    for (const y of [.44, .70, .98]) {
      const row = pipes.filter(p => p.y === y);
      let cursor = run.start;
      for (const bar of row) {
        expect(bar.x - bar.sx / 2).toBeCloseTo(cursor, 7);
        const edge = bar.x + bar.sx / 2;
        const bays = posts.slice(1).filter(p => p.x > cursor + 1e-6 && p.x <= edge + 1e-6);
        expect(bays.at(-1)?.x).toBeCloseTo(edge, 7);
        expect(bays.length).toBeLessThanOrEqual(8);
        for (const end of bays) {
          const middle = (end.x + cursor) * .5;
          expect(Math.floor(middle / BANK_CHUNK_METRES)).toBe(Math.floor(bar.x / BANK_CHUNK_METRES));
          cursor = end.x;
        }
      }
      expect(cursor).toBeCloseTo(run.end, 7);
    }
    expect(posts[0].x).toBeCloseTo(run.start);
    expect(posts.at(-1)?.x).toBeCloseTo(run.end);
    expect(decks.every(d => run.end < d.x0 || run.start > d.x1)).toBe(true);
  }
  expect(rail.length).toBeGreaterThan(100);
  const bays = stone.filter(p => p.sy === .87).length - runs.length;
  expect(rail.length).toBeLessThan(3 * bays / 5);
  expect(rail.some(p => p.z < -300)).toBe(true);
  expect(rail.some(p => p.z > -300)).toBe(true);
  for (const p of [...stone,...rail]) {
    if (p.y + p.sy > 0) {
      if (p.z - p.sz / 2 < canal.z0 || p.z + p.sz / 2 > canal.z1) throw Error("Raised bank outside water");
    }
    for (const d of decks) if (p.x - p.sx / 2 < d.x1 && p.x + p.sx / 2 > d.x0) throw Error("Intruded on deck");
  }
});

it("applies metre-scale concrete, runoff and local shadowing in the same draw", () => {
  const canal = { x0: 120, x1: 720, z0: -312, z1: -288 };
  const surface = canalMasonry(canal);
  const sky = new StreetIrradiance([], []);
  const restore = sky.receive(surface);
  const shader = {
    vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, unknown>,
  };
  surface.onBeforeCompile(shader as Parameters<typeof surface.onBeforeCompile>[0], {} as WebGLRenderer);
  expect(surface.map?.userData.src).toContain("concrete_wall_007-map");
  expect(shader.vertexShader).toContain("fuv /= 2.350");
  expect(shader.vertexShader).toContain("vJointX.zw = run.xy");
  expect(shader.fragmentShader).toContain("float casterX");
  expect(shader.uniforms.uBankLimits).toEqual({ value: [-312, -288] });
  expect(shader.uniforms.uStreetIrradiance).toEqual({ value: sky.texture });
  expect(shader.fragmentShader).toContain("float waterSide");
  expect(shader.fragmentShader).toContain("float slabMacro");
  const {rail} = canalBankParts(canal, [THI_NGHE_DECK]);
  const bars = [...new Set(rail.map(rod => rod.y))];
  expect(shader.fragmentShader).toContain(`vec3(${bars.join(",")})-crossing`);
  expect(shader.fragmentShader).toContain("offset*toward > 0.");
  expect(shader.fragmentShader).toContain("reflectedLight.directDiffuse *= lightAccess");
  restore();
  surface.dispose();
  sky.texture.dispose();
});
