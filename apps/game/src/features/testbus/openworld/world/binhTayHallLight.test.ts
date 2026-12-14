// @vitest-environment node
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as T from "three";
import { buildBinhTayHall } from "./binhTayMarket";
import { BINH_TAY_TASK_TUBES, BINH_TAY_TASK_X } from "./binhTayAisleLight";
import { HALL_VOLUME as V, lightBinhTayHall } from "./binhTayHallLight";
import { bakeHall, fieldPath, fieldSide, fixedHall } from "../../../../../scripts/bakeBinhTay";
import { disposeScene } from "../simulation/scene-kit";

vi.mock("../simulation/scene-kit", async original => {
  const label = () => new T.MeshBasicMaterial();
  return { ...await original<typeof import("../simulation/scene-kit")>(), label, contactMaterial: label };
});
afterEach(() => vi.restoreAllMocks());

describe("Bình Tây light volume", () => {
  it("keeps an open sky court, covered galleries and local tube returns in the production hall", () => {
    vi.spyOn(T.TextureLoader.prototype, "load").mockImplementation(() => new T.Texture());
    const hall = buildBinhTayHall(new T.Group(), [], true);
    const model = fixedHall(hall.group);
    hall.setHour(0);
    expect(fixedHall(hall.group).fingerprint).toBe(model.fingerprint);
    disposeScene(hall.group);
    expect(model.triangles.length).toBeGreaterThan(5000);
    if (process.env.SCAMMAZE_BAKE_HALL === "1") bakeHall(model);
    const png = readFileSync(fieldPath);
    expect(png.includes(Buffer.from("scene\0"+model.fingerprint))).toBe(true);
    expect(png.readUInt32BE(16)).toBe(fieldSide);
    const pixels = inflateSync(png.subarray(41, 41+png.readUInt32BE(33)));
    function sample(x: number, y: number, z: number) {
      const slice = Math.floor((y-V.y)*V.slices/V.height);
      const col = Math.floor((x-V.x)*V.side/V.width) + (slice%4)*V.side;
      const row = Math.floor((z-V.z)*V.side/V.depth) + Math.floor(slice/4)*V.side;
      const k = row*(3*fieldSide+1) + 1 + 3*col;
      return pixels.subarray(k,k+3);
    }
    const court = sample(-34,1.6,-130), gallery = sample(-34,1.6,-118);
    const tube = sample(BINH_TAY_TASK_X,2.85,BINH_TAY_TASK_TUBES[4]);
    expect(court[0]).toBeGreaterThan(130);
    expect(gallery[0]).toBeLessThan(55);
    expect(court[1]).toBeGreaterThan(210);
    expect(tube[2]).toBeGreaterThan(120);
    expect(court[2]).toBe(0);
  }, 240000);

  it("only shades directional light through the roof and respects the existing tinted floor", () => {
    const group = new T.Group();
    const owner = new T.MeshStandardMaterial(), floor = new T.MeshStandardMaterial();
    floor.userData.saigonGround = true;
    group.add(new T.Mesh(new T.BoxGeometry(), owner), new T.Mesh(new T.PlaneGeometry(), floor));
    const {setField: set, receive} = lightBinhTayHall(group, owner);
    function compile(mat: T.MeshStandardMaterial) {
      const s = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof mat.onBeforeCompile>[0];
      mat.onBeforeCompile(s, {} as T.WebGLRenderer);
      return s;
    }
    const a = compile(owner), b = compile(floor);
    expect(a.fragmentShader).toContain("directLight.color *= hallSun");
    expect(a.fragmentShader).not.toContain("pointLight.color *=");
    expect(b.fragmentShader).not.toContain("hallSun");
    expect(a.uniforms.uHallField).toBe(b.uniforms.uHallField);
    expect(a.uniforms.uHallReady.value).toBe(0);
    const texture = new T.Texture(), late = new T.Texture();
    const released = vi.spyOn(texture, "dispose"), rejected = vi.spyOn(late, "dispose");
    set(texture);
    expect(a.uniforms.uHallReady.value).toBe(1);
    const pack = new T.Group();
    const porcelain = new T.MeshStandardMaterial();
    const glass = new T.MeshPhysicalMaterial({transparent:true, opacity:.2});
    const lamp = new T.MeshBasicMaterial();
    const geometry = new T.BoxGeometry();
    pack.add(new T.Mesh(geometry, [porcelain, porcelain, glass, lamp]));
    const keepGlass = glass.onBeforeCompile, keepLamp = lamp.onBeforeCompile;
    receive(pack);
    const patched = porcelain.onBeforeCompile;
    receive(pack);
    expect(porcelain.onBeforeCompile).toBe(patched);
    expect(compile(porcelain).uniforms.uHallField).toBe(a.uniforms.uHallField);
    expect(glass.onBeforeCompile).toBe(keepGlass);
    expect(lamp.onBeforeCompile).toBe(keepLamp);
    disposeScene(pack);
    expect(released).not.toHaveBeenCalled();
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.flipY).toBe(false);
    expect(texture.colorSpace).toBe(T.NoColorSpace);
    disposeScene(group);
    set(late);
    expect(released).toHaveBeenCalledTimes(1);
    expect(rejected).toHaveBeenCalledTimes(1);
    expect(a.uniforms.uHallField.value).toBeNull();
  });
});
