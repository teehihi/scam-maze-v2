// @vitest-environment node
import * as T from "three";
import { describe, expect, it } from "vitest";
import { upgradeHumanMaterials } from "./humanRealism";
import { attachLandlordSkinLight } from "./landlordSkinLight";

describe("Tuấn receives consistent courtyard bounce at the skin seams", () => {
  it("keeps the head mask and gives both limb materials matched fill without repainting the asset", () => {
    const map = new T.Texture();
    map.colorSpace = T.SRGBColorSpace;
    const body = new T.MeshStandardMaterial({ name: "Material.001", map });
    const hands = new T.MeshStandardMaterial({ name: "Tuan skin at hands", map, roughness: .89 });
    const arms = new T.MeshStandardMaterial({ name: "Tuấn MakeHuman anatomy transfer", roughness: .9, vertexColors:true });
    const other = new T.MeshStandardMaterial({ name: "AirPods material" });
    const root = new T.Group();
    for (const mat of [body, hands, arms, other]) root.add(new T.SkinnedMesh(new T.BufferGeometry(), mat));
    upgradeHumanMaterials(root);
    const update = attachLandlordSkinLight(root);
    expect(hands.roughness).toBe(.89);
    expect(arms.roughness).toBe(.9);
    expect(hands.envMapIntensity).toBe(arms.envMapIntensity);
    expect(hands.map?.colorSpace).toBe(T.SRGBColorSpace);
    expect(arms.vertexColors).toBe(true);
    expect([hands, arms].every(mat => mat.metalness === 0 && mat.emissive.getHex() === 0)).toBe(true);
    expect(hands.customProgramCacheKey()).toBe(arms.customProgramCacheKey());
    expect(hands.customProgramCacheKey()).not.toBe(body.customProgramCacheKey());
    function compile(mat: T.MeshStandardMaterial) {
      const program = { vertexShader:'#include <common>\n#include <begin_vertex>',
        fragmentShader:'#include <common>\n#include <lights_fragment_end>',
        uniforms:{} } as Parameters<typeof mat.onBeforeCompile>[0];
      mat.onBeforeCompile(program, {} as T.WebGLRenderer);
      return program;
    }
    const faceShader = compile(body), handShader = compile(hands), armShader = compile(arms), accessoryShader = compile(other);
    expect(faceShader.vertexShader).toContain("smoothstep(.68,.79,position.y)");
    expect(handShader.vertexShader).toContain("vTuanHead = .84");
    expect(handShader.vertexShader).toBe(armShader.vertexShader);
    expect(handShader.fragmentShader).toContain("irradiance +=");
    expect(accessoryShader.uniforms.tuanCourtyardBounce).toBeUndefined();
    update(0,0);
    expect(handShader.uniforms.tuanCourtyardBounce.value).toBeCloseTo(.86);
    update(1,0);
    expect(armShader.uniforms.tuanCourtyardBounce.value).toBeCloseTo(.063);
  });
});
