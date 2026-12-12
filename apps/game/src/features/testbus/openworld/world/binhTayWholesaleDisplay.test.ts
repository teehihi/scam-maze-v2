import * as T from "three";
import { describe, expect, it } from "vitest";
import { binhTayRearStockSpan, BINH_TAY_ANNEX_MERCHANT_BAYS, mountBinhTayAnnexWallStock } from "./binhTayAnnexMerchants";
import { BINH_TAY_ANNEX_DATUM, BINH_TAY_TON_THAT_TUNG_ENTRY } from "./binhTayExpansionPlan";
import { addBinhTayWholesaleDisplay } from "./binhTayWholesaleDisplay";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";

describe("Bình Tây layered dry market displays", () => {
  it("covers vertical tiers but keeps the display on or behind the original counter", () => {
    for (const bay of BINH_TAY_ANNEX_MERCHANT_BAYS) {
      if (bay.type==="pallet" || bay.type==="produce") continue;
      const facing=bay.section==="south-housewares"?1:-1;
      const kit=makeMarketMeshBuilder();
      addBinhTayWholesaleDisplay(kit,()=>{}, {...bay,type:bay.type,facing});
      const geo=kit.mesh(new T.MeshStandardMaterial()).geometry;
      const points=geo.getAttribute("position");
      const xs=Array.from({length:points.count},(_,i)=>(points.getX(i)-bay.x)*facing);
      const ys=Array.from({length:points.count},(_,i)=>points.getY(i));
      expect(Math.max(...xs)).toBeLessThan(bay.width/2+.02);
      expect(Math.min(...ys)).toBeGreaterThan(BINH_TAY_ANNEX_DATUM-.002);
      expect(ys.some(y=>y>.34 && y<.75)).toBe(true); // reserves
      expect(ys.some(y=>y>bay.top+.16 && y<1.29)).toBe(true); // stacked retail
      if(bay.type!=="ceramic" && bay.type!=="enamel") expect(ys.some(y=>y>2.03)).toBe(true);
      if(bay.section.startsWith("south")) {
        const side = bay.x < BINH_TAY_TON_THAT_TUNG_ENTRY.x ? -1 : 1;
        const distances = Array.from({length:points.count},(_,i)=>(points.getX(i)-BINH_TAY_TON_THAT_TUNG_ENTRY.x)*side);
        expect(Math.min(...distances)).toBeGreaterThan(BINH_TAY_TON_THAT_TUNG_ENTRY.half);
      }
    }
  });

  it("fills rear bays without bridging the pilasters between shops", () => {
    const slots=[-71.7,-66.2,-58.7,-50.9,-44.2];
    const runs=slots.map((z,i)=>binhTayRearStockSpan(z,slots,i));
    for(const [i,run] of runs.entries()){
      expect(run.width).toBeGreaterThan(3.9);
      expect(run.center).toBeGreaterThan(run.z0);
      if(i) expect(run.z0-runs[i-1].z1).toBeGreaterThan(.75);
    }
    expect(new Set(runs.map(r=>r.width.toFixed(1))).size).toBeGreaterThan(2);
  });

  it("shares two opaque draws for the occupied wall stock", () => {
    const root=new T.Group();
    mountBinhTayAnnexWallStock(root);
    const batches=root.getObjectByName("BinhTay-annex-wall-merch")!.children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[];
    expect(batches).toHaveLength(2);
    expect(batches[0].material).toBe(batches[1].material);
    expect(batches.every(o=> !o.material.transparent && !o.castShadow && o.frustumCulled)).toBe(true);
    const triangles=batches.reduce((sum,m)=>sum+m.geometry.index!.count/3,0);
    expect(triangles).toBeLessThan(65_000);
    console.info(`Two wholesale wall batches: ${triangles} triangles`);
  });
});
