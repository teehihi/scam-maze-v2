// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as T from "three";
import { bakeStreetCanopy } from "./streetCanopy";

describe("authored street canopy", () => {
  it("packs separate warm and cool falloffs at world positions without changing geometry or the wind hook", () => {
    const group = new T.Group();
    group.position.set(3, 0, -14);
    const leaf = new T.MeshStandardMaterial(), bark = new T.MeshStandardMaterial();
    const crown = new T.Mesh(new T.PlaneGeometry(1, 1), leaf);
    const stem = new T.Mesh(new T.PlaneGeometry(1, 1), bark);
    const adjacent = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
    group.add(crown, stem, adjacent);
    crown.position.y = 6;
    stem.position.x = 16;
    const wind = { value: .3 };
    leaf.onBeforeCompile = shader => { shader.uniforms.wind = wind; };
    const clock = bakeStreetCanopy(group, leaf, bark, [
      { x: 3, z: -13, height: 8, output: .72 },
      { x: 19, z: -11, height: 5.5, output: -.5 },
    ]);
    const a = crown.geometry.getAttribute("streetCanopy");
    const b = stem.geometry.getAttribute("streetCanopy");
    expect(a.array.byteLength).toBe(12);
    expect(a.getX(0)).toBeGreaterThan(.1);
    expect(a.getY(0)).toBe(0);
    expect(b.getY(0)).toBeGreaterThan(.01);
    expect(b.getX(0)).toBe(0);
    expect(a.getZ(0)).toBeGreaterThan(b.getZ(0));
    expect(adjacent.geometry.hasAttribute("streetCanopy")).toBe(false);
    const shader = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof leaf.onBeforeCompile>[0];
    leaf.onBeforeCompile(shader, {} as T.WebGLRenderer);
    expect(shader.uniforms.wind).toBe(wind);
    expect(shader.uniforms.uCanopyNight).toBe(clock);
    expect(shader.fragmentShader).toContain("directionalLights[0].color");
    expect(shader.vertexShader).toContain("vCanopy = streetCanopy;");
    expect(shader.fragmentShader).toContain("diffuseColor.rgb /= max(.5, diffuseColor.a)");
    const stemShader = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof bark.onBeforeCompile>[0];
    bark.onBeforeCompile(stemShader, {} as T.WebGLRenderer);
    expect(stemShader.fragmentShader).not.toContain("diffuseColor.rgb /=");
    expect(group.children).toHaveLength(3);
  });

  it("excludes blocked shop bulbs and light above a street fixture", () => {
    const group = new T.Group(), leaf = new T.MeshStandardMaterial();
    const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), leaf);
    mesh.position.y = 9;
    group.add(mesh);
    bakeStreetCanopy(group, leaf, new T.MeshStandardMaterial(), [
      { x: 0, height: 7, z: 1, output: .7 },
      { x: 0, height: 4, z: 1, output: -.7, bounds: { x0: -1, x1: 1, z0: 1, z1: 4, fade: .5 } },
    ]);
    const packed = mesh.geometry.getAttribute("streetCanopy");
    expect(packed.getX(0)).toBe(0);
    expect(packed.getY(0)).toBe(0);
  });
});
