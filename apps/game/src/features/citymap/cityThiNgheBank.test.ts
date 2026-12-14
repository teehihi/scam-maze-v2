import { expect, it } from "vitest";
import { canalBankParts } from "./cityThiNgheBank";
import { THI_NGHE_DECK } from "./cityThiNgheBridge";

it("keeps the raised bank inside blocked water and leaves every bridge open", () => {
  const canal = { x0:120, x1:720, z0:-312, z1:-288 };
  const decks = [THI_NGHE_DECK, { x0:198, x1:211, z0:-320, z1:-276 }];
  const { stone, rail } = canalBankParts(canal, decks);
  expect(rail.length).toBeGreaterThan(100);
  expect(rail.some(p => p.z < -300)).toBe(true);
  expect(rail.some(p => p.z > -300)).toBe(true);
  for (const p of [...stone,...rail]) {
    if (p.y + p.sy > 0) {
      if (p.z - p.sz / 2 < canal.z0 || p.z + p.sz / 2 > canal.z1) throw Error("Raised bank outside water");
    }
    for (const d of decks) if (p.x - p.sx / 2 < d.x1 && p.x + p.sx / 2 > d.x0) throw Error("Intruded on deck");
  }
});
