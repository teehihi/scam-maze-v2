import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { createSaigonHorizon } from "./saigonHorizon";
import { cityPlan } from "./cityPlan";
import { installSaigonDaySky, SAIGON_FAR_CLOUD_HEIGHT_M, SAIGON_NEAR_CLOUD_HEIGHT_M, SAIGON_DAY_SKY_URL } from "./saigonDaySky";

describe("visible daytime sky", () => {
  it("places persistent roof profiles outside every traversable corner", () => {
    const {uDistrictFrame, uSkyDistricts} = createSaigonHorizon();
    const {x, y, z: near, w: far} = uDistrictFrame.value;
    const frame = cityPlan.frame;
    for (const a of [frame.x0, frame.x1]) for (const b of [frame.z0, frame.z1]) {
      expect(Math.hypot(a - x, b - y)).toBeLessThan(near - 350);
    }
    expect(far).toBeGreaterThan(near + 900);
    const tex = uSkyDistricts.value;
    expect(tex.wrapS).toBe(THREE.RepeatWrapping);
    expect(tex.image.data.byteLength).toBe(16 * 1024);
    const pixels = new Uint8Array(tex.image.data.buffer);
    const low = pixels.filter((_, i) => i % 4 === 0);
    const high = pixels.filter((_, i) => i % 4 === 1);
    expect(Math.min(...low)).toBeGreaterThanOrEqual(7);
    expect(Math.max(...low)).toBeLessThan(25);
    expect(Math.max(...high)).toBeGreaterThan(80);
    const other = createSaigonHorizon().uSkyDistricts.value;
    expect(tex.image.data).toEqual(other.image.data);
    tex.dispose();
    other.dispose();
  });

  it("keeps live night and weather uniforms, degrades without a texture, and restores the shared dome", () => {
    const original = new THREE.ShaderMaterial({
      uniforms: {uNight:{value:0.95},uRain:{value:0.2},uTime:{value:15},uCloudCover:{value:.18}},
      fragmentShader:"void main(){ gl_FragColor = vec4(col, 1.0); }",
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(),original);
    sky.renderOrder=-10;
    const texture = new THREE.Texture();
    const dispose = vi.spyOn(texture,"dispose");
    let loaded: ((t:THREE.Texture)=>void)|undefined;
    const loader = new THREE.TextureLoader();
    vi.spyOn(loader,"load").mockImplementation((url, done) => {
      expect(url).toBe(SAIGON_DAY_SKY_URL);
      loaded=done;
      return texture;
    });
    const restore = installSaigonDaySky(sky,loader);
    const material=sky.material;
    expect(material).not.toBe(original);
    expect(sky.renderOrder).toBeGreaterThan(0);
    expect(material.transparent).toBe(false);
    expect(material.depthTest).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.vertexShader).toContain("gl_Position.z = gl_Position.w");
    expect(material.vertexShader).toContain("USE_REVERSEDEPTHBUF");
    expect(material.uniforms.uNight).toBe(original.uniforms.uNight);
    expect(material.uniforms.uRain).toBe(original.uniforms.uRain);
    expect(material.uniforms.uTime).toBe(original.uniforms.uTime);
    expect(material.uniforms.uCloudCover).toBe(original.uniforms.uCloudCover);
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.minFilter).toBe(THREE.LinearFilter);
    expect(material.uniforms.uSaigonDaySkyReady.value).toBe(0);
    loaded?.(texture);
    expect(material.uniforms.uSaigonDaySkyReady.value).toBe(1);
    expect(material.fragmentShader).toContain("1.0 - smoothstep(0.09, 0.4, uNight)");
    expect(material.fragmentShader).toContain("1.0 - smoothstep(0.0, 0.17, uRain)");
    expect(material.fragmentShader).toContain("saigonCloudMatte(x + period, v, nearLayer)");
    expect(material.fragmentShader).toContain("mix(outgoing, incoming, smoothstep(0.0, overlap, x))");
    expect(SAIGON_FAR_CLOUD_HEIGHT_M).toBeGreaterThan(SAIGON_NEAR_CLOUD_HEIGHT_M * 2);
    expect(material.fragmentShader).toContain("direction.xz * (height / max(direction.y, 0.002))");
    expect(material.fragmentShader).toContain("point - wind * elapsed");
    expect(material.fragmentShader).toContain(`saigonWindProjectedCloudUV(d, ${SAIGON_FAR_CLOUD_HEIGHT_M.toFixed(1)}`);
    expect(material.fragmentShader).toContain(`saigonWindProjectedCloudUV(d, ${SAIGON_NEAR_CLOUD_HEIGHT_M.toFixed(1)}`);
    expect(material.fragmentShader).toContain("sampleSaigonCloudLayer(farUV.x, farUV.y, 0.0)");
    expect(material.fragmentShader).toContain("sampleSaigonCloudLayer(nearUV.x, nearUV.y, 1.0)");
    expect(material.fragmentShader).toContain("vec3 blue = saigonClearBlue(panoV)");
    expect(material.fragmentShader).toContain("clearPatch * midday");
    expect(material.fragmentShader).toContain("1.0 - smoothstep(0.44, 0.68, uCloudCover)");
    expect(material.fragmentShader).toContain("smoothstep(20.0, 80.0, uSaigonSkyHeight)");
    expect(material.fragmentShader).toContain("smoothstep(-0.009, 0.028, d.y)");
    expect(original.fragmentShader).not.toContain("uSaigonDaySky");
    expect(material.fragmentShader).toContain("districtHorizon(col, d, footprint");
    const releaseHorizon = vi.spyOn(material.uniforms.uSkyDistricts.value, "dispose");
    restore();
    expect(sky.material).toBe(original);
    expect(sky.renderOrder).toBe(-10);
    expect(dispose).toHaveBeenCalledOnce();
    expect(releaseHorizon).toHaveBeenCalledOnce();
  });

  it.each([["preview", 1, 1.3], ["chapter", 2, 1.26]] as const)(
    "calibrates only the HDR gameplay target in %s",
    (presentation, mode, exposure) => {
      const original = new THREE.ShaderMaterial({fragmentShader:"void main(){ gl_FragColor = vec4(col, 1.0); }"});
      const sky = new THREE.Mesh(new THREE.SphereGeometry(), original);
      const onBeforeRender = vi.fn();
      sky.onBeforeRender = onBeforeRender;
      const loader = new THREE.TextureLoader();
      vi.spyOn(loader, "load").mockReturnValue(new THREE.Texture());
      const restore = installSaigonDaySky(sky, loader, presentation);
      const renderTarget = vi.fn();
      const renderer = { getRenderTarget: renderTarget, toneMappingExposure: 1.3 } as unknown as THREE.WebGLRenderer;
      const camera = new THREE.Camera();
      const draw = () => {
        camera.updateMatrixWorld();
        sky.onBeforeRender(renderer, new THREE.Scene(), camera, sky.geometry, sky.material, null as never);
      };

      draw();
      expect(sky.material.uniforms.uSaigonSkyPresentation.value).toBe(0);
      expect(sky.material.uniforms.uSaigonSkyHeight.value).toBe(0);

      const hdr = new THREE.WebGLRenderTarget(16, 16, {type:THREE.HalfFloatType});
      renderTarget.mockReturnValue(hdr);
      draw();
      expect(sky.material.uniforms.uSaigonSkyPresentation.value).toBe(0);
      hdr.depthTexture = new THREE.DepthTexture(16, 16);
      camera.position.y = 74.96;
      draw();
      expect(sky.material.uniforms.uSaigonSkyHeight.value).toBe(74.96);
      expect(sky.material.uniforms.uSaigonSkyPresentation.value).toBe(mode);
      expect(sky.material.uniforms.uSaigonSkyExposure.value).toBe(exposure);
      expect(onBeforeRender).toHaveBeenCalledTimes(3);
      hdr.dispose();

      restore();
      expect(sky.onBeforeRender).toBe(onBeforeRender);
      expect(sky.material).toBe(original);
    },
  );

});
