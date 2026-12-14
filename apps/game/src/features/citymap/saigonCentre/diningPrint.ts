import { Finish, paint, type Atelier, type RectUV } from './atelier';
import type { Bay } from './geometry';
import type { Use } from './programme';

// Each portrait includes a separate square crop for counter cards. Keep the
// original artwork with the L5 detail floor and out of the distant ribbons.
const cards = [
  ['Cá theo mùa', '#122337', '#f7bc74', 'Cá hồi áp chảo', '148', 'Cơm cuộn bơ', '89', 'Cá ngừ đỏ', '126'],
  ['Mì kéo tay', '#983624', '#ffd995', 'Mì bò sa tế', '95', 'Mì gà nấm', '82', 'Hoành thánh', '68'],
  ['Bếp than', '#402220', '#ffb958', 'Gà nướng sả', '112', 'Sườn mật ong', '145', 'Bắp nướng', '48'],
  ['Lẩu hai vị', '#184036', '#f3cd80', 'Lẩu nấm', '208', 'Lẩu chua cay', '248', 'Rau theo mùa', '58'],
  ['Trà trái cây', '#124b47', '#ffd05d', 'Trà đào cam sả', '55', 'Ô long quýt', '52', 'Trà vải nhài', '49'],
  ['Cà phê', '#42302c', '#edbc80', 'Phin sữa đá', '49', 'Bạc xỉu', '46', 'Cà phê muối', '59'],
  ['Kem tươi', '#68354e', '#ffbfaa', 'Dâu Đà Lạt', '54', 'Dừa non', '48', 'Xoài cát', '52'],
  ['Bánh thơm', '#733e32', '#ffc787', 'Bánh sừng bò', '58', 'Bánh bơ hạt', '62', 'Bánh cam', '48'],
] as const;
export function cardId(use: Use) {
  switch (use) {
    case 'sushi':
      return 0;
    case 'noodles':
      return 1;
    case 'grill':
      return 2;
    case 'tea':
      return 4;
    case 'cafe':
      return 5;
    case 'dessert':
      return 6;
    case 'bakery':
      return 7;
    default:
      return 3;
  }
}
export function menuCard(
  a: Atelier,
  b: Bay,
  x: number,
  y: number,
  v: number,
  w: number,
  h: number,
  use: Use,
  flip = false,
  crop = false,
) {
  const i = cardId(use),
    u = (i % 4) * 256,
    z = 512 * Math.floor(i / 4);
  const uv: RectUV = [
    (u + 3) / 1024,
    1 - (z + (crop ? 329 : 509)) / 1024,
    (u + 253) / 1024,
    1 - (z + (crop ? 79 : 3)) / 1024,
  ];
  a.face(b, x, y, v, w, h, paint(0xfffcf8, Finish.insert, 0.31, 0.02, crop ? 0.45 : 0.86), uv, flip);
}
export function printDining(c: CanvasRenderingContext2D) {
  type Ink = string | CanvasGradient;
  const fill = (ink: Ink, x: number, y: number, w: number, h: number) => {
    c.fillStyle = ink;
    c.fillRect(x, y, w, h);
  };
  const dot = (x: number, y: number, rx: number, ry: number, ink: Ink, a = 0) => {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    c.fill();
  };
  const stroke = (ink: string, w: number, x: number, y: number, u: number, v: number) => {
    c.lineWidth = w;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  const gradient = (x: number, y: number, w: number, h: number, ...inks: string[]) => {
    const g = c.createLinearGradient(x, y, w, h);
    inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
    return g;
  };
  const text = (
    words: string,
    x: number,
    y: number,
    px: number,
    max: number,
    ink: string,
    align: CanvasTextAlign = 'center',
    classic = false,
  ) => {
    c.textAlign = align;
    c.font = 'bold ' + px + 'px ' + (classic ? 'Georgia, serif' : 'Arial, sans-serif');
    c.fillStyle = ink;
    c.fillText(words, x, y, max);
  };
  const cream = '#fff2d7',
    ink = '#231116',
    salmon = '#ee6b46';
  const sprig = (x: number, y: number) => {
    for (let n = 0; n < 6; n++) {
      const a = n * 1.63;
      dot(x + 10 * Math.cos(a), y + 10 * Math.sin(a), 17, 6, n % 2 ? '#50823c' : '#86a43b', a);
    }
  };
  function plate(i: number) {
    dot(7, 11, 107, 101, '#0e0e168c');
    dot(0, 0, 105, 105, gradient(-70, -70, 56, 79, cream, '#cabaa2', '#91857c'));
    dot(0, 0, 100, 100, '#f3e9d0');
    dot(0, 0, 92, 92, i === 0 ? '#263b46' : i === 3 ? '#633829' : '#d2b688');
    if (i === 1 || i === 3) {
      const soup = gradient(0, -80, 0, 87, '#ad4b25', '#ecae5b', '#a14615');
      dot(0, 0, 86, 86, soup);
      for (let k = 0; k < 15; k++) {
        c.lineWidth = 2;
        c.strokeStyle = k % 3 ? '#ffdc95' : '#d98938';
        c.beginPath();
        c.arc(-8 + 6 * Math.cos(k), 6 * Math.sin(k), 18 + 3.8 * k, 0.28 * k, Math.PI * 1.8 + 0.28 * k);
        c.stroke();
      }
      if (i === 3) {
        c.beginPath();
        c.arc(0, 0, 86, 0, Math.PI);
        c.fillStyle = '#da4c22';
        c.fill();
        stroke('#ffe3ba', 4, -87, 0, 87, 0);
      }
      for (let k = 0; k < 5; k++) {
        const x = -39 + 13 * k,
          y = -51 + 2.2 * k * k;
        dot(x, y, 25, 13, '#783a25', -0.43);
        dot(x, y - 3, 23, 11, '#cb744a', -0.43);
        stroke('#f3bb8d', 2, x - 13, y + 2, x + 15, y - 9);
      }
      for (const sign of [-1, 1]) {
        dot(45, sign * 22, 19, 23, cream, 0.37);
        dot(44, sign * 22, 13, 13, '#f68b20');
      }
      sprig(-30, 39);
      for (let j = 0; j < 35; j++) {
        const a = j * 2.41,
          r = 12 + ((j * 73) % 58);
        dot(r * Math.sin(a), r * Math.cos(a), 3, 2, j % 2 ? '#86b544' : '#448145', a);
      }
      stroke('#362316', 5, 64, -103, 98, 64);
      stroke('#694027', 4, 53, -101, 91, 64);
    } else if (i === 0) {
      sprig(27, -54);
      for (let k = -1; k <= 1; k++) {
        c.save();
        c.translate(k * 46, -18 + k * 7);
        c.rotate(0.37);
        dot(1, 6, 19, 37, cream);
        dot(0, -1, 22, 38, k === 0 ? '#b43127' : salmon);
        for (let n = -2; n <= 2; n++) stroke('#ffd09f', 3, -15, n * 10 + 5, 15, n * 10 - 6);
        c.restore();
        dot(k * 40, 43 - k * k * 7, 19, 19, '#121f20');
        dot(k * 40, 43 - k * k * 7, 16, 16, cream);
        dot(k * 40 + 3, 43 - k * k * 7, 9, 8, salmon);
        dot(k * 40 - 6, 39 - k * k * 7, 5, 7, '#88a951');
      }
    } else {
      dot(-19, 13, 59, 54, '#ead0a5');
      for (let k = -2; k <= 2; k++) {
        c.save();
        c.translate(k * 7, k * 24);
        c.rotate(-0.3);
        const brown = i === 7 ? '#ce7b34' : '#7a291a';
        dot(0, 0, 56 - 4 * Math.abs(k), 17, brown);
        dot(0, -4, 52 - 4 * Math.abs(k), 14, gradient(0, -16, 0, 4, '#ffcf79', i === 7 ? '#f08c28' : '#b34321'));
        for (let j = -2; j <= 2; j++) stroke(i === 7 ? '#ffe6a1' : '#61251a', 3, j * 15 - 5, -13, j * 15 + 3, 5);
        c.restore();
      }
      if (i !== 7) sprig(43, -45);
    }
  }
  function beverage(i: number) {
    dot(5, 84, 81, 16, '#0a16185e');
    if (i === 6) {
      fill(cream, -5, 32, 10, 56);
      dot(0, 89, 38, 6, cream);
      dot(0, 21, 72, 38, '#f3dacd');
      for (const [n, color] of ['#ed8373', '#f9d478', '#fcf1ca'].entries()) {
        const x = n === 2 ? 0 : n === 1 ? 33 : -33,
          y = n === 2 ? -50 : -5;
        dot(x, y, 38, 38, gradient(x - 18, y - 24, x + 16, y + 36, '#fff8dd', color, '#b35d49'));
      }
      dot(-13, -87, 13, 13, '#c53031');
      sprig(22, -82);
      return;
    }
    stroke('#f1ece3', 7, 24, -44, 57, -112);
    const band = i === 4 ? ['#f69c2d', '#ffdc63', '#805e1a'] : ['#392119', '#965939', '#f0d08e'];
    const g = gradient(0, -65, 0, 85, ...band);
    c.beginPath();
    c.moveTo(-64, -65);
    c.lineTo(64, -65);
    c.lineTo(49, 83);
    c.lineTo(-49, 83);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    dot(0, 82, 49, 9, band[2]);
    dot(0, -65, 64, 16, cream);
    dot(0, -65, 58, 12, band[0]);
    for (let n = 0; n < 8; n++) {
      c.save();
      c.translate(Math.cos(n * 7) * 38, -59 + n * 5);
      c.rotate(n * 0.71);
      fill('#fff8db83', -12, -12, 22, 22);
      c.restore();
    }
    if (i === 4)
      for (const s of [-1, 1]) {
        const x = s * 30,
          y = s * 39 + 6;
        dot(x, y, 31, 31, '#fff7b1');
        dot(x, y, 28, 28, '#ff9228');
        for (let n = 0; n < 10; n++)
          stroke('#ffde75', 1.6, x, y, x + 28 * Math.cos(n * 0.628), y + 28 * Math.sin(n * 0.628));
      }
    stroke('#ffffff8a', 5, -58, -55, -44, 71);
    stroke('#ffffff4f', 2, 51, -48, 40, 74);
    if (i === 4) sprig(-24, -81);
  }
  cards.forEach(([title, base, accent, ...items], i) => {
    c.save();
    c.translate((i % 4) * 256, Math.floor(i / 4) * 512);
    c.beginPath();
    c.rect(0, 0, 256, 512);
    c.clip();
    fill(gradient(0, 0, 180, 445, base, base, ink), 0, 0, 256, 512);
    for (let j = -4; j < 13; j++) stroke('#fee2ad0f', 1, 0, 38 * j, 256, 38 * j + 97);
    text('BẾP    /    TẦNG   05', 128, 30, 13, 222, accent);
    text(title, 128, 69, 35, 221, cream, 'center', true);
    c.save();
    c.translate(128, 202);
    c.rotate(i === 4 ? -0.13 : -0.09);
    if (i >= 4 && i < 7) beverage(i);
    else plate(i);
    c.restore();
    stroke(accent, 2, 17, 330, 239, 330);
    for (let row = 0; row < 3; row++) {
      const y = 364 + row * 40;
      text(items[2 * row], 19, y, 18, 161, cream, 'left');
      text(items[2 * row + 1], 236, y, 19, 48, accent, 'right');
      stroke('#fff5df41', 1, 17, y + 11, 239, y + 11);
    }
    text('Đơn vị   /   nghìn đồng', 128, 488, 13, 205, cream);
    c.restore();
  });
}
