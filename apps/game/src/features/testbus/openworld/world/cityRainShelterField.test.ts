import * as T from "three";
import { expect, it } from "vitest";
import { CityRainShelterField, collectNativeRainCovers } from "./cityRainShelterField";

it("keeps different streets, gaps and overlapping roofs independent as the player moves", () => {
  const field=new CityRainShelterField([
    {x0:-3,x1:0,z0:0,z1:2,roofY:3.25},
    {x0:1,x1:3,z0:0,z1:2,roofY:2.70},
    {x0:2,x1:3,z0:0,z1:2,roofY:3.60},
    {x0:90,x1:94,z0:-20,z1:-17,roofY:4},
  ]);
  const sample=(x:number,z:number)=>{
    const {data,width}=field.texture.image;
    const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
    const {x:u,y:v,z:scale,w:max}=field.bounds;
    return bytes[Math.floor((z-v)*scale*width)*width+Math.floor((x-u)*scale*width)]/255*max;
  };
  expect(field.move(0,0)).toBe(true);
  expect(field.move(3,1)).toBe(false);
  expect(sample(-2,1)).toBeCloseTo(3.25,1);
  expect(sample(.5,1)).toBe(0);
  expect(sample(1.5,1)).toBeCloseTo(2.70,1);
  expect(sample(2.5,1)).toBeCloseTo(3.60,1);
  expect(field.move(90,-20)).toBe(true);
  expect(sample(91,-18)).toBeCloseTo(4,1);
  expect(sample(89,-18)).toBe(0);
  field.dispose();
});

it("ignores untagged solids and uses native canopy transforms after movement", () => {
  const street=new T.Group(), parcel=new T.Group();
  const geo=new T.BoxGeometry(3,.2,2);
  const mat=new T.MeshBasicMaterial();
  const awning=new T.Mesh(geo,mat), decorative=new T.Mesh(geo,mat);
  awning.userData.saigonRainRoof=true;
  street.position.set(12,0,8);
  parcel.position.set(-3,0,6);
  parcel.rotation.y=Math.PI/2;
  awning.position.set(0,3,0);
  parcel.add(awning,decorative);
  street.add(parcel);
  const cover=collectNativeRainCovers([street]);
  expect(cover).toHaveLength(1);
  expect(cover[0].x0).toBeCloseTo(8);
  expect(cover[0].x1).toBeCloseTo(10);
  expect(cover[0].z0).toBeCloseTo(12.5);
  expect(cover[0].roofY).toBeCloseTo(2.9);
  geo.dispose(); mat.dispose();
});

it("selects the nearest roof above the listener when two galleries overlap", () => {
  const bounds = { x0: 1, x1: 4, z0: -2, z1: 0 };
  const field = new CityRainShelterField([
    { ...bounds, roofY: 6, surface: "tin" },
    { ...bounds, roofY: 3, surface: "awning" },
  ]);
  expect(field.roofAbove(2, 1.6, -1)?.surface).toBe("awning");
  expect(field.roofAbove(2, 4, -1)?.surface).toBe("tin");
  expect(field.roofAbove(2, 6, -1)).toBeUndefined();
  field.dispose();
});
