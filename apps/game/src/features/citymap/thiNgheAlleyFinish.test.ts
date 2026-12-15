import { MeshStandardMaterial, ShaderLib, type WebGLRenderer } from "three";
import { describe, expect, it } from "vitest";
import { installSaigonRoadWeather } from "../testbus/openworld/world/saigonRoadWeather";
import { addThiNgheAlleyFinish, thiNgheAlleyFinishStrength } from "./thiNgheAlleyFinish";

describe("Thị Nghè north-bank road finish", () => {
  it("fades only near the reviewed strip and stops on a tier downgrade", () => {
    expect(thiNgheAlleyFinishStrength(433, -350, true)).toBe(1);
    expect(thiNgheAlleyFinishStrength(433, -350, false)).toBe(0);
    expect(thiNgheAlleyFinishStrength(500, -350, true)).toBeGreaterThan(0);
    expect(thiNgheAlleyFinishStrength(500, -350, true)).toBeLessThan(1);
    expect(thiNgheAlleyFinishStrength(520, -350, true)).toBe(0);
    expect(thiNgheAlleyFinishStrength(433, -420, true)).toBe(1);
    expect(thiNgheAlleyFinishStrength(433, -242, true)).toBe(0);
  });

  it("changes asphalt tint before the existing wet-road shader, without another texture lookup", () => {
    const mat = new MeshStandardMaterial();
    const wetness = { value: 0.86 };
    installSaigonRoadWeather(mat, { uWetness: wetness, uNight: { value: 0.5 }, uRain: { value: 0.6 }, uTime: { value: 1 } });
    const baseKey = mat.customProgramCacheKey();
    expect(baseKey).toMatch(/^saigon-road-weather-v\d+-city-ripples$/);
    const strength = { value: 1 };
    addThiNgheAlleyFinish(mat, "asphalt", strength);
    const shader = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader, uniforms: {} };
    mat.onBeforeCompile(shader as Parameters<typeof mat.onBeforeCompile>[0], {} as WebGLRenderer);
    const layerStart = shader.fragmentShader.indexOf("if (uThiNgheFinish > .001)");
    const wetLayerStart = shader.fragmentShader.indexOf("float roadPuddle = 0.0");
    expect(layerStart).toBeGreaterThan(shader.fragmentShader.indexOf("#include <map_fragment>"));
    expect(wetLayerStart).toBeGreaterThan(layerStart);
    expect(shader.fragmentShader.slice(layerStart, wetLayerStart)).not.toContain("texture2D(");
    expect(shader.fragmentShader).toContain("roadWetRoughness");
    expect(shader.fragmentShader).toContain("rippleSlope");
    expect(shader.uniforms).toMatchObject({ uRoadWet: wetness, uThiNgheFinish: strength });
    expect(mat.customProgramCacheKey()).toBe(baseKey + ":thi-nghe-alley-v2:asphalt");
  });
});
