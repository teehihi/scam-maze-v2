import * as T from 'three';
import { Finish, paint, type Atelier, type RectUV } from './atelier';
import type { Bay } from './geometry';

/** Original print artwork for the B1 and L2 light boxes. One atlas is
 * acquired by resident galleries only, independently of the label sheet. */
const titles = ['MẮT', 'LỤA', 'ANN', 'MÀU', 'BỘT', 'MÁT', 'MÚI', 'DÁNG', 'SEN', 'KẺ', 'NẮNG', 'ĐÊM'] as const;
export type Plate = (typeof titles)[number];
const size = 1024,
  w = 256,
  h = 340;
export function cover(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  width: number,
  height: number,
  title: Plate,
  inside = false,
) {
  const i = titles.indexOf(title),
    x = (i % 4) * w,
    t = Math.floor(i / 4) * h;
  const uv: RectUV = [(x + 2) / size, 1 - (t + h - 2) / size, (x + w - 2) / size, 1 - (t + 2) / size];
  a.face(b, u, y, v, width, height, paint(0xfffbf5, Finish.insert, 0.37, 0.02, 0.62), uv, inside);
}

function illustrate(c: CanvasRenderingContext2D) {
  const cream = '#fff2dd',
    charcoal = '#231b21',
    gold = '#deaf67';
  type Ink = string | CanvasGradient;
  function gradient(x: number, y: number, X: number, Y: number, ...stops: string[]) {
    const g = c.createLinearGradient(x, y, X, Y);
    stops.forEach((ink, i) => g.addColorStop(i / (stops.length - 1), ink));
    return g;
  }
  function rectangle(x: number, y: number, b: number, d: number, ink: Ink) {
    c.fillStyle = ink;
    c.fillRect(x, y, b, d);
  }
  function arc(x: number, y: number, r: number, s: number, ink: Ink, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, r, s, angle, 0, 2 * Math.PI);
    c.fillStyle = ink;
    c.fill();
  }
  function stroke(ink: Ink, width: number) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  }
  function line(x: number, y: number, X: number, Y: number, ink: Ink, width: number) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    stroke(ink, width);
  }
  function path(ink: Ink, ...points: number[][]) {
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    for (const p of points.slice(1)) {
      if (p.length === 2) c.lineTo(p[0], p[1]);
      else if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    }
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  }
  function type(value: string, x: number, y: number, px: number, ink: Ink, face = 'Georgia, serif') {
    c.font = px + 'px ' + face;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    c.fillText(value, x, y, 225);
  }
  const burnished = gradient(-76, 25, 79, -16, '#562f20', gold, '#ffffdc', '#98632b', '#fbd574', '#713d29');
  function frames(x: number, y: number, scale: number, angle: number, round: boolean) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    for (const k of [-1, 1]) {
      c.save();
      c.scale(k, 1);
      const lens = gradient(30, -28, 48, 39, '#130f1f', '#26343b', '#5b5750', '#ca825a');
      if (round) arc(41, 0, 34, 33, lens);
      else path(lens, [6, -13], [18, -27, 62, -26, 80, -22], [75, 15, 63, 32, 34, 25], [14, 23, 9, 7, 6, -13]);
      stroke(round ? burnished : '#29161a', round ? 3.8 : 6);
      c.save();
      c.clip();
      path('#ffffff32', [58, -36], [84, -36], [28, 42], [20, 41]);
      path('#fff0df24', [50, -36], [53, -36], [16, 32], [11, 32]);
      c.restore();
      line(72, -13, 86, -15, '#46261d', 7);
      arc(79, -15, 2, 1.5, cream);
      c.restore();
    }
    c.beginPath();
    c.moveTo(-8, -9);
    c.quadraticCurveTo(-1, -16, 8, -9);
    stroke(round ? burnished : charcoal, 4);
    c.restore();
  }
  function face(specs: boolean, high: boolean, wrap: string, lip: string) {
    const hair = gradient(42, 0, 212, 145, '#2d1718', '#4b261f', '#151018', '#201115');
    const skin = gradient(57, 0, 203, 20, '#914933', '#da865c', '#ffd3a8', '#f8ab7d', '#c4644c');
    c.save();
    c.translate(high ? 130 : 116, high ? 169 : 134);
    c.rotate(high ? -0.19 : 0.15);
    if (high) c.scale(1.27, 1.27);
    c.translate(-128, -145);
    arc(112, 171, 90, 131, hair, -0.18);
    path(hair, [139, 41], [29, 29, 56, 175, 4, 236], [54, 242, 112, 230, 147, 214], [166, 180]);
    path(
      gradient(102, 196, 130, 272, '#762c25', '#e09263', '#f6af7f'),
      [92, 153],
      [155, 167],
      [149, 236, 177, 251],
      [233, 267],
      [66, 286],
      [34, 262],
      [105, 247, 92, 153],
    );
    path(
      skin,
      [70, 120],
      [70, 35, 180, 27, 193, 103],
      [202, 146, 194, 174, 166, 201],
      [151, 217, 128, 198],
      [98, 179, 77, 154, 70, 120],
    );
    arc(81, 146, 12, 21, '#b96142', -0.43);
    path(
      hair,
      [81, 151],
      [73, 125],
      [58, 99, 67, 31, 131, 35],
      [194, 31, 203, 69, 195, 123],
      [183, 75, 161, 78, 150, 64],
      [147, 98, 89, 98, 81, 151],
    );
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(149 - j * 4, 52);
      c.bezierCurveTo(158 - j * 9, 117, 43 + j * 8, 71, 58 - j * 3, 188);
      stroke('#c473482f', 1.7);
    }
    for (const k of [-1, 1]) {
      const x = 149 + k * 25;
      path('#532521', [x - 17, 121], [x - 4, 108, x + 13, 118], [x + 17, 120], [x + 1, 117, x - 16, 123]);
      path('#f8dec5', [x - 13, 133], [x - 2, 122, x + 12, 131], [x + 2, 137, x - 13, 133]);
      arc(x + 2, 131, 4.5, 4.2, '#351b16');
      arc(x + 4, 130, 1, 1, cream);
      c.beginPath();
      c.moveTo(x - 13, 132);
      c.quadraticCurveTo(x - 3, 122, x + 16, 130);
      stroke('#472221', 2.2);
      arc(x, 148, 16, 10, '#d933442b', -0.2);
    }
    path('#b3594166', [153, 132], [152, 147, 160, 155], [144, 158], [153, 155]);
    path(lip, [134, 172], [149, 165, 153, 169], [158, 166, 171, 171], [165, 182, 150, 182, 134, 172]);
    line(142, 172, 166, 171, '#4e161d', 0.85);
    line(147, 177, 155, 177, '#ffd7bd', 1.3);
    arc(82, 167, 6, 6, gold);
    arc(83, 169, 3, 3, cream);
    arc(82, 182, 5, 10, cream);
    if (specs) frames(148, 130, 0.745, -0.05, !high);
    path(
      wrap,
      [-48, 345],
      [19, 251, 70, 235],
      [90, 260, 137, 268],
      [170, 248],
      [243, 241, 309, 359],
      [282, 407],
      [-71, 423],
    );
    path('#0003', [65, 231], [138, 271], [177, 248], [131, 320], [38, 259]);
    path('#fff4', [64, 233], [116, 271], [76, 261], [85, 275], [44, 254]);
    c.restore();
  }
  function handbag() {
    c.save();
    c.translate(130, 183);
    c.rotate(0.19);
    arc(12, 73, 103, 16, '#2e101e4d');
    const ox = gradient(-80, 0, 80, 12, '#431517', '#9a3635', '#6a2024', '#ab4a40', '#41171b');
    c.beginPath();
    c.ellipse(-1, -36, 47, 69, 0, 0, Math.PI * 2);
    stroke(ox, 11);
    stroke('#de8976', 1.7);
    path(ox, [-84, 70], [-76, -52], [71, -52], [87, 69], [0, 77, -84, 70]);
    stroke('#3f1417', 3);
    c.save();
    c.clip();
    for (let j = -11; j <= 11; j++)
      for (const sign of [-1, 1]) line(j * 20, -65, j * 20 + sign * 115, 75, '#efbd9757', 1.7);
    c.restore();
    path(ox, [-76, -52], [70, -52], [67, -14], [-2, 15, -72, -13]);
    stroke('#41171b', 3);
    for (const k of [-1, 1]) rectangle(k * 44 - 4, -58, 8, 12, burnished);
    rectangle(-18, -18, 36, 24, burnished);
    rectangle(-9, -11, 18, 9, charcoal);
    rectangle(-7, -9, 14, 5, burnished);
    c.restore();
  }
  function timepiece() {
    c.save();
    c.translate(123, 175);
    c.rotate(0.33);
    for (let k = -16; k <= 16; k++) {
      rectangle(-34, k * 15, 68, 14, burnished);
      rectangle(-17, k * 15 - 3, 34, 15, gradient(-16, 0, 15, 1, '#574238', cream, '#dec68c', cream, '#744e23'));
    }
    arc(2, 5, 96, 96, '#0008');
    rectangle(88, -8, 12, 16, burnished);
    arc(0, 0, 94, 94, burnished);
    arc(0, 0, 87, 87, '#5c4527');
    arc(0, 0, 84, 84, cream);
    arc(0, 0, 81, 81, gradient(-40, -70, 75, 20, '#315565', '#101521', '#162633'));
    for (let i = 0; i < 60; i++) {
      rectangle(-0.88, -78, 1.76, 5, cream);
      if (i % 5 === 0) rectangle(-2.2, -77, 4.4, 15, burnished);
      c.rotate(Math.PI / 30);
    }
    type('M Ú I', 0, -39, 13, cream);
    arc(0, 34, 18, 18, charcoal);
    stroke(gold, 0.9);
    for (let k = 0; k < 6; k++) line(-13, 27 + 3 * k, 13, 27 + 3 * k, '#b59e74', 0.6);
    line(0, 34, 6, 20, cream, 1.8);
    line(-5, 2, 53, -38, cream, 3);
    line(-36, -24, 0, 0, gold, 5);
    line(-15, 4, 67, -19, '#ff5a3a', 1.5);
    arc(0, 0, 4, 4, burnished);
    c.restore();
  }
  function cosmetics(index: number) {
    for (const [x, y, r] of [
      [90, 110, 70],
      [168, 230, 90],
      [246, 99, 21],
    ])
      arc(x, y, r, r, '#fff7dc39');
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(60 + j * 68, 168 + j * 14);
      c.rotate(0.25 - j * 0.11);
      const cream = index === 4;
      const jar = cream ? ['#c6815d', '#d49b79', '#fcc691'] : ['#477565', '#81a193', '#78d4c5'];
      const metal = gradient(-26, 0, 26, 1, '#71522b', '#f0d58c', '#fffbea', '#bc994f', '#4a3326', '#c79e5d');
      rectangle(-24, -50, 53, 144, '#11020133');
      rectangle(-26, -54, 52, 144, gradient(-26, 0, 26, 1, jar[j], '#fffbee', jar[j], jar[j], '#71332688'));
      rectangle(-26, -65, 52, 13, metal);
      rectangle(-23, -95, 46, 33, cream ? charcoal : metal);
      rectangle(-18, 6, 35, 44, '#ffefd9');
      type(titles[index], 0, 21, 12, charcoal);
      line(-10, 31, 10, 31, charcoal, 0.9);
      c.restore();
    }
  }
  function shoe() {
    c.save();
    c.rotate(-0.34);
    c.translate(71, 216);
    arc(-4, 26, 101, 11, '#34151860');
    path('#edd7b8', [-101, 22], [-97, -8], [82, -16], [104, -11, 106, 20], [36, 31, -101, 22]);
    path(
      '#873326',
      [-98, 2],
      [-97, -66],
      [-79, -70],
      [-67, -26, -10, -79],
      [39, -30, 80, -22],
      [98, -12, 98, -2],
      [5, 13, -98, 2],
    );
    path('#ca4931', [-98, 0], [-88, -55], [-59, -28], [-22, -26], [-48, -12], [-36, -2]);
    path('#ffc765', [-54, -20], [-21, -54], [53, -12], [-26, -30]);
    for (let i = 0; i < 5; i++) line(-6 + 8 * i, -67 + 6 * i, -21 + 7 * i, -52 + 5 * i, cream, 4.2);
    for (let i = -8; i <= 8; i++) rectangle(i * 11, 14, 2, 10, charcoal);
    c.restore();
  }
  const themes = [
    ['#25181d', '#ee9e52'],
    ['#d49c7e', '#f3c860'],
    ['#fee3ba', '#99624c'],
    ['#fff4dc', '#ae3f42'],
    ['#edccaa', '#ac614a'],
    ['#15424c', '#79ae99'],
    ['#0e111c', '#163b57'],
    ['#a22423', '#e8a146'],
    ['#67806b', '#afaf64'],
    ['#e5883d', '#5a171d'],
    ['#ffe586', '#e55a26'],
    ['#352739', '#823b41'],
  ];
  titles.forEach((title, i) => {
    const [dark, bright] = themes[i];
    c.save();
    c.translate((i % 4) * w, Math.floor(i / 4) * h);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    rectangle(0, 0, w, h, gradient(0, 0, w, h, dark, bright));
    arc(175, 128, 132, 132, '#fff7cb44');
    if (i === 0 || i === 3 || i === 8 || i === 7)
      face(
        !i,
        i === 3 || i === 0,
        [charcoal, '', '', '#791d38', '', '', '', '#c62922', '#113833'][i],
        i === 3 ? '#c61637' : '#a2392c',
      );
    else if (i === 2) handbag();
    else if (i === 4 || i === 5) cosmetics(i);
    else if (i === 6) timepiece();
    else if (i === 9) shoe();
    else {
      for (let k = 0; k < 3; k++) frames(127, 89 + 81 * k, 1.18 - k * 0.08, 0.27 - 0.21 * k, k % 2 === 1);
    }
    rectangle(0, 249, 256, 92, gradient(0, 249, 0, 337, '#130d1600', '#140a14b9'));
    type(
      title.split('').join(' '),
      128,
      286,
      34,
      cream,
      i === 0 || i === 7 ? 'Arial, sans-serif' : 'Georgia, serif',
    );
    type('S À I   G Ò N     /     0' + (i + 1), 128, 314, 10, cream, 'Arial, sans-serif');
    c.restore();
  });
}

/** Multiple floors can be in memory on a vertical trip. Keep a single
 * upload until the last participating storey has been retired. */
export function campaignLibrary(
  draw: (context: CanvasRenderingContext2D, invalidate: () => void) => void | (() => void) = illustrate,
  label = 'Saigon Centre • gallery light boxes',
) {
  const sampler: { value: T.CanvasTexture | null } = { value: null };
  let users = 0;
  let releaseArt: void | (() => void);
  function acquire() {
    if (!sampler.value) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const map = new T.CanvasTexture(canvas);
      releaseArt = draw(canvas.getContext('2d')!, () => {
        if (sampler.value === map) map.needsUpdate = true;
      });
      map.name = label;
      map.anisotropy = 4;
      sampler.value = map;
    }
    users++;
    let retired = false;
    return () => {
      if (retired) return;
      retired = true;
      if (!--users) dispose();
    };
  }
  function dispose() {
    if (sampler.value) {
      releaseArt?.();
      releaseArt = undefined;
      sampler.value.dispose();
      const canvas = sampler.value.image as HTMLCanvasElement;
      canvas.width = canvas.height = 1;
      sampler.value = null;
    }
  }
  return { sampler, acquire, dispose };
}
