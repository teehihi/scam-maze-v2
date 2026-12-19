import { surfaceBrand } from './campaignArtwork';
import { arcadeSpecialistMark,arcSpecialistProp } from './arcadeSpecialists';
import { b1AtelierShoe, b1AtelierSign } from './b1FashionAteliers';
import { nordveltLinen, nordveltMark, nordveltShoe, nordveltSlate, nordveltSteel, nordveltUnit, nordveltWood } from './nordvelt';
import { hopBlush, hopMilk, hopPlum, jellyHopMark, jellyHopShoe, jellyHopUnit } from './jellyHop';
import { brass, Finish, glass, light, locate, paint, porcelain, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { handMirror, mirror, spot } from './displayKit';
import { rotated, type Item } from './fit';
import { makeShoe } from './footwear';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import { sunwinkStock, sunwinkUnit } from './sunwinkStudio';

const cocoa = veneer(0x824632),
  sable = steel(0x332c29, 0.38),
  champagne = steel(0xd4ae82, 0.355);
const shell = paint(0xf0d8b8, Finish.stone, 0.436),
  linen = paint(0x964f38, Finish.fabric, 0.73);
const ice = light(0xfff5da, 1.688),
  ink = paint(0x182638, Finish.enamel, 0.279);

// The left and right front plinths are shallow and have customers on
// both sides. Use a solid arched back to one bay only.
function shoeWindow(c: Joinery, i: Item) {
  const { a, y, s } = c,
    { b, depth: d, number: n } = i,
    w = b.width;
  const glazed = n % 2 === 0;
  const atelier=s.id==='B1-26'||s.id==='B1-33'||s.id==='B1-19'||s.id==='L3-42';
  const nordvelt = s.id===nordveltUnit;
  const hop=s.id===jellyHopUnit;
  const trim = atelier ? c.st.trim : hop ? hopBlush : nordvelt ? nordveltSteel : sable, panel = atelier ? c.st.lining : hop ? hopMilk : nordvelt ? nordveltLinen : ink;
  a.block(b, 0, y + 0.088, 0, w - 0.092, 0.156, d - 0.069, sable);
  a.block(b, 0, y + 0.262, 0, w, 0.234, d, panel);
  a.block(b, 0, y + 0.385, 0, w - 0.014, 0.035, d - 0.011, trim);
  if (glazed) {
    const r = Math.min(0.572, w / 2 - 0.065),
      high = y + 1.698;
    a.block(b, 0, y + 1.042, 0.244, 2 * r, 1.292, 0.079, trim);
    a.tube(locate(b, 0, high, 0.208), locate(b, 0, high, 0.282), r, trim, 32);
    // Same depth on the circle and rectangular infill would flicker
    // over the lower semicircle. Only expose the top half of the inset.
    a.face(b, 0, y + 1.064, 0.201, 2 * r - 0.059, 1.278, panel);
    for (let j = 0; j < 16; j++) {
      const top = (t: number) =>
        locate(
          b,
          (r - 0.029) * Math.cos((t * Math.PI) / 16),
          high + (r - 0.029) * Math.sin((t * Math.PI) / 16),
          0.201,
        );
      a.quad(locate(b, 0, high, 0.201), top(j), top(j + 1), locate(b, 0, high, 0.201), panel);
    }
    arc(a, b, 0, high, 0.191, r - 0.057, r - 0.057, 0.015, ice, 20);
    for (const k of [-1, 1]) {
      a.block(b, k * (r - 0.057), y + 1.064, 0.194, 0.025, 1.286, 0.018, ice);
      a.block(b, k * (r - 0.099), y + 1.053, 0.089, 0.028, 1.31, 0.028, trim);
    }
    if(s.id==='B1-26'||s.id==='B1-33') b1AtelierSign(c,s.id,b,0,high+.147,.185,r*1.367,.155);
    else if(s.id==='B1-19'||s.id==='L3-42') arcadeSpecialistMark(c,s.id,b,0,high+.147,.185,r*1.367,.155);
    else if(hop) jellyHopMark(c.mill.print,a,b,0,high+.147,.185,r*1.367,.155);
    else if (nordvelt) nordveltMark(c.mill.print,a,b,0,high+.147,.185,r*1.367,.154);
    else c.mill.print.sign(a, b, 0, high + 0.147, 0.185, r * 1.367, 0.154, surfaceBrand(s), 0xfff1bf, 3, 1.21);
    a.face(b, 0, y + 1.047, 0.289, r * 1.72, 1.134, mirror, undefined, true);
    for (let j = 0; j < 3; j++) {
      const z = -0.08,
        x = (j - 1) * 0.067,
        h = y + 0.594 + j * 0.394;
      a.block(b, 0, h - 0.021, z, 2 * r - 0.163, 0.042, 0.463, porcelain);
      a.block(b, 0, h - 0.048, z - 0.161, 2 * r - 0.222, 0.015, 0.036, ice);
      for (const k of [-1, 1]) displayLast(c, b, x + 0.208 * k, h, z, (j + n) % 6, k * 0.392);
    }
  } else {
    for (let j = -1; j <= 1; j++) {
      const x = j * (w - 0.552) * 0.5,
        h = y + 0.542 + (j + 1) * 0.236;
      const skin = j === 0 ? shell : j === 1 ? panel : trim;
      form(
        a,
        b,
        x,
        y + 0.4025,
        0.011,
        [
          [0, 0.192, 0.203],
          [h - y - 0.427, 0.197, 0.206],
          [h - y - 0.4025, 0.183, 0.19],
        ],
        skin,
        16,
      );
      displayLast(c, b, x, h, 0.011, (n + j + 1) % 6, j * 0.633 - 0.178);
      a.round(...locate(b, x, h - 0.041, 0.011), 0.2, 0.019, ice, 16);
    }
    for (const k of [-1, 1]) a.block(b, k * (w * 0.5 - 0.033), y + 1.268, 0, 0.04, 1.78, 0.04, trim);
    a.block(b, 0, y + 2.166, 0, w, 0.081, 0.095, trim);
    for (const k of [-1, 0, 1]) spot(a, b, k * (w - 0.356) * 0.501, y + 2.138, 0, 0.086, sable, ice);
    a.face(b, 0, y + 1.226, -d * 0.5 + 0.018, w - 0.057, 1.63, glass(0x97c0bd, 0.089));
    for (const k of [-1, 1])
      a.block(b, k * (w * 0.5 - 0.033), y + 1.226, -d * 0.5 + 0.018, 0.032, 1.647, 0.031, trim);
  }
}
function displayLast(c: Joinery, b: Bay, x: number, y: number, v: number, id: number, angle: number) {
  const idOfTenant=c.s.id;
  if(idOfTenant==='B1-26'||idOfTenant==='B1-33')
    c.put((idOfTenant==='B1-26'?'PAZELLE':'MELISSE ATELIER')+' footwear '+id,kit=>b1AtelierShoe(kit,idOfTenant,id),b,x,y,v,1,1,1,angle);
  else if(idOfTenant==='B1-19'||idOfTenant==='L3-42')
    c.put((idOfTenant==='B1-19'?'CLARROW':'CLOUD TREK')+' display '+id,kit=>arcSpecialistProp(kit,idOfTenant,id),b,x,y,v,1,1,1,angle);
  else if(c.s.id===jellyHopUnit) c.put('JELLY HOP molded shoe '+id,kit=>jellyHopShoe(kit,id),b,x,y,v,1,1,1,angle);
  else if(c.s.id===nordveltUnit) c.put('NORDVELT comfort shoe '+id,kit=>nordveltShoe(kit,id),b,x,y,v,1,1,1,angle);
  else c.put('Last ' + id, (a) => makeShoe(a, id), b, x, y, v, 1, 1, 1, angle);
  c.a.shade(b, x, y + 0.001, v, 0.316, 0.154, 0.413);
}
function shoeBay(c: Joinery, i: Item) {
  const { a, y, s } = c,
    { b, number: n, depth: d } = i,
    w = b.width;
  const nordvelt = s.id===nordveltUnit;
  const hop=s.id===jellyHopUnit;
  const atelier=s.id==='B1-26'||s.id==='B1-33'||s.id==='B1-19'||s.id==='L3-42';
  const accent = atelier ? c.st.backing : hop ? hopPlum : nordvelt ? nordveltSlate : ink;
  a.block(b, 0, y + 1.452, d * 0.5 - 0.056, w, 2.904, 0.106, accent);
  a.block(b, 0, y + 0.205, 0, w, 0.404, d, atelier ? c.st.cabinetry : hop ? hopBlush : nordvelt ? nordveltWood : cocoa);
  a.block(b, 0, y + 0.407, 0, w, 0.038, d, porcelain);
  a.block(b, 0, y + 2.863, 0, w, 0.093, d, sable);
  const width = (w - 0.13) / 3;
  for (let k = -1; k <= 1; k++) {
    const u = width * k;
    const edge = width - 0.052;
    a.block(b, u, y + 1.609, 0.156, edge, 2.349, 0.061, atelier ? (k ? c.st.lining : c.st.fascia) : hop ? (k ? hopMilk : hopBlush) : nordvelt ? nordveltLinen : k === 0 ? shell : sable);
    a.block(b, u, y + 2.748, -0.112, edge, 0.037, 0.197, ice);
    if (k === 0 && n % 3 === 2) {
      a.face(b, u, y + 1.605, 0.121, edge - 0.074, 2.198, mirror);
      continue;
    }
    if (!k && n < 2) {
      if(s.id==='B1-26'||s.id==='B1-33') b1AtelierSign(c,s.id,b,u,y+2.321,.119,edge-.135,.185);
      else if(s.id==='B1-19'||s.id==='L3-42') arcadeSpecialistMark(c,s.id,b,u,y+2.321,.119,edge-.135,.185);
      else if(hop) jellyHopMark(c.mill.print,a,b,u,y+2.321,.119,edge-.135,.185);
      else if (nordvelt) nordveltMark(c.mill.print,a,b,u,y+2.321,.119,edge-.135,.185);
      else c.mill.print.sign(a, b, u, y + 2.321, 0.119, edge - 0.135, 0.185, surfaceBrand(s), 0x2f2021, 1, 0.14);
    }
    const levels = k === 0 ? 3 : 5;
    for (let l = 0; l < levels; l++) {
      const h = y + 0.645 + l * (k ? 0.403 : 0.489);
      a.block(b, u, h - 0.023, -0.072, edge - 0.065, 0.046, 0.431, atelier ? c.st.top : hop ? (k ? hopBlush : hopPlum) : nordvelt ? (k ? nordveltWood : nordveltSlate) : k ? cocoa : sable);
      a.block(b, u, h - 0.057, -0.222, edge - 0.082, 0.022, 0.029, ice);
      for (const t of [-1, 1])
        displayLast(c, b, u + 0.188 * t, h, -0.063, (n + l + 2 + k * 2 + (t + 1) / 2) % 6, 0.434 * t);
    }
  }
}

function frames(c: Joinery, b: Bay, x: number, h: number, v: number, n: number, sx: number, yaw = 0) {
  sunwinkStock(c, b, x, h, v, sx, n, yaw);
}
function sunwinkDisplayMark(c: Joinery, b: Bay, u: number, y: number, v: number, w: number, h: number) {
  const { a, st, mill: { print } } = c;
  if (!print.suppliedSign(sunwinkUnit, a, b, u, y, v, Math.min(h, w / 3)))
    print.sign(a, b, u, y, v, w, Math.min(h, .155), 'SUNWINK STUDIO', st.logo, 3, .8);
}
function optician(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, depth: d, number: n } = i,
    w = b.width;
  if (i.kind === 'wall') {
    a.block(b, 0, y + 1.503, d / 2 - 0.063, w, 2.98, 0.126, ink);
    a.block(b, 0, y + 0.28, 0, w, 0.549, d, cocoa);
    a.block(b, 0, y + 0.556, 0, w, 0.04, d, brass);
    const count = Math.max(2, Math.round(w / 1.26)),
      pitch = w / count;
    for (let j = 0; j < count; j++) {
      const x = pitch * (j - (count - 1) / 2);
      a.block(b, x, y + 1.726, 0.152, pitch - 0.057, 2.271, 0.067, j % 3 === 0 ? linen : shell);
      a.block(b, x, y + 2.785, 0, pitch - 0.075, 0.046, 0.436, ice);
      if (j === 1 && (n === 2 || n === 5)) {
        a.face(b, x, y + 1.696, 0.115, pitch - 0.186, 2.116, mirror);
        continue;
      }
      for (let t = 0; t < 5; t++) {
        const height = y + 0.7 + t * 0.367;
        a.block(b, x, height - 0.014, -0.047, pitch - 0.113, 0.028, 0.364, ink);
        a.block(b, x, height - 0.038, -0.149, pitch - 0.173, 0.019, 0.021, ice);
        frames(c, b, x, height, -0.073, n + j + t, (pitch - 0.195) / 1.036);
      }
      if (n === 0 || n === 3)
        sunwinkDisplayMark(c, b, x, y + 2.509, 0.114, pitch * 0.69, 0.174);
    }
    return;
  }
  const show = i.kind === 'plinth';
  const top = y + (show ? 0.584 : 0.972);
  a.block(b, 0, (y + top) / 2, 0, w - 0.043, top - y - 0.017, d - 0.036, show ? ink : cocoa);
  a.block(b, 0, top - 0.025, 0, w, 0.05, d, shell);
  a.block(b, 0, top - 0.061, -d * 0.5 + 0.009, w - 0.106, 0.013, 0.011, ice);
  if (!show) {
    for (const k of [-1, 1]) {
      frames(c, b, k * w * 0.25, top, -0.326, n + (k === 1 ? 1 : 0), 1.104);
      frames(c, b, k * w * 0.25, top, 0.326, n + (k === 1 ? 3 : 2), 1.104, Math.PI);
    }
    handMirror(a, b, 0, top, 0, 0.188, brass);
    return;
  }
  const sign = n % 2 === 0 ? 1 : -1;
  const post = rotated(b, sign * 0.711, 0, 1.312);
  a.block(post, 0, y + 1.599, 0, 1.242, 2.064, 0.107, linen);
  for (const k of [-1, 1]) {
    arc(a, post, k * 0.269, y + 1.817, -0.103, 0.202, 0.196, 0.027, ice, 18, 0, Math.PI * 2);
    a.block(post, k * 0.481, y + 1.879, -0.103, 0.111, 0.027, 0.026, ice);
    a.block(post, k * 0.614, y + 1.592, -0.058, 0.021, 2.018, 0.034, champagne);
  }
  a.block(post, 0, y + 1.859, -0.102, 0.177, 0.036, 0.028, ice);
  sunwinkDisplayMark(c, post, 0, y + 1.261, -0.062, 0.861, 0.286);
  a.face(post, 0, y + 1.561, 0.061, 1.115, 1.738, mirror, undefined, true);
  const u = -sign * 0.666;
  for (const k of [-1, 1]) a.block(b, u + k * 0.612, y + 1.371, 0, 0.034, 1.596, 0.041, brass);
  for (let j = 0; j < 4; j++) {
    const h = y + 0.792 + j * 0.418;
    a.block(b, u, h - 0.021, 0, 1.214, 0.042, 0.607, ink);
    a.block(b, u, h - 0.049, -0.188, 1.124, 0.015, 0.045, ice);
    frames(c, b, u, h, -0.153, n + j, 1.092);
    frames(c, b, u, h, 0.153, n + j + 1, 1.092, Math.PI);
  }
}

export function galleryDisplay(c: Joinery, i: Item) {
  if (i.kind !== 'wall' && i.kind !== 'plinth' && i.kind !== 'sales') return false;
  if (c.s.id === sunwinkUnit) optician(c, i);
  else if ((c.s.id === 'L2-20' || c.s.id === 'B1-34') && i.kind !== 'sales') {
    if (i.kind === 'plinth') shoeWindow(c, i);
    else shoeBay(c, i);
  } else return false;
  return true;
}
