import * as T from "three";
import { describe, expect, it } from "vitest";
import { attachHumanGroundShadow } from "./humanGroundShadow";
import { upgradeHumanMaterials } from "./humanRealism";

const lowSun = { sunDir: new T.Vector3(1, .28, 0).normalize(), night: 0, rain: 0 };

describe("Saigon's animated actor grounding", () => {
  it("moves the one contact patch with the actor and keeps the sun direction in world space", () => {
    const actor = new T.Group();
    const shadow = attachHumanGroundShadow(actor);
    const u = shadow.patch.material.uniforms;
    shadow.update(4, lowSun);
    expect(actor.children).toEqual([shadow.patch]);
    expect(u.uAway.value.x).toBeCloseTo(-1);
    expect(u.uSunWeight.value).toBeGreaterThan(.2);
    actor.rotation.y = Math.PI / 2;
    actor.position.set(-18, .16, -130);
    shadow.update(4, lowSun);
    expect(u.uAway.value.x).toBeCloseTo(0);
    expect(u.uAway.value.y).toBeCloseTo(1);
    expect(shadow.patch.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(-18, .172, -130))).toBeLessThan(1e-6);
    expect(shadow.patch.castShadow).toBe(false);
    expect(shadow.patch.material.depthWrite).toBe(false);
    shadow.dispose();
    expect(actor.children).toHaveLength(0);
  });

  it("softens on a rainy day, leaves contact at night, and fades before the distant crowd", () => {
    const shadow = attachHumanGroundShadow(new T.Group());
    const u = shadow.patch.material.uniforms;
    shadow.update(8, lowSun);
    const clear = u.uSunWeight.value;
    const morningReach = u.uReach.value;
    shadow.update(8, { ...lowSun, sunDir: new T.Vector3(.2, .98, 0).normalize() });
    expect(u.uReach.value).toBeLessThan(morningReach);
    shadow.update(8, { ...lowSun, rain: .95 });
    expect(u.uSunWeight.value).toBeLessThan(clear * .30);
    shadow.update(24, { ...lowSun, night: 1 });
    expect(u.uSunWeight.value).toBe(0);
    expect(u.uFade.value).toBeGreaterThan(0);
    expect(u.uFade.value).toBeLessThan(1);
    expect(shadow.patch.visible).toBe(true);
    shadow.update(32, lowSun);
    expect(shadow.patch.visible).toBe(false);

    const seated = attachHumanGroundShadow(new T.Group(), { sheltered: true, height: .398 });
    seated.update(1, lowSun);
    expect(seated.patch.material.uniforms.uSunWeight.value).toBe(0);
    expect(seated.patch.position.y).toBe(.398);
  });

  it("receives static shadow without leaving animated silhouettes in the cached sun map", () => {
    const mat = new T.MeshStandardMaterial({ name: "Material.001", metalness: 1 });
    const body = new T.SkinnedMesh(new T.BufferGeometry(), mat);
    const actor = new T.Group().add(body);
    attachHumanGroundShadow(actor);
    upgradeHumanMaterials(actor);
    expect(body.castShadow).toBe(false);
    expect(body.receiveShadow).toBe(true);
    expect(mat.metalness).toBe(.02);
    expect(mat.roughness).toBe(.76);
    expect(actor.children[1].receiveShadow).toBe(false);
  });

  it("applies per-surface strength to the shared sky probe without nesting shader hooks", () => {
    const skin = new T.MeshStandardMaterial({ name: "skin" });
    const eye = new T.MeshStandardMaterial({ name: "iris" });
    const localProbe = new T.Texture();
    const explicit = new T.MeshStandardMaterial({ name: "glass", envMap: localProbe });
    const actor = new T.Mesh(new T.BufferGeometry(), [skin, eye, explicit]);
    upgradeHumanMaterials(actor);
    const hook = eye.onBeforeCompile;
    upgradeHumanMaterials(actor);
    expect(eye.onBeforeCompile).toBe(hook);
    const compile = (mat: T.MeshStandardMaterial) => {
      const shader = { fragmentShader: "#include <envmap_physical_pars_fragment>\n#include <opaque_fragment>", uniforms: {} } as Parameters<typeof mat.onBeforeCompile>[0];
      mat.onBeforeCompile(shader, {} as T.WebGLRenderer);
      return shader;
    };
    expect(compile(skin).uniforms.uHumanProbeStrength.value).toBe(.74);
    const eyeShader = compile(eye);
    expect(eyeShader.uniforms.uHumanProbeStrength.value).toBe(1.35);
    expect(eyeShader.fragmentShader).toContain("envMapColor.rgb * (envMapIntensity * uHumanProbeStrength)");
    expect(compile(explicit).uniforms.uHumanProbeStrength).toBeUndefined();
    expect(explicit.envMap).toBe(localProbe);
  });
});
