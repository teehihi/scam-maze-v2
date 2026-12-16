import { MeshStandardMaterial, ShaderLib, Vector3, type WebGLRenderer } from "three";
import { expect, it } from "vitest";
import { StreetIrradiance } from "./streetIrradiance";

function pixel(sky: StreetIrradiance, x: number, z: number) {
  const { data, width } = sky.texture.image;
  const i = Math.floor((x - sky.bounds.x) * sky.bounds.z * width);
  const j = Math.floor((z - sky.bounds.y) * sky.bounds.z * width);
  const k = 4 * (i + j * width);
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return { shade: bytes[k], contact: bytes[k + 1] };
}

const footprint = { x0: -2, x1: 2, z0: -1, z1: 1 };
const block = { ...footprint, heightM: 12 };
const morning = new Vector3(1, 1, 0).normalize();

it("projects across the road away from the sun and leaves corners open", () => {
  const sky = new StreetIrradiance([block], []);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    sky.update(0, 0, new Vector3(x, 1, z).normalize(), 0, false);
    expect(pixel(sky, -8 * x, -8 * z).shade).toBeGreaterThan(200);
    expect(pixel(sky, -8 * x, -2 * z).shade).toBe(0);
    expect(pixel(sky, 8 * x, 8 * z).shade).toBe(0);
  }
  sky.update(0, 0, morning, 0, false);
  expect(pixel(sky, -10, 0).shade).toBeGreaterThan(200);
  // Hardware shadows own the walls. Ambient contact stays active on every tier.
  sky.update(0, 0, morning, 0, true);
  expect(pixel(sky, -10, 0).shade).toBe(0);
  expect(pixel(sky, -2.1, 0).contact).toBeGreaterThan(pixel(sky, -3, 0).contact);
});

// Bilinear filtering at receiver positions between two world-locked cells.
function sampleShade(sky: StreetIrradiance, x: number, z: number) {
  const u = 4 * x - .5, v = 4 * z - .5;
  const left = Math.floor(u), top = Math.floor(v);
  const f = u - left, g = v - top;
  const row = (j: number) => {
    const a = pixel(sky, (left + .5) / 4, (j + .5) / 4).shade;
    const b = pixel(sky, (left + 1.5) / 4, (j + .5) / 4).shade;
    return a + (b - a) * f;
  };
  return row(top) * (1 - g) + row(top + 1) * g;
}

it("keeps the half-light edge on the caster ray at every sub-cell offset", () => {
  const sky = new StreetIrradiance([block], []);
  for (const dx of [-1, 1]) for (const dz of [-.63, .63]) {
    sky.update(0, 0, new Vector3(-dx, 1, -dz).normalize(), 0, false);
    // Start from the corner whose outward normal is perpendicular to the ray.
    for (let i = 0; i <= 48; i++) {
      const t = 2 + i / 6;
      const x = dx * (2 + t), z = -Math.sign(dz) + dz * t;
      expect(Math.abs(sampleShade(sky, x, z) - 121)).toBeLessThan(3);
      expect(sampleShade(sky, x, z + Math.sign(dz))).toBe(242);
      expect(sampleShade(sky, x, z - Math.sign(dz))).toBe(0);
    }
  }
  sky.dispose();
});

it("widens the sun fringe with height and stays continuous when the light field moves", () => {
  const sky = new StreetIrradiance([{ ...block, heightM: 38 }], []);
  sky.update(0, 0, morning, 0, false);
  const far = pixel(sky, -23, 1.15).shade;
  expect(far).toBeGreaterThan(pixel(sky, -3, 1.15).shade);
  expect(far).toBeLessThan(121);
  sky.update(-7, 6, morning, .1, false);
  expect(pixel(sky, -23, 1.15).shade).toBe(far);
  sky.update(-7, 6, new Vector3(0, 1, 0), 0, false);
  expect(pixel(sky, -23, 1.15).shade).toBe(0);
  expect(sampleShade(sky, 2, 0)).toBeCloseTo(121, 0);
  sky.dispose();
});

it("distinguishes a suspended awning from a solid, and ignores walkable lots", () => {
  const sky = new StreetIrradiance([{ ...block, walkable: true }], [{ ...footprint, roofY: 4 }]);
  sky.update(0, 0, morning, 0, false);
  expect(pixel(sky, 0, 0).shade).toBe(0);
  expect(pixel(sky, -4, 0).shade).toBeGreaterThan(200);
  expect(pixel(sky, -9, 0).shade).toBe(0);
  expect(pixel(sky, 0, 0).contact).toBeGreaterThan(0);
});

it("keeps foliage world locked across a cell boundary without uploading for clouds", () => {
  const sky = new StreetIrradiance([], []);
  sky.crowns.push({ x: 3, z: 0, height: 3, rx: 2, rz: 2 });
  sky.contacts.push(footprint);
  expect(sky.update(0, 0, morning, 0, true)).toBe(true);
  const center = pixel(sky, 0, 0);
  const lit = sky.bounds.w;
  const version = sky.texture.version;
  expect(center.shade).toBeGreaterThan(0);
  expect(sky.update(3, 0, morning, 1, true)).toBe(false);
  expect(sky.bounds.w).toBeLessThan(lit);
  expect(sky.texture.version).toBe(version);
  expect(sky.update(5, -5, morning, 0, true)).toBe(true);
  expect(pixel(sky, 0, 0)).toEqual(center);
  sky.update(5, -5, new Vector3(0, -1, 0), 0, true);
  expect(pixel(sky, 0, 0)).toEqual({ shade: 0, contact: center.contact });
});

it("keeps mapped trees audible without doubling their shadows", () => {
  const sky = new StreetIrradiance([], []);
  sky.crowns.push({ x: 3, z: 0, height: 3, rx: 2, rz: 2, shadowMapped: true });
  sky.update(0, 0, morning, 0, true);
  expect(pixel(sky, 0, 0).shade).toBe(0);
  expect(sky.foliageAt(3, 0)).toBe(1);
  expect(sky.foliageAt(7, 0)).toBeGreaterThan(0);
  expect(sky.foliageAt(10, 0)).toBe(0);
  sky.update(0, 0, morning, 0, false);
  expect(pixel(sky, 0, 0).shade).toBeGreaterThan(0);
  expect(sky.foliageAt(3, 0)).toBe(1);
});

it("preserves an existing paving program and gives it a separate shader cache entry", () => {
  const material = new MeshStandardMaterial();
  material.customProgramCacheKey = () => "paving";
  material.onBeforeCompile = shader => { shader.uniforms.previous = { value: 31 }; };
  const sky = new StreetIrradiance([], []);
  sky.receive(material);
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  expect(material.customProgramCacheKey()).toContain("paving-street");
  expect(shader.uniforms.previous.value).toBe(31);
  expect(shader.uniforms.uStreetIrradiance.value).toBe(sky.texture);
  expect(shader.fragmentShader).toContain("reflectedLight.directDiffuse *= direct");
});

it("updates streamed bases and projected awnings even at a fixed camera and hour", () => {
  const field = new StreetIrradiance([], []);
  const sun = new Vector3(1,1,0).normalize();
  field.update(0,0,sun,.08,false);
  expect(field.update(0,0,sun,.08,false)).toBe(false);
  expect(pixel(field,-1,0).shade).toBe(0);
  field.addFixtures([{x0:-.21,x1:.21,z0:-.21,z1:.21,heightM:2}],
    [{x0:4,x1:6,z0:-1,z1:1,roofY:2}]);
  expect(field.update(0,0,sun,.08,false)).toBe(true);
  expect(pixel(field,0,0).contact).toBeGreaterThan(100);
  expect(pixel(field,-1,0).shade).toBeGreaterThan(200);
  expect(pixel(field,3,0).shade).toBeGreaterThan(200);
  expect(pixel(field,5,0).shade).toBe(0);
  field.update(0,0,sun,.08,true);
  expect(pixel(field,-1,0).shade).toBe(0);
  expect(pixel(field,0,0).contact).toBeGreaterThan(100);
  field.texture.dispose();
});

it("uses each real branch height and keeps the opening between leaf groups clear", () => {
  const sky = new StreetIrradiance([], []);
  sky.crowns.push({ x: 4, z: 0, height: 5, rx: 4, rz: 4, sprays: [
    { x: 4, z: 2, height: 4, rx: .9, rz: .9 },
    { x: 4, z: -2, height: 6, rx: .9, rz: .9 },
  ] });
  sky.update(0, 0, morning, 0, false);
  expect(pixel(sky, 0, 2).shade).toBeGreaterThan(30);
  expect(pixel(sky, -2, -2).shade).toBeGreaterThan(30);
  expect(pixel(sky, -2, 0).shade).toBe(0);
  expect(pixel(sky, 3, 0).shade).toBeGreaterThan(220);
  sky.update(0, 0, new Vector3(0, -1, 0), 0, false);
  expect(pixel(sky, 3, 0).shade).toBe(0);
});

it("elongates an oblique shadow only along the beam and keeps the planting contact at night", () => {
  const sky = new StreetIrradiance([], []);
  sky.crowns.push({ x: 10, z: 10, height: 5, rx: 2, rz: 2 });
  sky.update(0, 0, new Vector3(2, 1, 2).normalize(), 0, false);
  expect(pixel(sky, 2, 2).shade).toBeGreaterThan(0);
  expect(pixel(sky, 2, -2).shade).toBe(0);
  expect(pixel(sky, 10, 10).contact).toBeGreaterThan(100);
  sky.update(0, 0, new Vector3(0, -1, 0), 0, true);
  expect(pixel(sky, 10, 10).contact).toBeGreaterThan(100);
  expect(pixel(sky, 2, 2).shade).toBe(0);
});

it("keeps bright openings and darker leaf clusters in the same projected crown", () => {
  const sky = new StreetIrradiance([], []);
  sky.crowns.push({ x: 12, z: 9, height: 5, rx: 3, rz: 3 });
  const sun = new Vector3(0, 1, 0);
  sky.update(12, 9, sun, 0, false);
  const samples = Array.from({ length: 15 }, (_, i) => pixel(sky, 10 + i / 4, 10).shade);
  expect(Math.min(...samples)).toBeLessThan(45);
  expect(Math.max(...samples)).toBeGreaterThan(145);
  sky.update(20, 9, sun, 0, false);
  expect(Array.from({ length: 15 }, (_, i) => pixel(sky, 10 + i / 4, 10).shade)).toEqual(samples);
  sky.texture.dispose();
});

it("sends leaf shadows, not solid walls, along the facade light ray", () => {
  const field = new StreetIrradiance([{ x0: 9, x1: 11, z0: -1, z1: 1, heightM: 10 }], []);
  const material = new MeshStandardMaterial();
  const oldHook = material.onBeforeCompile;
  const restore = field.receiveFacade(material);
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  const texture = shader.uniforms.uFacadeLeaves.value as typeof field.texture;
  field.crowns.push({ x: 4, z: 0, height: 4, rx: 2, rz: 2, shadowMapped: true });
  const at = (x: number, z: number) => {
    const i = Math.floor((x - field.bounds.x) * field.bounds.z * texture.image.width);
    const j = Math.floor((z - field.bounds.y) * field.bounds.z * texture.image.height);
    return [...(texture.image.data as Uint8Array).slice(2 * (i + j * texture.image.width), 2 * (i + j * texture.image.width) + 2)];
  };
  field.update(0, 0, morning, .1, false);
  expect(at(0, 0)[0]).toBeGreaterThan(0);
  expect(pixel(field, 0, 0).contact).toBeGreaterThan(0);
  expect(pixel(field, 0, 3).contact).toBe(0);
  expect(at(0, 0)[1] * 24 / 255).toBeCloseTo(5.3, 0);
  expect(pixel(field, 9, 0).shade).toBeGreaterThan(200);
  expect(at(9, 0)).toEqual([0, 0]); // No walls in the elevated receiver field.
  expect(shader.fragmentShader).toContain("vFacadePoint.xz + uFacadeProjection.xy * vFacadePoint.y");
  expect(shader.fragmentShader).toContain("stopY - vFacadePoint.y");
  field.update(0, 0, morning, .1, true);
  expect(at(0, 0)).toEqual([0, 0]); // The real shadow map now owns this crown.
  let disposed = false;
  texture.addEventListener("dispose", () => { disposed = true; });
  restore();
  expect(material.onBeforeCompile).toBe(oldHook);
  field.dispose();
  expect(disposed).toBe(true);
});

it("accepts an off-tile tower casting past 54 m and misses its side when the sun turns", () => {
  const sky = new StreetIrradiance([{ x0: 73, x1: 79, z0: -2, z1: 2, heightM: 94 }], []);
  sky.update(0, 0, morning, 0, false);
  expect(pixel(sky, 0, 0).shade).toBeGreaterThan(200);
  expect(pixel(sky, 0, 4).shade).toBe(0);
  sky.update(0, 0, new Vector3(1, 1, .25).normalize(), 0, false);
  expect(pixel(sky, 0, 0).shade).toBe(0);
  sky.dispose();
});
