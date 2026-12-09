import { readFileSync } from "node:fs";
import * as T from "three";
import { describe, expect, it } from "vitest";
import { binhTayRealShutterSlots, installBinhTayShutters, installBinhTayTrolley } from "./binhTayRealProps";
import { BINH_TAY_SERVICE_CART } from "./binhTayServiceEnd";
import { CURB_HEIGHT } from "../simulation/boarding";

const model = () => {
  const scene = new T.Group();
  scene.add(new T.Mesh(new T.BoxGeometry(1, 2, .5), new T.MeshStandardMaterial()));
  return scene;
};
const fallback = (hall: T.Group, name: string) => {
  const node = new T.Group();
  node.name = name;
  hall.add(node);
  return node;
};
describe("Bình Tây production props", () => {
  it("instantiates the courtyard end and west-wall storefronts in one draw and hides fallback only on success", () => {
    const hall = new T.Group(), old = fallback(hall, "BinhTay-shutter-fallback");
    const west = fallback(hall, "BinhTay-service-shutter-fallback");
    expect(installBinhTayShutters(hall, new T.Group())).toBe(false);
    expect(old.visible).toBe(true);
    expect(installBinhTayShutters(hall, model())).toBe(true);
    expect(old.visible).toBe(false);
    expect(west.visible).toBe(false);
    const batch = hall.getObjectByName("BinhTay-real-shutters") as T.InstancedMesh;
    expect(batch.count).toBe(18);
    expect(binhTayRealShutterSlots().filter(slot => slot.yaw === Math.PI / 2)).toHaveLength(12);
    expect(batch.castShadow).toBe(false);
    const bounds = new T.Box3().setFromObject(batch);
    expect(bounds.min.y).toBeCloseTo(CURB_HEIGHT + .011);
  });
  it("sets wheels against the floor and keeps the existing collider", () => {
    const hall = new T.Group(), cart = fallback(hall, "BinhTay-service-cart");
    fallback(hall, "BinhTay-service-stock");
    expect(installBinhTayTrolley(hall, new T.Group())).toBe(false);
    expect(cart.visible).toBe(true);
    expect(installBinhTayTrolley(hall, model())).toBe(true);
    expect(cart.visible).toBe(false);
    const bounds = new T.Box3().setFromObject(hall.getObjectByName("BinhTay-real-trolley")!);
    expect(bounds.min.y).toBeCloseTo(CURB_HEIGHT + .011);
    expect(bounds.min.x).toBeGreaterThan(BINH_TAY_SERVICE_CART.x0);
    expect(bounds.max.x).toBeLessThan(BINH_TAY_SERVICE_CART.x1);
    expect(bounds.min.z).toBeGreaterThan(BINH_TAY_SERVICE_CART.z0);
    expect(bounds.max.z).toBeLessThan(BINH_TAY_SERVICE_CART.z1);
  });
  for (const [file, cap] of [["market-roller-shutter.glb", 125_000], ["market-platform-trolley.glb", 45_000]] as const) {
    it("ships a lightweight one-primitive " + file, () => {
      const data = readFileSync("public/assets/saigon/binh-tay/fixtures/" + file);
      expect(data.toString("ascii", 0, 4)).toBe("glTF");
      expect(data.length).toBeLessThan(cap);
      const doc = JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
      expect(doc.meshes.flatMap((mesh: {primitives: unknown[]}) => mesh.primitives)).toHaveLength(1);
      expect(doc.images?.every((image: {uri?:string}) => !image.uri) ?? true).toBe(true);
    });
  }
});
