import * as T from 'three';
import { Atelier, brass, clear, glass, light, nickel, paint, steel, Finish } from './atelier';
import { gardenGate as b, gardenOpening, GARDEN_LEVEL } from './gardenPlan';
import type { CentreMotion } from './motion';
import type { Mill } from './studio';

const reveal = steel(0x443f39, 0.35),
  ice = glass(0x74a5bc, 0.23);
const stripe = paint(0xd4ede8, Finish.enamel, 0.4, 0.04, 0.073);
const trim = light(0xffecc9, 1.48);

/** This assembly belongs to the weather line. The lift and door animation
 * run even when the detailed tenant cells and vegetation have retired. */
export function terracePortal(parent: T.Object3D, mill: Mill, motion: CentreMotion) {
  const a = new Atelier(),
    y = GARDEN_LEVEL.y,
    w = b.width,
    h = 2.979,
    leaf = gardenOpening / 2;
  const fixed = (w - gardenOpening) / 2;
  a.block(b, 0, y + 3.114, 0, w, 0.32, 0.307, reveal);
  a.block(b, 0, y + 2.969, 0, w, 0.017, 0.323, trim);
  a.block(b, 0, y + 3.254, 0, w, 0.024, 0.327, brass);
  for (const s of [-1, 1]) {
    const u = s * (w * 0.5 - fixed * 0.5);
    a.face(b, u, y + h * 0.5, 0.025, fixed, h, ice);
    for (const j of [-1, 1]) a.block(b, u + j * (fixed * 0.5 - 0.033), y + h * 0.5, 0.024, 0.066, h, 0.084, nickel);
    a.block(b, u, y + 0.088, 0.026, fixed, 0.145, 0.078, reveal);
    a.block(b, u, y + 1.052, 0.026, fixed, 0.038, 0.025, stripe);
    a.block(b, u, y + 1.124, 0.026, fixed, 0.012, 0.027, stripe);
    const interior = s < 0;
    const line = !interior ? 'TRANG   •   TRÀ MỘC' : 'SÂN VƯỜN     /     GARDEN';
    mill.print.sign(a, b, 0, y + 3.116, -s * 0.16, 3.273, 0.189, line, 0xffefd6, 3, 1.24, interior);
    a.block(b, 0, y + 2.934, -s * 0.132, 0.25, 0.059, 0.093, reveal);
    a.block(b, 0, y + 2.917, -s * 0.186, 0.036, 0.017, 0.009, light(0x52ebb1, 1.37));
    a.rug(b, 0, y + 0.013, s * 0.186, gardenOpening + 0.2, 0.172, steel(0x807971, 0.38));
  }
  a.rug(b, 0, y + 0.016, 0.997, 3.38, 1.362, paint(0x463f38, Finish.carpet, 0.86));
  for (const s of [-1, 1]) a.rug(b, 0, y + 0.019, 0.997 + s * 0.634, 3.317, 0.017, nickel);
  const surround = a.emit(parent, mill.floor(GARDEN_LEVEL), 'L4 garden entrance');
  const leaves = [-1, 1].map((s) => {
    const panel = new Atelier(),
      u = (s * leaf) / 2;
    panel.face(b, u, y + 1.469, -0.076, leaf, 2.938, clear);
    for (const k of [-1, 1])
      panel.block(b, u + k * (leaf * 0.5 - 0.021), y + 1.478, -0.076, 0.043, 2.956, 0.061, nickel);
    panel.block(b, u, y + 0.069, -0.076, leaf, 0.116, 0.068, reveal);
    panel.block(b, u, y + 2.882, -0.076, leaf, 0.124, 0.069, reveal);
    panel.block(b, u, y + 1.052, -0.076, leaf - 0.032, 0.038, 0.022, stripe);
    panel.block(b, u, y + 1.124, -0.076, leaf - 0.032, 0.012, 0.021, stripe);
    for (let j = 0; j < 8; j++) panel.block(b, u + (j - 3.5) * 0.14, y + 1.18, -0.076, 0.048, 0.031, 0.021, stripe);
    return { s, group: panel.emit(surround, mill.floor(GARDEN_LEVEL), 'L4 sliding glass ' + s) };
  });
  return () => {
    for (const { s, group } of leaves)
      group.position.set(b.dx * s * leaf * motion.garden.amount, 0, b.dz * s * leaf * motion.garden.amount);
  };
}
