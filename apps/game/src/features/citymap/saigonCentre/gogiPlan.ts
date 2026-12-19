import type { Fitting } from './fit';

export const gogiHouseUnit = 'L5-11';
type Place = (kind: Fitting, u: number, v: number, width: number, depth: number, turn?: number) => void;
const quarter = Math.PI / 2;

// The two covers face the aisle in the short transverse bank. Use the same
// setting for the serving platters, the retracted hood and the wider pool.
export function sharingTable(u: number, v: number) {
  return u > 0 && u < 2 && v > 4 && v < 8;
}

// L5-11, local metres. Facing in from the mall, +u is left and +v is forward.
// Preserve the lease, both returns and the original doorway. The order and
// lengths of the interior runs are editable estimates from the 2026 photos.
export function gogiPlan(item: Place) {
  // September entrance. The return and tiled screen leave a working recess
  // behind the till. The waiting bench and portrait display face the mall.
  item('host', 2.41, .68, 2.76, .76);
  item('cash', 3.52, 1.52, .54, .92);
  item('screen', 2.86, 2.06, 2.16, .16);
  item('seat', -1.98, 1.142, 2.22, .65);
  item('directory', -3.71, .809, 1.06, .42, .411);
  item('counter', 1.35, 2.71, 1.43, .74, -quarter);
  item('cabinet', .986, 4.015, .77, .78, -.44);
  item('counter', 2.96, 2.5, 2.05, .69, Math.PI);

  // The April interior has long, low shared backs with pairs of loose chairs
  // opposite them. Rotate the shorter bank to form a cross aisle by the pass.
  const run = (u: number, v: number, turn: number, count: number) => {
    for (let j = 0; j < count; ++j)
      item('booth', u + j * 1.82 * Math.cos(turn), v + j * 1.82 * Math.sin(turn), 1.82, 2, turn);
  };
  run(-6.7, 1.55, quarter, 4);
  run(-1.76, 3.2, quarter, 3);
  run(-3.76, 6.84, -quarter, 3);
  run(6.7, 7.06, -quarter, 4);
  run(1.68, 5.62, 0, 2);
  run(3.5, 7.62, Math.PI, 2);

  // Keep the view across the room, then split the route round a low runner
  // station. There is no evidence for a wall-to-wall cash and pickup line.
  item('cart', -.798, 9.92, 1.806, .706);
  item('table', -5.81, 9.68, 1.76, 2.02);
  item('table', -3.55, 9.68, 1.76, 2.02);
  run(-6.66, 12.49, 0, 4);
  item('table', 1.67, 12.06, 1.76, 2.02, quarter);
  item('kitchen', 5.53, 13.04, 4.24, .88);
  item('counter', 5.62, 11.25, 3.53, .82);
  item('cabinet', 7.24, 9.29, .84, .81, -quarter);
}
