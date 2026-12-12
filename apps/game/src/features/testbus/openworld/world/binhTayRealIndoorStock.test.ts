import * as T from "three";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { installRealStock, prepareRealStock, REAL_INDOOR_STOCK } from "./binhTayRealIndoorStock";
import { mountBinhTayAnnexWallStock } from "./binhTayAnnexMerchants";

it("fits without crossing the original stall footprint and hides only its matching fallback",()=>{
  const parent=new T.Group(),source=new T.Group(),fallback=new T.Group(),other=new T.Group();
  source.add(new T.Mesh(new T.BoxGeometry(2,3,1),new T.MeshStandardMaterial()));
  parent.add(fallback,other);
  const prepared=prepareRealStock(source)!;
  installRealStock(parent,[{id:"E07",kind:"groceries",x:3,y:.17,z:10,
    width:4,depth:.5,height:2,yaw:Math.PI/2,fallback}],prepared);
  const model=parent.getObjectByName("BinhTay-real-stock-E07")!;
  const fit=new T.Box3().setFromObject(model);
  expect(fit.min.y).toBeCloseTo(.17);
  expect(fit.max.x-fit.min.x).toBeCloseTo(.5);
  expect(fit.max.z-fit.min.z).toBeCloseTo(1);
  expect(fit.max.y-fit.min.y).toBeCloseTo(1.5);
  expect(fallback.visible).toBe(false);expect(other.visible).toBe(true);
});

it("reuses locally shipped textured stock with enough variation and does not move fallback geometry",()=>{
  const root = new T.Group();
  const slots=mountBinhTayAnnexWallStock(root,undefined,0);
  const moved=mountBinhTayAnnexWallStock(new T.Group(),undefined,4.15);
  expect(new Set(slots.map(s=>s.id)).size).toBe(slots.length);
  expect(new Set(slots.map(s=>s.kind))).toEqual(new Set(Object.keys(REAL_INDOOR_STOCK)));
  expect(slots.filter(s=>s.kind==="groceries").length).toBeGreaterThan(3);
  expect(slots.every(s=>s.fallback.visible)).toBe(true);
  for(const [i,s] of slots.entries())expect(moved[i].z-s.z).toBeCloseTo(s.id.includes("-south-")?4.15:0);
  for(const file of Object.values(REAL_INDOOR_STOCK)) {
    const raw=readFileSync("public/assets/saigon/binh-tay/fixtures/"+file);
    const model=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
    expect(model.meshes.length).toBeGreaterThan(0);
    expect(model.images.length).toBeGreaterThan(0);
  }
});

it("does not assign the bánh mì merchant to stalls in the annex",()=>{
  const world=readFileSync("src/features/testbus/openworld/world/choLon.ts","utf8");
  expect(world).not.toMatch(/binh-tay-indoor-bakery|loadIndoorBakerySeller|banhmi-vendor/);
});
