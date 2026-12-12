import type { IndoorStall } from "./binhTayIndoorStalls";

type MerchantBay = `E${string}` | `D${string}`;
export interface MerchantArt {
  model: string;
  idle: string;
  stock: string;
}
interface MerchantRole {
  id: MerchantBay;
  sign: string;
  reference: string;
  category: Exclude<IndoorStall["category"], "backstock">;
  /** No asset means an unstaffed, not a hidden substitute, booth. */
  art?: MerchantArt;
}

function newMerchantArt(id: MerchantBay): MerchantArt {
  return { model: `${id.toLowerCase()}-market.glb`, idle: `${id}Idle`, stock: `${id}CheckStock` };
}

export const BINH_TAY_MERCHANT_ROSTER: readonly MerchantRole[] = [
  { id: "E01", sign: "GIA DỤNG", reference: "housewares · slate tee and waist apron", category: "housewares", art: newMerchantArt("E01") },
  { id: "E02", sign: "ĐỒ BẾP", reference: "kitchenware · stocky man in worn olive polo", category: "housewares", art: newMerchantArt("E02") },
  { id: "E03", sign: "CHÉN DĨA", reference: "ceramics · checked short sleeve and clogs", category: "housewares", art: newMerchantArt("E03") },
  { id: "E04", sign: "ĐỒ MEN", reference: "enamel and aluminum · slim gray-haired man in navy work shirt", category: "housewares", art: newMerchantArt("E04") },
  { id: "E05", sign: "ĐỒ NHỰA", reference: "plastic containers · man in sand-colored overshirt", category: "housewares", art: newMerchantArt("E05") },
  { id: "E06", sign: "HẠT KHÔ", reference: "nuts · young woman, muted mustard blouse, tied hair", category: "dry-goods", art: newMerchantArt("E06") },
  { id: "E07", sign: "BÁNH · MỨT", reference: "confectionery · berry polo and olive waist apron", category: "dry-goods",
    art: { model: "e07-banh-mut.glb", idle: "E07Idle", stock: "E07CheckStock" } },
  { id: "E08", sign: "TRÀ KHÔ", reference: "tea · middle-aged man, short-sleeve gray plaid", category: "dry-goods", art: newMerchantArt("E08") },
  { id: "E09", sign: "GIA VỊ", reference: "spices · late 30s woman, blue patterned blouse", category: "dry-goods", art: newMerchantArt("E09") },
  { id: "E10", sign: "ĐẬU KHÔ", reference: "dried beans · young man, beige pocket tee, blue work pants", category: "dry-goods", art: newMerchantArt("E10") },
  { id: "D08", sign: "GIA VỊ SỈ", reference: "wholesale spices · older woman, loose taupe shirt", category: "wholesale", art: newMerchantArt("D08") },
  { id: "D09", sign: "HẠT KHÔ", reference: "wholesale nuts · middle-aged woman, teal button-down", category: "wholesale", art: newMerchantArt("D09") },
  { id: "D10", sign: "HẢI SẢN KHÔ", reference: "dried seafood · lean salt-and-pepper man, dove-gray polo", category: "wholesale", art: newMerchantArt("D10") },
  { id: "D11", sign: "MỨT · TRÀ", reference: "tea and preserves · woman in brick-colored collared shirt", category: "wholesale", art: newMerchantArt("D11") },
  { id: "D12", sign: "TIÊU · QUẾ", reference: "pepper and cinnamon · woman in light olive tunic", category: "wholesale", art: newMerchantArt("D12") },
  { id: "D13", sign: "ĐẬU · MÈ", reference: "beans and sesame · woman under 30, slate tee and patterned trousers", category: "wholesale", art: newMerchantArt("D13") },
  { id: "D14", sign: "HÀNG KHÔ", reference: "dried pantry goods · mature stocky man in faded burgundy shirt", category: "wholesale", art: newMerchantArt("D14") },
];

const roster = new Map<string, MerchantRole>(BINH_TAY_MERCHANT_ROSTER.map(role => [role.id, role]));
export function binhTayMerchantRole(stallId: string) { return roster.get(stallId); }

export function availableBinhTayMerchants(stalls: readonly IndoorStall[]) {
  const fallbackFree: { stall: IndoorStall; art: MerchantArt }[] = [];
  for (const stall of stalls) {
    const role = binhTayMerchantRole(stall.id);
    if (stall.merchantId && role?.art && role.category === stall.category) fallbackFree.push({ stall, art: role.art });
  }
  return fallbackFree;
}
