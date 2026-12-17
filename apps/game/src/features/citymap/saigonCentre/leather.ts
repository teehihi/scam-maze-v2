import { Atelier, axis, brass, Finish, light, locate, paint, steel, veneer } from './atelier';
import { type Joinery, terminal } from './casework';
import { counter, ink, milk, mirror, satin, spot, stone } from './displayKit';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';

const root = axis(0, 0),
  merlot = paint(0x5f1f2d, Finish.enamel, 0.33),
  nubuck = paint(0xa96342, Finish.fabric, 0.63);
const mortar = paint(0xe2c5bc, Finish.stone, 0.68),
  olive = paint(0x805a61, Finish.enamel, 0.49),
  timber = veneer(0x90625a);
const annaUnit = 'B1-28';
const ivory = paint(0xf1e5d9, Finish.honedTile, .59);
const rose = paint(0xc89b98, Finish.enamel, .55);
const fluting = paint(0xb48182, Finish.slats, .63);
const cocoa = paint(0x52323a, Finish.enamel, .44);
const creamLight = light(0xffe5c7,1.34);
const garmentColors = [0xe8d0bd,0xb68287,0x766273,0x62535c,0xf1e7d8,0xa39b8c];
const hides = [0xb45e38, 0x57182b, 0x152427, 0xc9a067, 0xeddbbe, 0xa5262c, 0x2b2738, 0x5e674f];
const binding = [0x682f22, 0x2d1520, 0x252020, 0x805735, 0x956535, 0x63201d, 0x1e1820, 0x33322a];

/** Different patterns around a common gusset. The undersides are at
 * zero so the same bags can be placed on risers or on fitted shelves. */
export function leatherGoods(a: Atelier, style: number) {
  const skin = paint(hides[style], Finish.fabric, 0.45, 0.057);
  const strap = paint(binding[style], Finish.enamel, 0.34, 0.03);
  const buckle = style === 2 || style === 6 ? steel(0xe2e2dd, 0.16) : brass;
  const cut = style % 4;
  if (cut === 0) {
    // Flared shopper, stitched reinforcement patches and paired handles.
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0, 0.142, 0.064],
        [0.019, 0.154, 0.072],
        [0.237, 0.199, 0.068],
        [0.263, 0.197, 0.074],
      ],
      skin,
      12,
      0.34,
    );
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0.249, 0.199, 0.075],
        [0.265, 0.197, 0.076],
      ],
      strap,
      12,
      0.34,
      false,
    );
    a.box(0, 0.265, 0, 0.33, 0.004, 0.102, 0x2b1b19);
    for (const side of [-1, 1]) {
      arc(a, root, 0, 0.257, side * 0.059, 0.089, 0.151, 0.008, strap, 8);
      for (const k of [-1, 1]) {
        a.box(k * 0.089, 0.246, side * 0.075, 0.023, 0.065, 0.009, strap);
        a.box(k * 0.089, 0.228, side * 0.081, 0.009, 0.009, 0.005, buckle);
      }
    }
    a.box(0, 0.177, -0.072, 0.053, 0.019, 0.008, buckle);
  } else if (cut === 1) {
    // A saddle flap with contrasting welt, buckle and a top handle.
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0, 0.108, 0.043],
        [0.018, 0.145, 0.054],
        [0.061, 0.163, 0.063],
        [0.18, 0.154, 0.058],
        [0.207, 0.122, 0.046],
      ],
      skin,
      12,
      0.56,
    );
    form(
      a,
      root,
      0,
      0.092,
      -0.043,
      [
        [0, 0.042, 0.025],
        [0.028, 0.128, 0.033],
        [0.072, 0.155, 0.031],
        [0.113, 0.125, 0.019],
      ],
      strap,
      12,
      0.41,
    );
    a.box(0, 0.099, -0.079, 0.029, 0.061, 0.011, buckle);
    a.box(0, 0.09, -0.086, 0.051, 0.015, 0.007, buckle);
    arc(a, root, 0, 0.203, 0.018, 0.083, 0.083, 0.009, strap, 8);
    for (const k of [-1, 1]) a.box(k * 0.084, 0.204, 0.018, 0.018, 0.014, 0.026, buckle);
  } else if (cut === 2) {
    // Long clutch with envelope seams and a rolled opening.
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0, 0.127, 0.039],
        [0.021, 0.149, 0.043],
        [0.136, 0.141, 0.031],
        [0.156, 0.128, 0.03],
      ],
      skin,
      12,
      0.31,
    );
    for (const k of [-1, 1]) a.beam([0, 0.063, -0.045], [k * 0.138, 0.125, -0.038], 0.006, 0.006, strap);
    a.box(0, 0.06, -0.047, 0.055, 0.017, 0.008, buckle);
    a.box(0, 0.153, 0, 0.257, 0.009, 0.018, buckle);
    for (const k of [-1, 1]) a.round(k * 0.012, 0.164, 0, 0.009, 0.016, buckle, 6);
  } else {
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0, 0.098, 0.065],
        [0.024, 0.128, 0.089],
        [0.188, 0.133, 0.078],
        [0.223, 0.101, 0.066],
        [0.263, 0.117, 0.072],
      ],
      skin,
      12,
      0.75,
    );
    form(
      a,
      root,
      0,
      0,
      0,
      [
        [0.201, 0.127, 0.079],
        [0.226, 0.111, 0.067],
      ],
      strap,
      12,
      0.72,
      false,
    );
    arc(a, root, 0, 0.214, 0.013, 0.124, 0.166, 0.008, strap, 9);
    for (const k of [-1, 1]) {
      a.box(k * 0.099, 0.234, -0.025, 0.019, 0.015, 0.018, buckle);
      a.beam([k * 0.011, 0.22, -0.081], [k * 0.034, 0.122, -0.096], 0.01, 0.012, strap);
      a.round(k * 0.034, 0.104, -0.096, 0.013, 0.042, strap, 6, 0.007);
    }
    a.box(0, 0.214, -0.084, 0.041, 0.02, 0.016, buckle);
  }
}

function show(c: Joinery, b: Bay, x: number, y: number, z: number, style: number, angle: number, scale = 1) {
  const id = style % 8;
  c.put('ANN • cut ' + id, (a) => leatherGoods(a, id), b, x, y, z, scale, scale, scale, angle);
  c.a.shade(b, x, y - 0.004, z, 0.49 * scale, 0.246 * scale, 0.53);
}

function ovalPanel(a:Atelier,b:Bay,y:number,v:number,rx:number,ry:number,skin:typeof ivory) {
  const origin=locate(b,0,y,v);
  for(let k=0;k<24;k++) {
    const angle=k*Math.PI/12,next=(k+1)*Math.PI/12;
    a.quad(origin,locate(b,Math.cos(angle)*rx,y+Math.sin(angle)*ry,v),
      locate(b,Math.cos(next)*rx,y+Math.sin(next)*ry,v),origin,skin);
  }
}

/** One original suspended outfit per hanger: a belted skirt/look,
 * collarless cropped jacket, or a softly flared dress. */
function coquelleLook(a:Atelier,index:number) {
  const kind=index%3,cloth=paint(garmentColors[index],Finish.textile,.80);
  const stitch=paint(garmentColors[(index+3)%garmentColors.length],Finish.textile,.83);
  arc(a,root,0,-.024,0,.036,.034,.006,satin,8,0,Math.PI*1.8);
  for(const side of [-1,1])a.beam([0,-.051,0],[side*.175,-.122,0],.017,.018,satin);
  form(a,root,0,0,0,[
    [kind===2?-1.123:kind===0?-.86:-.51,kind===2?.288:kind===0?.210:.193,.046],
    [kind===2?-1.075:kind===0?-.81:-.47,kind===2?.292:kind===0?.217:.199,.056],
    [kind===2?-.65:kind===0?-.58:-.42,kind===2?.230:kind===0?.185:.173,.052],
    [kind===2?-.412:kind===0?-.38:-.30,.155,.048],
    [-.181,.184,.058],[-.113,.157,.052],[-.087,.087,.040],
  ],cloth,12,.48);
  for(const side of [-1,1]) {
    const shoulder=locate(root,side*.144,-.174,0);
    const hem=locate(root,side*(kind===2?.228:.245),kind===2?-.316:-.399,-.021);
    a.tube(shoulder,hem,.066,cloth,7,.0475);
    a.beam(hem,[hem[0],hem[1]-.027,hem[2]],.043,.039,stitch);
    a.beam([side*.066,-.094,-.04],[side*.039,-.163,-.065],.014,.014,stitch);
  }
  if(kind!==1) a.block(root,0,-.42,-.052,.323,.024,.018,stitch);
  if (kind===0) {
    a.block(root,0,-.42,-.064,.051,.029,.012,satin);
    for(let i=1;i<=3;i++)a.beam([i*.039,-.462,-.048],[i*.059,-.836,-.053],.008,.008,stitch);
  } else if(kind===1) {
    a.block(root,0,-.309,-.058,.014,.29,.008,stitch);
    for(let i=0;i<4;i++)a.round(0,-.208-i*.073,-.066,.006,.006,satin,7);
  }
}

function coquelleEditorial(a:Atelier,b:Bay,y:number,print:PrintRoom) {
  const w=b.width;
  a.block(b,0,y,0,w,1.876,.076,satin);
  a.block(b,0,y,-.026,w-.070,1.79,.035,ivory);
  const v=-.051;
  a.block(b,0,y+.517,v,w-.124,.398,.021,cocoa);
  print.suppliedSign(annaUnit,a,b,0,y+.517,v-.014,Math.min(.263,(w-.16)/3));
  for(let k=-1;k<=1;k++){
    const u=k*w*.186, v0=v-.004;
    arc(a,b,u,y-.137,v0,w*.143,.398,.022,rose,16);
    const sk=w*.082;
    a.quad(locate(b,u-sk,y-.492,v0-.007),locate(b,u+sk,y-.492,v0-.007),
      locate(b,u+w*.036,y+.209,v0-.007),locate(b,u-w*.036,y+.209,v0-.007),k===0?cocoa:rose);
  }
  print.sign(a,b,0,y-.691,v-.007,w*.84,.082,'TRANG PHỤC · PHỤ KIỆN',0x623b47,1,.10);
}

function leatherWall(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, depth: d, number: n } = i;
  const w = b.width;
  const warm = light(0xffd39b, 1.34),
    back = n < 2;
  a.block(b, 0, y + 1.675, 0.172, w, 3.274, 0.186, back ? rose : ivory);
  a.block(b,0,y+.463,.071,w-.174,.90,.025,fluting);
  a.block(b, 0, y + 0.25, 0, w, 0.483, d - 0.038, timber);
  a.block(b, 0, y + 3.102, 0, w, 0.431, d - 0.029, back ? cocoa : rose);
  a.block(b, 0, y + 2.877, -0.184, w - 0.098, 0.024, 0.14, milk);
  for (const k of [-1, 1]) {
    a.block(b, k * (w / 2 - 0.048), y + 1.664, 0, 0.083, 3.319, d, satin);
    a.block(b, k * (w / 2 - 0.119), y + 1.69, -0.071, 0.027, 2.36, 0.038, warm);
  }
  if (back) print.suppliedSign(annaUnit,a,b,0,y+3.068,-d*.5,.322);
  const accent = n % 2 === 0 ? 1 : -1;
  const pivot = w * 0.173 * accent;
  const half = (w - 0.44) * 0.5;
  const alcove = rotated(b, -accent * w * 0.308, 0, half * 0.632);
  if (n === 0 || n === 5) {
    coquelleEditorial(a,alcove,y+1.76,print);
  } else if (n === 3 || n === 4) {
    const width=alcove.width*.483;
    ovalPanel(a,alcove,y+1.677,-.007,width,1.078,satin);
    ovalPanel(a,alcove,y+1.677,-.021,width-.027,1.043,mirror);
  } else {
    const col = rotated(alcove, 0, -0.17, alcove.width);
    for (let j = -6; j <= 6; j++)
      a.block(alcove, j * 0.083, y + 1.703, 0, 0.046, 2.324, 0.099, j % 3 ? timber : satin);
    for (let row = 0; row < 2; row++) {
      const ht = y + 0.661 + row * 0.926;
      a.block(col, 0, ht - 0.062, 0, 0.798, 0.119, 0.34, stone);
      show(c, col, 0, ht, 0, n + row, 0.16, 1.25);
    }
  }
  a.block(b, pivot - w * 0.328 * accent, y + 1.721, 0, 0.041, 2.398, d, satin);
  const len = w * 0.597;
  const clothes = n === 1 || n === 2 || n === 4;
  const count = clothes ? 1 : back ? 3 : 4;
  if(clothes) {
    const mid=y+1.639, archW=len*.465, archY=y+2.389, trimZ=.014;
    a.block(b,pivot,mid,.118,len,1.846,.041,ivory);
    for(const side of [-1,1]) {
      a.block(b,pivot+side*archW,mid,trimZ,.026,1.50,.039,satin);
      a.block(b,pivot+side*(archW-.041),mid,trimZ-.021,.014,1.50,.027,creamLight);
    }
    arc(a,b,pivot,archY,trimZ,archW,.413,.025,satin,24);
    arc(a,b,pivot,archY,trimZ-.010,archW-.041,.372,.011,creamLight,24);
    const rail=y+2.13;
    a.tube(locate(b,pivot-len*.428,rail,-.072),locate(b,pivot+len*.428,rail,-.072),.016,satin,8);
    for(let j=0;j<4;j++){
      const idx=(n+2*j)%garmentColors.length,u=pivot+(j-1.5)*len*.224;
      c.put(`ANNA COQUELLE tailored look ${idx}`,a=>coquelleLook(a,idx),b,u,rail,-.073,.91,1,1,(j-1.5)*.30);
    }
  }
  for (let row = 0; row < count; row++) {
    const ht = y + 0.523 + row * (2.367 / count);
    a.block(b, pivot, ht - 0.023, -0.104, len, 0.046, 0.405, back ? ivory : stone);
    a.block(b, pivot, ht - 0.054, -0.241, len - 0.074, 0.013, 0.026, warm);
    const pieces = 3 + ((n + row) % 2);
    for (let j = 0; j < pieces; j++) {
      const x = ((j - (pieces - 1) * 0.5) * len) / pieces;
      const index = 3 * n + 2 * row + (j % 3) + 2;
      show(c, b, pivot + x, ht, -0.111, index, 0.19 * Math.sin(j * 7 + n), index % 4 === 2 ? 1.09 : 0.95);
    }
  }
}
function annWindow(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, number: n, depth: d } = i;
  const w = b.width,
    k = n === 6 ? -1 : 1;
  a.block(b, 0, y + 0.237, 0, w, 0.445, d, mortar);
  a.block(b, 0, y + 0.082, 0, w + 0.008, 0.087, d, satin);
  a.block(b, 0, y + 0.467, 0, w, 0.041, d, milk);
  a.block(b, 0, y + 0.496, 0, w, 0.037, d, stone);
  // A pair of rounded display stages, with a cut-out red arch behind.
  const x = k * 0.258;
  for (const sign of [-1, 1]) a.block(b, x + sign * 0.586, y + 1.143, 0.225, 0.067, 1.276, 0.083, merlot);
  arc(a, b, x, y + 1.781, 0.225, 0.586, 0.586, 0.044, merlot, 20);
  arc(a, b, x, y + 1.781, 0.224, 0.519, 0.519, 0.012, satin, 20);
  for (const [u, ht, r, id] of [
    [x, 0.628, 0.309, n === 6 ? 5 : 0],
    [-k * 0.466, 0.302, 0.241, n === 6 ? 4 : 2],
  ]) {
    form(
      a,
      b,
      u,
      y + 0.515,
      -0.073,
      [
        [0, r, 0.219],
        [ht - 0.013, r, 0.219],
        [ht, r - 0.018, 0.202],
      ],
      n === 6 ? merlot : olive,
      16,
      0.85,
    );
    form(
      a,
      b,
      u,
      y + 0.515 + ht,
      -0.073,
      [
        [0, r + 0.008, 0.229],
        [0.028, r + 0.008, 0.229],
      ],
      satin,
      16,
      0.85,
    );
    show(c, b, u, y + 0.544 + ht, -0.093, id, k * 0.277, 1.03);
  }
  print.suppliedSign(annaUnit,a,b,0,y+.274,-d/2-.004,.192);
  a.block(b, x, y + 1.904, 0.182, 0.746, 0.21, 0.045, merlot);
  print.suppliedSign(annaUnit,a,b,x,y+1.904,.156,.204);
  for (const side of [-1, 1]) spot(a, b, side * 0.44, c.soffit - 0.126, 0.076, -0.078, merlot);
}

export function leather(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, number: n, depth: d, kind } = i;
  if (kind === 'wall') return leatherWall(c, i);
  if (kind === 'cash') {
    counter(a, b, y, d, rose, stone, satin, 1.009, 0);
    terminal(a, b, 0.404, y + 1.009, 0);
    const face=-d*.5+.018,w=b.width;
    a.block(b,0,y+.434,face,w-.134,.528,.026,fluting);
    for(let j=-6;j<=6;j++){
      const u=j*w*.070;
      a.block(b,u,y+.434,face-.014,.028,.513,.019,rose);
    }
    a.block(b,0,y+.541,face-.020,1.146,.366,.032,cocoa);
    print.suppliedSign(annaUnit,a,b,0,y+.541,face-.039,.342);
    for (let j = 0; j < 3; j++)
      a.block(b, -0.594, y + 1.045 + 0.075 * j, 0.013, 0.478, 0.07, 0.31, j % 2 ? merlot : stone);
    return;
  }
  if (n === 6 || n === 7) return annWindow(c, i);
  const low = n === 11;
  const height = low ? 0.633 : 0.779;
  const w = b.width;
  a.block(b, 0, y + 0.073, 0, w - 0.147, 0.128, d - 0.149, ink);
  a.block(b, 0, y + (height + 0.084) * 0.5, 0, w - 0.038, height - 0.131, d - 0.058, n === 8 ? merlot : timber);
  a.block(b, 0, y + height - 0.039, 0, w, 0.059, d, satin);
  a.block(b, 0, y + height, 0, w + 0.008, 0.033, d + 0.008, stone);
  const h = y + height + 0.017;
  for (const k of [-1, 1]) {
    const side = rotated(b, 0, 0, w, k === 1 ? Math.PI : 0);
    const tray = rotated(side, 0.453, -0.233, 0.827, k * 0.172);
    a.block(tray, 0, h + 0.017, 0, 0.826, 0.034, 0.367, nubuck);
    show(c, tray, 0.176, h + 0.034, 0, n + (k === 1 ? 1 : 4), 0.14, 0.96);
    show(c, tray, -0.216, h + 0.034, 0, n + (k === 1 ? 3 : 2), -0.176, 0.824);
    const ht = low ? 0.323 : k === 1 ? 0.167 : 0.248;
    form(
      a,
      side,
      -0.458,
      h,
      -0.237,
      [
        [0, 0.296, 0.211],
        [ht, 0.296, 0.211],
      ],
      n === 10 ? olive : merlot,
      14,
      0.673,
    );
    show(c, side, -0.458, h + ht, -0.244, n + (k === 1 ? 7 : 5), -0.23, 1.051);
    a.block(side,-.715,h+.051,-.438,.261,.102,.031,cocoa);
    print.suppliedSign(annaUnit,a,side,-.715,h+.056,-.456,.076);
  }
}
