import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { disposeScene } from "../testbus/openworld/simulation/scene-kit";
import { prepareStreetVehicleOptics } from "./streetVehicleOptics";

describe("Saigon vehicle optics", () => {
  it("preserves tint, authored alpha and both viewing sides on repeated panes", () => {
    const pane = new T.MeshPhysicalMaterial({
      transmission: 1, color: 0x374a58, transparent: true, opacity: .25, side: T.DoubleSide,
    });
    const tint = pane.color.clone();
    const root = new T.Group();
    root.add(new T.Mesh(new T.BoxGeometry(), [pane, pane]), new T.Mesh(new T.PlaneGeometry(), pane));
    prepareStreetVehicleOptics(root, "a45");
    expect(pane.transmission).toBe(0);
    expect(pane.opacity).toBe(.25);
    expect(pane.color.equals(tint)).toBe(true);
    expect(pane.side).toBe(T.DoubleSide);
    expect(pane.depthWrite).toBe(false);
    const source = { fragmentShader: T.ShaderLib.physical.fragmentShader };
    pane.onBeforeCompile(source as Parameters<T.Material["onBeforeCompile"]>[0], {} as T.WebGLRenderer);
    expect(source.fragmentShader.match(/float sheetFacing/g)).toHaveLength(1);
    expect(source.fragmentShader).toContain("#include <opaque_fragment>");
    disposeScene(root);
  });

  it("keeps the red PCX covers distinct and leaves other physical materials alone", () => {
    const bright = new T.MeshPhysicalMaterial({ name: "lanterna", transmission: 1, color: 0xdd1300 });
    const dark = new T.MeshPhysicalMaterial({ name: "parte_escura_lanterna", transmission: .26, color: 0x880900 });
    const solid = new T.MeshPhysicalMaterial({ transmission: .3 });
    const mesh = new T.Mesh(new T.BoxGeometry(), [bright, dark, solid]);
    prepareStreetVehicleOptics(mesh, "pcx");
    expect(bright.transparent && dark.transparent).toBe(true);
    expect(bright.transmission + dark.transmission).toBe(0);
    expect(bright.opacity).toBeLessThan(dark.opacity);
    expect(dark.opacity).toBeLessThan(1);
    expect(solid.transmission).toBe(.3);
    disposeScene(mesh);
  });

  it("keeps the Cub atlas under scene ownership and preserves emissive lamps and paint", () => {
    const atlas = new T.Texture();
    const release = vi.spyOn(atlas, "dispose");
    const paint = new T.MeshPhysicalMaterial({ transmission: 1, transmissionMap: atlas, clearcoat: .53 });
    const headlight = new T.MeshStandardMaterial({ emissive: 0xffecce, emissiveIntensity: .65 });
    const mesh = new T.Mesh(new T.BoxGeometry(), [paint, headlight]);
    prepareStreetVehicleOptics(mesh, "cub");
    expect(paint.transmission).toBe(0);
    expect(paint.transparent).toBe(false);
    expect(paint.clearcoat).toBe(.53);
    expect(headlight.emissiveIntensity).toBe(.65);
    disposeScene(mesh);
    expect(release).toHaveBeenCalledOnce();
  });
});
