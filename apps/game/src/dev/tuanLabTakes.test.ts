// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { branches, readThrough, type Branch } from "./tuanLabTakes";

const paths = Object.keys(branches) as Branch[];
describe("Tuấn’s developer-only acting room",()=>{
  it("binds every localized landlord recording; a listening turn has no lip driver",()=>{
    const clips = new Set<string>();
    for (const locale of ["vi","en"] as const) for (const path of paths) {
      for (const take of readThrough(path,locale)) {
        expect(take.duration).toBeGreaterThan(0);
        if (!take.url) {
          expect(take.id).toMatch(/^m03\.s03\.alex\./);
          expect(locale).toBe("en");
        } else {
          expect(take.url).toContain("/"+locale+"/");
          expect(existsSync("public"+take.url),take.url).toBe(true);
        }
        if (take.id.includes(".alex.")) {
          expect(take.track).toBeUndefined();
        } else {
          expect(take.track).toBe((locale==="en"?"en:":"")+take.id);
          clips.add(take.track!);
        }
      }
    }
    expect(clips.size).toBe(38);
  });
  it("keeps the three room replies and both deposit outcomes separate",()=>{
    const lines = (path:Branch)=>readThrough(path,"vi").map(t=>t.id);
    expect(lines("extend").at(-1)).toBe("m03.s03.landlord.05");
    expect(lines("tonight").at(-2)).toBe("m03.s03.alex.05");
    expect(lines("later").at(-2)).toBe("m03.s03.alex.06");
    expect(lines("paid")).toHaveLength(16);
    expect(lines("unpaid")).toHaveLength(9);
    expect(lines("paid")).not.toContain("m03.s10.landlord.11");
    expect(lines("unpaid")).not.toContain("m03.s10.landlord.03");
  });
  it("keeps the lab outside public assets and the application entry",()=>{
    expect(existsSync("public/tuan-lab.html")).toBe(false);
    expect(readFileSync("tuan-lab.html","utf8")).toContain('if (import.meta.env.DEV) import("/src/dev/tuanLabEntry.ts")');
    for(const path of ["index.html","vite.config.ts","chapter-lab.html"]) {
      expect(readFileSync(path,"utf8")).not.toMatch(/tuanLab|tuan-lab/);
    }
  });
});
