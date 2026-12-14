// @vitest-environment node
import { DataTexture, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { expect, it } from "vitest";
import { KhuphoRain } from "./KhuphoRain";

it("uses camera-relative streak motion and rejects camera cuts without adding draws", () => {
  const rain = new KhuphoRain(1800, new Vector3(), new Vector3());
  const { uniforms } = rain.object.material as ShaderMaterial;
  const eye = new Vector3(0, 1.62, -1);
  const wind = new Vector2(1, 0);
  const domain = { texture: new DataTexture(), bounds: new Vector4(0, 0, 1/64, .9) };
  rain.setLighting(domain);
  expect(uniforms.uRainDomain.value).toBe(domain.bounds);
  expect(uniforms.uRainLighting.value).toBe(domain.texture);
  rain.update(1, eye, .36, wind, 1, 0);
  expect(uniforms.uVelocity.value.length()).toBe(0);
  expect(rain.object.geometry.drawRange.count).toBeLessThan(1800);
  eye.x += .15;
  rain.update(1.05, eye, 1, wind, .65, 0);
  expect(uniforms.uVelocity.value.x).toBeCloseTo(3);
  expect(rain.object.geometry.drawRange.count).toBe(3600);
  eye.z += 200;
  rain.update(1.1, eye, 1, wind, .5, 0);
  expect(uniforms.uVelocity.value.length()).toBe(0);
  expect(uniforms.uRainNight.value).toBe(.5);
  rain.setLighting();
  expect(uniforms.uRainLighting.value).toBeNull();
  expect(uniforms.uRainDomain.value.z).toBe(0);
  domain.texture.dispose();
  rain.dispose();
});
