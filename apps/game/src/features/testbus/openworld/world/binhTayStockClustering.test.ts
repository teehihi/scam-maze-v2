import { describe, expect, it } from "vitest";
import { planBinhTayShelfLots } from "./binhTayStockClustering";

describe("Bình Tây wholesale lots",()=>{
  it("clusters related stock in groups and leaves larger gaps between groups",()=>{
    for(let seed=0;seed<8;seed++) for(let row=0;row<4;row++){
      const width=4.27;
      const lots=planBinhTayShelfLots(width,seed,row);
      expect(lots.length).toBeGreaterThan(8);
      const groups=new Set(lots.map(p=>p.lot));
      expect(groups.size).toBeGreaterThan(1);
      lots.forEach(({offset,length})=>expect(Math.abs(offset)+length/2).toBeLessThan(width/2));
      let inLot=0, between=0;
      for(let i=1;i<lots.length;i++){
        const a=lots[i-1], b=lots[i];
        const gap=b.offset-a.offset-(a.length+b.length)*.5;
        if(a.lot===b.lot) inLot=Math.max(inLot,gap);
        else between=Math.max(between,gap);
      }
      expect(between).toBeGreaterThan(inLot+.03);
    }
  });
});
