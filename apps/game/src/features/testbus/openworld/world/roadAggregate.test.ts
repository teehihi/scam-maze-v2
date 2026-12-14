// @vitest-environment node
import { LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from "three";
import { expect, it, vi } from "vitest";
import { makeRoadAggregate, roadAggregateFor } from "./roadAggregate";

it("preserves the mean asphalt tone and has no preferred slope or repeated cell centre",()=>{
  const t=makeRoadAggregate();
  const pixels=t.image.data as Uint8Array;
  const averages=[0,0,0], sums=[0,0,0], phases=new Float64Array(16);
  for (let i=0;i<pixels.length;i+=4) {
    for(let channel=0;channel<3;channel++){
      averages[channel]+=pixels[i+channel];
      sums[channel]+=pixels[i+channel]**2;
    }
    phases[(i>>2)&15]+=pixels[i];
  }
  const n=pixels.length/4;
  const means=averages.map(x=>x/n);
  expect(means[0]/255).toBeCloseTo(.51,1);
  expect(means[1]).toBeCloseTo(127.5,1);
  expect(means[2]).toBeCloseTo(127.5,1);
  expect(sums[0]/n-means[0]**2).toBeGreaterThan(900);
  expect((Math.max(...phases)-Math.min(...phases))*16/n).toBeLessThan(5);
  expect(t.minFilter).toBe(LinearMipmapLinearFilter);
  expect(t.generateMipmaps).toBe(true);
  expect(t.wrapT).toBe(RepeatWrapping);
  expect(t.wrapS).toBe(RepeatWrapping);
  t.dispose();
});

it("keeps the same source across districts with independent texture lifetimes",()=>{
  const a=new MeshStandardMaterial(), b=new MeshStandardMaterial();
  const ta=roadAggregateFor(a), tb=roadAggregateFor(b);
  const releasedA=vi.fn(), releasedB=vi.fn();
  expect(ta.source).toBe(tb.source);
  ta.addEventListener("dispose",releasedA);
  tb.addEventListener("dispose",releasedB);
  a.dispose();
  expect(releasedA).toHaveBeenCalledOnce();
  expect(releasedB).not.toHaveBeenCalled();
  b.dispose();
  expect(releasedB).toHaveBeenCalledOnce();
});
