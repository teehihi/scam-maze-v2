import { describe, expect, it } from "vitest";
import { availableBinhTayMerchants, BINH_TAY_MERCHANT_ROSTER } from "./binhTayMerchantRoster";
import { makeIndoorStall } from "./binhTayIndoorStalls";

const shop = (id: string, category: "dry-goods" | "housewares" | "wholesale" | "backstock") =>
  makeIndoorStall(id, category, 0, 1, 0, 0, 3);

describe("the Bình Tây annex merchant roster", () => {
  it("gives all 17 trading bays distinct, role-compatible identities without filling the 7 warehouses", () => {
    const ids = BINH_TAY_MERCHANT_ROSTER.map(r => r.id);
    expect(ids).toHaveLength(17);
    expect(new Set(ids).size).toBe(17);
    expect(ids.filter(id => /^E0[1-5]$/.test(id))).toHaveLength(5);
    expect(ids.filter(id => /^E(0[6-9]|10)$/.test(id))).toHaveLength(5);
    expect(ids.filter(id => /^D(0[89]|1[0-4])$/.test(id))).toHaveLength(7);
    const art = BINH_TAY_MERCHANT_ROSTER.flatMap(r => r.art ? [r.art.model] : []);
    expect(art).toHaveLength(17);
    expect(new Set(art).size).toBe(17);
    expect(art.every(file => !file.match(/banhmi|coffee|pill/i))).toBe(true);
  });

  it("mounts only fitted role-matching assets and never fills a warehouse with a cloned seller", () => {
    const candidates = [
      shop("D01", "backstock"), shop("D05", "backstock"),
      shop("E07", "dry-goods"), shop("E07", "wholesale"),
      shop("E99", "dry-goods"), shop("D08","wholesale"),
    ];
    expect(availableBinhTayMerchants(candidates).map(e => e.art.model)).toEqual(["e07-banh-mut.glb", "d08-market.glb"]);
  });
});
