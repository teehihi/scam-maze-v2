import { MeshStandardMaterial, ShaderLib, Texture, type WebGLRenderer } from "three";
import { describe, expect, it } from "vitest";
import { installQ10PaverWeather } from "../testbus/openworld/simulation/q10PaverWeather";
import { SAIGON_SHADER_UNIFORMS } from "../testbus/openworld/world/pbrTextures";
import { addThiNgheAlleyFinish } from "./thiNgheAlleyFinish";
import { paintAlexDraftWalk } from "./draftAlexPaving";

function compile(material: MeshStandardMaterial) {
  const shader = {
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, { value: number }>,
  };
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
  return shader;
}

describe("Q10 wet paving", () => {
  it("retains the live weather uniform, uses the fan phase, and composes with the alley mortar", () => {
    const mat = new MeshStandardMaterial({ map: new Texture() });
    const wet = { value: .04 };
    installQ10PaverWeather(mat, wet);
    addThiNgheAlleyFinish(mat, "sidewalk");
    const key = mat.customProgramCacheKey();
    const { uniforms, fragmentShader: fragment } = compile(mat);
    expect(uniforms.uPaverWet).toBe(wet);
    wet.value = .86;
    expect(uniforms.uPaverWet.value).toBe(.86);
    expect(mat.customProgramCacheKey()).toBe(key);
    expect(fragment).toContain("vec2 paver = vMapUv;");
    expect(fragment).toContain("paverSheen = film * mix(glaze");
    expect(fragment).toContain("bevelSlope += tilt");
    const sampling = /sampler2D|texture2D\(/g;
    expect(fragment.match(sampling)).toEqual(ShaderLib.standard.fragmentShader.match(sampling));
    expect(fragment.indexOf("diffuseColor.rgb *= pigment")).toBeLessThan(fragment.indexOf("float oldGrey"));
    expect(fragment.indexOf("roughnessFactor = pavementRoughness")).toBeGreaterThan(fragment.indexOf("#include <roughnessmap_fragment>"));
    expect(fragment.indexOf("roughnessFactor = pavementRoughness")).toBeLessThan(fragment.indexOf("#include <lights_physical_fragment>"));
  });

  it("only replaces the masked part of native paving and preserves clipping", () => {
    const mat = new MeshStandardMaterial({ map: new Texture() });
    mat.onBeforeCompile = (s) => { s.fragmentShader += "\n// existing clipping"; };
    const overlay = new Texture();
    paintAlexDraftWalk(mat, overlay);
    const { uniforms, fragmentShader: fragment } = compile(mat);
    expect(uniforms.uPaverWet).toBe(SAIGON_SHADER_UNIFORMS.uWetness);
    expect(fragment).toContain("existing clipping");
    expect(fragment).toContain("vec2 paver = vec2(vAlexWalkPos.x,-vAlexWalkPos.z)*0.66");
    expect(fragment).toMatch(/if \(alexWalk\)\s*\{\s*metalnessFactor/);
    expect(fragment).toMatch(/if \(alexWalk\)\s*\{\s*vec2 paver/);
  });

  it("does not double-shade a native market apron that already carries the weather treatment", () => {
    const map = new Texture();
    map.name = "q10-fan-apron";
    const mat = new MeshStandardMaterial({ map });
    installQ10PaverWeather(mat, { value: .2 });
    paintAlexDraftWalk(mat, new Texture());
    const { fragmentShader: fragment } = compile(mat);
    expect(fragment.match(/uniform float uPaverWet;/g)).toHaveLength(1);
    expect(fragment).not.toContain("uAlexPaving");
  });
});
