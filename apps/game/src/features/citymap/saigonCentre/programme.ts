import { xyzName } from './xyzStage';
import { anNhaMarketName, anNhaCafeName } from './annha';
import { tenantDisplayName } from './tenantIdentity';
import { lowlandsName } from './lowlands';
import { quackovskiName } from './swarovit';
import { panel, point, rect, side, type Bay, type Ring } from './geometry';
import { waveEntry, waveUnit } from './sushiPlan';
import { LEVELS, PODIUM, type Deck } from './plan';

/** Local tenant boundaries drawn around the common openings in the public
 * plans. Each rectangle is specified by its corridor frontage and inward
 * depth. The concession islands have no perimeter walls. */
export type Use =
  | 'cosmetics'
  | 'perfume'
  | 'jewels'
  | 'watch'
  | 'luggage'
  | 'bags'
  | 'optics'
  | 'fashion'
  | 'denim'
  | 'sport'
  | 'shoes'
  | 'kids'
  | 'toys'
  | 'home'
  | 'bedding'
  | 'audio'
  | 'tech'
  | 'books'
  | 'pantry'
  | 'market'
  | 'grill'
  | 'sushi'
  | 'noodles'
  | 'dining'
  | 'bakery'
  | 'cafe'
  | 'tea'
  | 'dessert'
  | 'wc'
  | 'core'
  | 'salon'
  | 'reception'
  | 'court';
export type Form = 'shop' | 'island' | 'department' | 'food' | 'open' | 'portal' | 'service';
export type Space = {
  id: string;
  name: string;
  /** Public storefront label, shared by runtime space data and published plans. */
  displayName?: string;
  use: Use;
  form: Form;
  front: Bay;
  depth: number;
  variant: number;
  plan: Ring;
  width: number;
  centre: [number, number];
  entry: number;
};
type Side = 'N' | 'S' | 'W' | 'E';
function entrance(x0: number, z0: number, x1: number, z1: number, at: Side) {
  const [nw, ne, se, sw] = rect(x0, z0, x1, z1);
  switch (at) {
    case 'N':
      return side(nw, ne);
    case 'E':
      return side(ne, se);
    case 'S':
      return side(se, sw);
    case 'W':
      return side(sw, nw);
  }
}
function draft(d: Deck) {
  const out: Space[] = [];
  function add(use: Use, name: string, front: Bay, depth: number, form: Form, variantName = name) {
    const width = front.width,
      half = width / 2,
      centre = point(front, 0, depth / 2);
    const plan = rect(-half, 0, half, depth).map(([u, v]) => point(front, u, v));
    const id = d.label + '-' + (out.length + 1).toString().padStart(2, '0');
    const variant = Array.from(variantName).reduce((n, s) => (n * 31 + s.charCodeAt(0)) >>> 0, d.index + 1) % 997;
    const entry =
      form === 'island' || form === 'open'
        ? width
        : use === 'wc'
          ? 1.94
          : Math.min(
              width - 0.59,
              Math.max(
                2.23,
                Math.min(
                  form === 'department' || form === 'portal' ? 7.7 : 5.2,
                  width * (form === 'food' ? 0.75 : form === 'department' ? 0.7 : 0.365),
                ),
              ),
            );
    out.push({ id, name, displayName:tenantDisplayName(id,name), use, form, front, depth, plan, width, centre, entry: id===waveUnit ? waveEntry : entry, variant });
  }
  function bay(use: Use, name: string, x: number, z: number, r: number, b: number, at: Side, form: Form = 'shop', variantName = name) {
    add(use, name, entrance(x, z, r, b, at), at === 'W' || at === 'E' ? r - x : b - z, form, variantName);
  }
  function island(use: Use, name: string, x: number, z: number, r: number, b: number, at: Side = 'S', variantName = name) {
    bay(use, name, x, z, r, b, at, 'island', variantName);
  }
  function core(x: number, z: number, r: number, b: number, at: Side = 'S') {
    bay('core', '', x, z, r, b, at, 'service');
  }
  function wc(x: number, z: number, r: number, b: number, at: Side) {
    bay('wc', 'WC', x, z, r, b, at, 'service');
  }
  function along(use: Use, name: string, start: number, end: number, depth: number, form: Form = 'shop') {
    const wall = d.index < 2 ? side([-89, 13], [-55, -42]) : side(PODIUM.at(-1)!, PODIUM[0]);
    const line = panel(wall, (start + end - wall.width) / 2, depth + 0.39, end - start);
    add(use, name, { ...line, dx: -line.dx, dz: -line.dz }, depth, form);
  }
  return { bay, island, core, wc, along, out };
}
type Drawing = ReturnType<typeof draft>;

function foodHall({ bay, core, wc, along, island }: Drawing) {
  // Supermarket and the return around the back of the lower lift core.
  bay('market', anNhaMarketName, -14.0, -44.08, 34.5, -25.94, 'S', 'shop', 'VƯỜN NAM');
  bay('cafe', anNhaCafeName, -31.8, -44.08, -14.08, -29.65, 'S', 'shop', 'VƯỜN CAFÉ');
  core(-22.19, -21.8, 5.96, -7.92);
  wc(6.04, -21.8, 14.47, -14.52, 'E');
  bay('dessert', 'DỪA', 6.04, -14.44, 14.47, -7.92, 'E', 'food');
  bay('bakery', 'BƠ', -21, -7.83, -9.68, -3.31, 'S', 'food');
  bay('tea', 'SƯƠNG', -9.6, -7.83, 2.42, -3.31, 'S', 'food');
  island('pantry', 'MÈ', -31.31, -14.76, -26.94, -11.05);
  island('tea', 'NGỌT', -31.31, -8.32, -26.94, -1.91, 'E');
  // Street of food counters along the angled wall of the department store.
  along('dining', 'HỘI QUÁN', 3.45, 12.42, 10.73);
  along('noodles', 'SỢI', 12.5, 20.26, 9.5, 'food');
  along('sushi', 'SASA', 20.34, 27.21, 9.5, 'food');
  along('noodles', 'NORI', 27.29, 33.94, 9.5, 'food');
  along('grill', 'BẾP THAN', 34.02, 43.11, 8.67, 'food');
  along('dining', 'QUÊ', 43.19, 51.34, 7.17, 'food');
  along('noodles', 'TÂM', 51.42, 59.83, 6.13, 'food');
  bay('dining', 'GẠO', -49.11, -42.8, -35.3, -34.11, 'S', 'food');
  bay('bakery', 'MẠCH', -68.19, 8.99, -52.69, 17.53, 'N');
  bay('dessert', 'ĐẬU', -52.61, 10.06, -44.79, 17.53, 'N', 'food');
  bay('cafe', 'ĐỒNG', -44.71, 10.06, -34.33, 17.53, 'N', 'food');
  island('tea', 'TRÀ NON', -38.52, -29.41, -34, -23.61, 'E');
  island('pantry', 'GẤC', -38.52, -22.63, -34, -15.38, 'E');
  island('cafe', 'HẠT', -51.51, -28.75, -46.63, -20.09, 'W');
  island('bakery', 'MƠ', -54.1, -17.75, -46.63, -14.06);
  island('dessert', 'KẸO', -53.57, -11.85, -45.06, -8.54);
  island('pantry', 'QUÀ', -41.88, -11.85, -35.61, -8.54);
  island('dessert', 'CA CAO', -41.88, -6.35, -35.61, 6.87, 'E');
  bay('court', 'BẾN', -59.22, -5.95, -45.67, 6.92, 'W', 'open');
  // B2 shops form a return just before the public stair to B1.
  bay('bakery', 'LA MIE', -19.95, 1.64, -6.72, 10.77, 'N');
  bay('cafe', lowlandsName, -19.95, 10.85, -6.72, 18.19, 'W', 'open', 'ĐÁ');
  bay('dining', 'CHẢ', -6.64, 1.64, 5.5, 18.19, 'E');
  bay('bakery', 'BÁNH', 11.06, 1.52, 18.11, 10.96, 'W');
  bay('dessert', 'KEM', 11.06, 11.04, 18.11, 18.5, 'W', 'food');
  bay('pantry', 'TÚI', 11.06, 18.58, 18.11, 26.92, 'W', 'food');
  bay('pantry', 'LÁ', 24.3, -21.88, 34.51, -13.13, 'W');
  bay('grill', 'BÒ ĐỎ', 24.3, -13.05, 34.51, 10.84, 'W');
  bay('noodles', 'THUYỀN', 24.3, 10.92, 34.51, 30.87, 'W');
  bay('noodles', 'CAY', -31.45, 30.61, -13.38, 41.26, 'N');
  bay('tea', 'THẠCH', -13.3, 30.61, -1.02, 41.26, 'N', 'food');
  bay('dining', 'THƠM', -0.94, 30.61, 13.96, 41.26, 'N');
  wc(14.04, 33.24, 21.04, 41.26, 'N');
  core(24.33, 34.37, 35.47, 46.4, 'W');
  island('pantry', 'MUỐI', -10.21, 25.84, -2.55, 27.2);
}

export const styleByCnjName = 'Style by CNJ';

function accessories({ bay, wc, core, along, island }: Drawing) {
  // Lower department store. Eyewear and shoe boxes ring the eastern arcade.
  core(-22.25, -43.98, 19.83, -10.88);
  core(19.91, -43.98, 34.5, -10.88);
  wc(-31.38, -43.98, -24.26, -34.38, 'S');
  bay('fashion', 'GẤP', -49.01, -43.1, -35.01, -35.78, 'S', 'department');
  along('bags', 'VIỄN', 3.25, 9.8, 8.9);
  along('fashion', 'THU', 9.88, 20.27, 8.9);
  along('fashion', 'VUÔNG', 20.35, 30.73, 8.9, 'department');
  along('fashion', 'SỒI', 30.81, 38.39, 8.9, 'department');
  along('denim', 'TRIỀU', 38.47, 47.46, 8.9, 'department');
  along('fashion', 'MƯA', 47.54, 58.1, 7.74, 'department');
  island('jewels', styleByCnjName, -50.78, -29.94, -46.76, -19.44, 'W', 'BẠC');
  island('cosmetics', 'LAVANDE', -38.87, -29.68, -33.81, -22.82, 'E');
  island('perfume', 'ÉAU', -38.87, -21.31, -33.81, -15.22, 'E');
  island('bags', 'NEIGE', -31.16, -15.29, -26.88, -9.62, 'E');
  island('bags', 'ĐÔNG', -51.11, -14.38, -43.09, -10.31);
  island('jewels', 'LỤC', -51.91, -7.77, -43.1, -1.05);
  island('luggage', 'MỘC', -51.91, 0.63, -43.1, 7.85, 'W');
  island('bags', 'DA', -40.22, -7.77, -33.16, -1.05);
  island('shoes', 'DẠO', -40.22, 0.63, -33.16, 7.85, 'E');
  island('bags', 'DỆT', -28.65, -7.77, -25.8, 0.91, 'E');
  bay('salon', 'MÂY SPA', -65.23, -3.64, -59.6, 7.89, 'E');
  island('luggage', 'NỐI', -73.28, 10.73, -63.8, 17.61, 'N');
  bay('shoes', 'MIÊN', -62.28, 11.33, -55.61, 17.61, 'N', 'department');
  bay('shoes', 'BƯỚC', -55.53, 11.33, -48.84, 17.61, 'N', 'department');
  bay('bags', 'MER', -48.76, 11.33, -41.47, 17.61, 'N', 'department');
  bay('shoes', 'FLEUR', -41.39, 11.33, -34.37, 17.61, 'N', 'department');
  bay('optics', 'MẮT', -22.05, -7.69, -7.65, 3.32, 'S');
  bay('bags', 'ANN', -7.57, -7.69, 1.15, 3.32, 'S');
  bay('shoes', 'KẺ', 1.23, -7.69, 16.77, 3.32, 'S');
  island('cosmetics', 'MÀU', -16.81, 6.23, -6.6, 8.88, 'N');
  island('cosmetics', 'BỘT', -16.28, 14.62, -4.51, 17.07);
  bay('cosmetics', 'GƯƠNG', 2.68, 7.21, 10.41, 15.61, 'W', 'department');
  bay('shoes', 'GÓT', 10.49, 7.21, 17.12, 15.61, 'S', 'department');
  bay('shoes', 'DẤU', 10.49, 19.22, 17.12, 27.91, 'W');
  bay('sport', xyzName, 21.26, -7.69, 34.5, 27.91, 'W', 'shop', 'THẲNG');
  bay('fashion', 'NẾP', -31.35, 30.01, -11.12, 41.88, 'N');
  bay('cafe', 'NÂU', -11.04, 30.01, 5.83, 41.88, 'N');
  core(5.91, 35.27, 22.34, 45.98, 'W');
  wc(24.77, 33.18, 35.21, 43.87, 'N');
  island('cosmetics', 'SÁP', -9.11, 25.95, -3.12, 27.18);
}

function ground({ bay, along, island, wc, core }: Drawing) {
  // The two separated streets of specialty shops meet at the glass cube.
  along('fashion', 'CHÉRIE', 1.4, 9.5, 7.85);
  along('shoes', 'ESTELLE', 9.58, 16.78, 9.7);
  along('bags', 'MAISON LÉ', 20.26, 32.1, 8.35);
  along('watch', 'MÉRIDIEN', 43.05, 54.4, 9.22);
  along('perfume', 'THẢO', 54.5, 61.42, 5.6, 'department');
  along('perfume', 'CÉLESTE', 61.5, 68.3, 4.06, 'department');
  along('cosmetics', 'NỤ', 68.38, 76.35, 3.04, 'department');
  bay('bags', 'COLETTE', -53.66, -8.5, -44.78, 1.84, 'S');
  bay('luggage', 'MÂY', -55.68, 7.17, -47.6, 16.32, 'N');
  bay('watch', 'ORBE', -47.52, 7.17, -40.37, 14.24, 'N');
  bay('bags', 'VALISE', -40.29, 7.17, -33.1, 13.98, 'N');
  core(-63.15, 20.13, -46.27, 32.87);
  wc(-46.19, 24.52, -40.35, 32.87, 'S');
  bay('perfume', 'LINH', -40.26, 24.49, -33.44, 32.9, 'S');
  bay('fashion', 'LUNE', -33.36, 20.58, -25.53, 32.86, 'E');
  bay('perfume', 'MOUSSE', -54.24, 16.4, -46.3, 20.05, 'W', 'department');
  bay('fashion', 'CÔTE', -80.2, 37.29, -66.83, 47.16, 'N');
  bay('luggage', 'RIVAGE', -66.75, 37.29, -57.53, 47.16, 'N');
  bay('bags', 'LỤA', -57.45, 37.29, -47.94, 47.16, 'N');
  bay('cosmetics', 'BÌNH MINH', -47.86, 37.29, -35.65, 47.16, 'N');
  bay('fashion', 'GENT', -11.79, 30.14, 0.86, 38.25, 'W');
  bay('jewels', 'CÙ LAO', 0.94, 28.62, 4.46, 34.67, 'N');
  bay('cafe', 'NẮNG', 11.25, 8.39, 21.16, 19.12, 'W', 'open');
  // Public gallery, reception and seasonal floor are built separately.
  core(-22.03, -40.85, -11.18, -14.34);
  core(-11.1, -40.85, 3.49, -14.34);
  core(12.04, -41.05, 21.12, -26.02, 'W');
  wc(12.04, -25.94, 21.12, -18.39, 'W');
  bay('home', 'VỌNG', 12.04, -18.31, 21.12, -9.3, 'W');
  bay('salon', 'OASIS', -39.0, -44.07, -28.14, -31, 'S');
  bay('jewels', 'NGỌC', -36.27, -28.8, -31.74, -18.0, 'W', 'department');
  island('watch', 'MINUIT', -49.49, -29.79, -45.06, -21.88, 'W');
  island('cosmetics', 'DƯƠNG', -53.12, -20.55, -45.8, -15.19);
  island('perfume', 'N° 8', -52.86, -12.9, -44.76, -9.76);
  island('jewels', quackovskiName, -38.42, -27.54, -37.56, -18.14, 'E', 'ÉCLAT');
  island('cosmetics', 'BLOOM', -41.19, -11.8, -37.41, 1.38, 'E');
  island('perfume', 'NOIR', -34.68, -9.84, -30.05, -1.29, 'E');
  island('cosmetics', 'TÚ', -26.1, -12.28, -18.13, -9.25);
  island('cosmetics', 'NÉN', -17.24, -12.28, -10.46, -9.25);
  island('perfume', 'AMBRE', -9.62, -12.28, -1.65, -9.25);
  island('perfume', 'LYS', -25.34, -6.22, -21.38, 0.63, 'E');
  island('cosmetics', 'ÉTÉ', -17.91, -6.22, -12.66, 2.95);
  island('cosmetics', 'LUMIÈRE', -10.22, -6.22, -5.84, 2.95, 'W');
  island('jewels', 'VÉRA', -2.72, -1.77, 6.53, 2.92);
  island('perfume', 'MUSE', -17.76, 5.55, -5.03, 8.65, 'N');
  island('cosmetics', 'JADE', -0.12, 5.55, 4.84, 8.65);
  island('reception', 'i', -29.55, 16.78, -24.03, 19.11, 'E');
}

function apparel({ bay, core, wc, along, island }: Drawing) {
  // L2 turns a corner at the west stair. A second run of shallow shops
  // looks into the atrium past the watch counters.
  along('shoes', 'LÁI', 1.77, 14.55, 9.11);
  along('fashion', 'OLIVE', 14.63, 22.37, 8.3);
  along('fashion', 'JARDIN', 22.45, 31.68, 9.28);
  along('cafe', 'BỘT MÌ', 31.76, 40.64, 10.08);
  along('fashion', 'Ô CỬA', 40.72, 52.99, 9.78);
  along('sport', 'GOLF 09', 53.07, 61.54, 6.2, 'department');
  along('sport', 'TEE', 61.62, 72.13, 5.4, 'department');
  bay('tea', 'TRÀ VÀNG', -46.45, -40.6, -37.42, -33.49, 'S', 'open');
  bay('watch', 'BÁCH', -34.68, -43.82, -25.42, -34.96, 'S');
  bay('bags', 'JULES', -25.34, -43.82, -12.18, -34.96, 'S', 'department');
  bay('fashion', 'PHỐ', -12.1, -43.82, 7.34, -32.8, 'S', 'department');
  core(-21.78, -28.11, 3.48, -21.51);
  wc(-21.78, -21.43, -8.89, -13.8, 'S');
  core(-8.81, -21.43, 3.48, -13.8);
  bay('salon', 'MINA', 11.24, -42.91, 21.19, -29.09, 'W');
  bay('fashion', 'DẢI', 11.24, -29.01, 21.19, -19.84, 'W');
  bay('fashion', 'VÂN', 11.24, -19.76, 21.19, -9.53, 'W');
  bay('fashion', 'AUBE', 11.24, -9.45, 21.19, 3.32, 'W');
  bay('fashion', 'SOL', 12.07, 3.4, 21.19, 10.11, 'W');
  bay('shoes', 'LES PAS', 12.07, 10.19, 21.19, 16.72, 'W');
  bay('sport', 'CROCUS', 12.07, 16.8, 21.19, 26.31, 'W');
  bay('shoes', 'CHÂN', 12.07, 26.39, 21.19, 32.79, 'W');
  bay('fashion', 'BƯỞI', 12.07, 32.87, 21.19, 40.92, 'W');
  wc(5.16, 41.23, 13.95, 47.08, 'N');
  bay('shoes', 'SÁNG', -17.49, 32.07, 6.75, 35.32, 'S', 'department');
  bay('shoes', 'LÒ XO', -7.73, 38.07, 5.08, 47.08, 'N');
  bay('fashion', 'BẮC', -17.93, 38.07, -7.81, 47.08, 'N');
  bay('shoes', 'ÉLAN', -31.39, 38.07, -24.16, 47.08, 'N');
  bay('shoes', 'TÂY', -41.19, 38.07, -31.47, 47.08, 'N');
  bay('fashion', 'ĐƯỜNG', -55.14, 38.07, -41.27, 47.08, 'N');
  bay('fashion', 'VŨ', -67.91, 38.07, -55.22, 47.08, 'N');
  // The identity changes, not the existing café's deterministic fit-out seed.
  bay('cafe', 'STARDUCKS', -80.5, 38.07, -67.99, 47.08, 'N', 'open', 'HẺM');
  bay('jewels', 'DIỆP', -60.55, 8.4, -51.46, 15.63, 'W');
  bay('jewels', 'CNJ', -51.38, 8.4, -44.44, 15.63, 'N', 'shop', 'SAO');
  bay('denim', 'XANH', -44.36, 8.4, -33.24, 15.63, 'N');
  core(-66.74, 25.95, -59.86, 34.53);
  wc(-59.78, 25.95, -53.82, 34.53, 'S');
  bay('cosmetics', 'LỤC BẢO', -53.74, 18.89, -45.76, 34.53, 'S');
  bay('shoes', 'MÙA', -45.68, 18.89, -35.45, 34.53, 'S');
  bay('fashion', 'LỐI', -35.37, 18.89, -26.88, 28.54, 'E');
  bay('bags', 'RUBAN', -35.37, 28.62, -26.88, 34.53, 'E');
  bay('fashion', 'TÁM', -52.92, -8.2, -43.26, 2.46, 'S');
  bay('shoes', 'CỎ', -43.18, -4.56, -35.34, 2.46, 'S');
  island('fashion', 'DẤU +', -50.28, -26.39, -45.73, -15.39, 'W');
  island('bags', 'GÓC', -37.13, -30.19, -33, -16.07, 'E');
  island('fashion', 'MẦM', -50.91, -12.86, -36.03, -9.27);
  island('bags', 'MƯỜI', -31.33, -12.46, -24.35, -8.03);
  island('optics', 'KHUNG', -14.45, -10.71, -4.37, -7.38);
  island('fashion', 'SEN', -30.85, -3.91, -24.95, 3.57, 'E');
  island('watch', 'MÚI', -22.45, -4.08, -17.98, 2.19);
  island('fashion', 'DÁNG', -13.55, -4.35, 2.51, 3.63);
  island('fashion', 'VOAN', 4.63, -29.51, 7.74, -9.03, 'W');
  island('cosmetics', 'MÁT', -15.73, 7.04, -6.27, 8.68, 'N');
}

function family({ bay, core, wc, along, island }: Drawing) {
  along('cafe', 'BÙI', 1.6, 11.56, 8.03);
  along('optics', 'THẤU', 11.64, 25.8, 8.5);
  along('denim', 'CHÀM', 25.88, 51.46, 10.81);
  along('luggage', 'TÀU', 51.54, 63.59, 6.21, 'department');
  along('luggage', 'RƠI', 63.67, 73.61, 5.2, 'department');
  bay('sport', 'ĐỈNH', -48.41, -39.12, -36.21, -33.83, 'S', 'department');
  bay('home', 'NỒI', -35.91, -44.11, -24.73, -34.23, 'S', 'department');
  bay('home', 'BÌNH', -24.65, -44.11, -12.33, -34.23, 'S', 'department');
  bay('bedding', 'MƠ ÊM', -12.25, -44.11, 1.91, -34.23, 'S', 'department');
  core(2.0, -44.11, 20.99, -38.11);
  bay('toys', 'VIÊN BI', 8.37, -38.03, 20.99, -24.06, 'W');
  bay('toys', 'NẮP', 11.4, -23.98, 20.99, -10.73, 'W', 'department');
  bay('optics', 'TRÒN', 11.4, -10.65, 20.99, 0.78, 'W');
  core(-22.43, -24.44, -5.65, -20.07);
  wc(-22.43, -19.99, -5.65, -13.68, 'S');
  bay('audio', 'KHUÔNG', -5.57, -24.44, 2.5, -13.68, 'E');
  island('watch', 'BA GIỜ', -38.15, -28.79, -34.39, -18.87, 'E');
  island('sport', 'VỢT', -50.17, -29.7, -45.83, -19.73, 'W');
  island('home', 'SỨ', -29.58, -30.24, -16.87, -27.68);
  island('home', 'CHÉN', -14.52, -30.24, -0.89, -27.68);
  island('kids', 'LEN', -30.73, -11.83, -17.88, -8.07);
  island('home', 'GỐI', -11.46, -11.23, 2.01, -8.67);
  island('toys', 'XE CON', -17.37, 0.59, 5.9, 4.41);
  island('toys', 'KHỐI', -4.12, -6.01, 5.54, -2.39, 'N');
  island('kids', 'NẮNG MAI', -15.77, -6.01, -5.54, -2.39, 'N');
  island('kids', 'GIẤY', -30.79, -6.01, -19.5, -2.39, 'N');
  island('sport', 'SÂN', -51.94, -11.43, -36.05, -6.85);
  bay('sport', 'SÓNG', -52.55, -6.71, -36.05, 2.86, 'S');
  bay('shoes', 'CÁT', 12.32, 1, 20.99, 8.75, 'W');
  bay('shoes', 'ROCK', 12.32, 8.83, 20.99, 15.92, 'W');
  bay('optics', 'GỌNG', 12.32, 16, 20.99, 20.74, 'W');
  bay('shoes', 'NHẢY', 12.32, 20.82, 20.99, 27.32, 'W');
  bay('sport', 'BAY', 12.32, 27.4, 20.99, 34.02, 'W');
  bay('fashion', 'LAN', 12.32, 34.1, 20.99, 41.05, 'W');
  wc(4.47, 41.14, 13.97, 47.15, 'N');
  bay('fashion', 'MỊN', -17.87, 31.67, -3.74, 35.24, 'S', 'department');
  bay('sport', 'SỌC', -3.66, 29.25, 6.21, 35.24, 'S');
  bay('sport', 'ĐƯỜNG CHẠY', -27.85, 39.52, 4.39, 47.15, 'N');
  bay('sport', 'ADISTRIDE', -56.79, 39.52, -27.93, 47.15, 'N', 'shop', 'LÀN 01');
  bay('sport', 'NYKE', -70.29, 39.52, -56.87, 47.15, 'N', 'shop', 'CHỈ');
  bay('cafe', 'ĐỒI', -80.62, 39.52, -70.37, 47.15, 'N');
  bay('shoes', 'RỪNG', -64.39, 24.98, -58.39, 34.73, 'W');
  wc(-58.31, 24.98, -52.49, 34.73, 'S');
  bay('denim', 'XANH ĐẬM', -52.41, 20.18, -44.9, 34.73, 'S');
  bay('shoes', 'GÓ', -44.82, 20.18, -36.9, 34.73, 'S');
  bay('sport', 'NÉM', -36.82, 20.18, -26.98, 34.73, 'E');
  bay('sport', 'NÓN', -59.53, 8.34, -53.55, 17.41, 'W');
  bay('fashion', 'KHÂU', -53.47, 8.34, -45.36, 17.41, 'N');
  bay('fashion', 'PHẤN', -45.28, 8.34, -33.56, 17.41, 'N');
  island('tech', 'KÍNH', -26.15, 6.68, -22.08, 8.68);
  island('home', 'LÁ NƯỚC', -16.14, 6.97, -6.03, 8.72, 'N');
}

function garden({ bay, island, wc, core }: Drawing) {
  // One contiguous clothing hall wrapping the western stair and lift B.
  bay('fashion', 'NẾP', -48.94, -38.41, -34.04, -32.8, 'S', 'open');
  bay('fashion', 'NẾP', -33.96, -43.64, -14.05, -32.8, 'S', 'open');
  bay('kids', 'NẾP', -13.97, -43.64, 19.81, -32.8, 'S', 'open');
  bay('denim', 'NẾP', -55.42, -28.7, -45.76, -14.14, 'E', 'open');
  bay('sport', 'NẾP', -37.03, -28.7, -32.55, -14.14, 'W', 'open');
  bay('fashion', 'NẾP', -21.89, -28.7, -6.29, -13.26, 'W', 'open');
  bay('home', 'NẾP', -6.21, -28.7, 8.6, -13.26, 'S', 'open');
  core(12.04, -28.7, 20.87, -13.26, 'W');
  bay('denim', 'NẾP', -33.17, -10.94, -15.71, 5.38, 'S', 'portal');
  bay('fashion', 'NẾP', -15.63, -10.94, 3.16, 5.38, 'S', 'portal');
  bay('kids', 'NẾP', 3.24, -10.94, 20.87, 5.38, 'S', 'portal');
  bay('home', 'NHÀ', -64.83, -12.2, -50.47, -6.03, 'E');
  bay('toys', 'HỘP', -68.12, -5.95, -50.47, -0.7, 'E');
  bay('books', 'TRANG', -72.75, -0.62, -50.47, 7.43, 'E');
  bay('cafe', 'TRÀ MỘC', -45.17, -11.17, -37.5, -1.04, 'W', 'open');
  bay('tea', 'TRÀ MỘC', -45.17, 2.12, -33.86, 9.33, 'N');
  island('toys', 'BÔNG', -16.36, 7.55, -7.48, 8.93, 'N');
  bay('tech', 'GÓC RỘNG', 13.4, 10.1, 21.17, 21.95, 'W');
  bay('home', 'NHỎ', 13.4, 22.03, 21.17, 31.95, 'W');
  bay('shoes', 'NHỊP', 10.95, 32.03, 21.17, 40.93, 'W');
  bay('luggage', 'LĂN', -32.52, 20.71, -25.18, 31.34, 'E');
  bay('audio', 'TẦN', -32.52, 31.42, -25.18, 37.68, 'E');
  bay('sport', 'SỌC', -32.52, 38.21, 4.65, 47.04, 'N');
  wc(4.73, 41.32, 13.98, 47.04, 'N');
}

function dining({ bay, along, island, wc, core }: Drawing) {
  // Slatted host walls report to the central restaurant promenade. The
  // long counter facing the gallery follows the oblique balustrade.
  along('dining', 'LỤC', 33.27, 44.58, 10.46);
  along('noodles', 'LÁ CHANH', 44.66, 55.51, 13.02);
  along('grill', 'GÀ', 55.59, 66.17, 11.34);
  along('cafe', 'XƯỞNG', 66.25, 77.16, 9.46);
  bay('noodles', 'MÌ SỢI', -38.23, -43.86, -24.53, -31.63, 'S');
  bay('sushi', 'KIKU', -24.45, -43.86, -12.6, -31.63, 'S');
  bay('dining', 'LỒNG ĐÈN', -12.52, -43.86, 0.72, -31.63, 'S');
  bay('grill', 'HỒNG', 0.8, -43.86, 21.09, -31.63, 'S');
  wc(-22.41, -26.43, -11.91, -12.95, 'W');
  core(-11.83, -26.43, 1.99, -12.95, 'W');
  bay('grill', 'KHÓI', 7.36, -27.05, 21.09, -11.11, 'W');
  bay('dining', 'LẨU', 7.36, -11.03, 21.09, 5.51, 'W');
  bay('dining', 'SẢ', -29.47, -8.71, -20.93, 5.51, 'W');
  bay('sushi', 'TSUKI', -20.85, -8.71, 2.12, 5.51, 'S');
  bay('dining', 'TRE', -54.16, 0.07, -39.19, 9.16, 'N');
  island('tea', 'NHÂN SÂM', -46.87, -27.13, -44.51, -19.16, 'W');
  island('bakery', 'MÂY HỒNG', -38.27, -24.64, -35.23, -16.11, 'E');
  island('dessert', 'MÁT LẠNH', -37.64, -10.01, -33.64, -5.36, 'E');
  island('tea', 'MỘT', -13.18, 7.43, -5.5, 8.73, 'N');
  bay('dining', 'HƯƠNG', 12.27, 7.99, 21.04, 18.94, 'W');
  bay('noodles', 'KATSU', 12.27, 19.02, 21.04, 29.52, 'W');
  bay('grill', 'LỬA', 12.27, 29.6, 21.04, 40.86, 'W');
  bay('sushi', 'MÂM', -17.6, 31.14, 5.95, 34.1, 'S', 'food');
  bay('dining', 'CƠM', -32.55, 22.9, -25.44, 35.65, 'E');
  bay('grill', 'SUMI', -32.55, 38.13, -7.02, 47.05, 'N');
  bay('grill', 'TIÊU', -6.94, 38.13, 4.41, 47.05, 'N');
  wc(4.49, 41.48, 13.86, 47.05, 'N');
}

const drawings = [foodHall, accessories, ground, apparel, family, garden, dining];
const cache = new Map<number, Space[]>();
export function programme(d: Deck) {
  let spaces = cache.get(d.index);
  if (!spaces) {
    const p = draft(LEVELS[d.index]);
    drawings[d.index](p);
    spaces = p.out;
    cache.set(d.index, spaces);
  }
  return spaces;
}
