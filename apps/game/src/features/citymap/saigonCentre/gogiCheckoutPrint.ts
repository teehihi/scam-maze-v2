import { CanvasTexture } from 'three';
import type { RectUV } from './atelier';

// Separate local swatches keep the approved sign and the dining atlas intact.
const swatch = (x: number, y: number, w: number, h: number): RectUV =>
  [(x + 2) / 1024, 1 - (y + h - 2) / 512, (x + w - 2) / 1024, 1 - (y + 2) / 512];
export const tillPrint = {
  guest: swatch(0, 0, 448, 256), staff: swatch(456, 0, 448, 256),
  menu: swatch(0, 264, 428, 248), receipt: swatch(440, 264, 208, 224),
  reader: swatch(656, 264, 180, 131),
  key: (i: number, j: number) => swatch(848 + i*58, 265 + j*49, 54, 44),
};

export function checkoutPrint(food: HTMLCanvasElement) {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 512;
  const c = sheet.getContext('2d')!;
  const paper = '#faf4e8', navy = '#192c42', grey = '#bacad7', ink = '#392626', red = '#932c25';
  const fill = (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  function text(s: string, x: number, y: number, px: number, colour: string, right = false) {
    c.font = '600 ' + px + 'px Arial, sans-serif';
    c.textAlign = right ? 'right' : 'left';
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }
  const ticket = [['Dẻ sườn bò', '2', '298.000'], ['Cơm trộn', '1', '79.000'], ['Trà đào', '2', '98.000']];
  // The till, PIN pad and printed slip show one fictional order.
  fill(navy, 0, 0, 448, 256);
  fill('#334d69', 0, 0, 448, 55);
  text('BÀN 06', 20, 37, 26, paper);
  text('2 khách', 426, 36, 21, '#d5ebff', true);
  ticket.forEach(([item, count, price], i) => {
    const y = 88 + i * 41;
    text(item, 20, y, 21, paper);
    text('× ' + count, 264, y, 20, grey);
    text(price, 426, y, 21, paper, true);
  });
  fill('#7e94ac', 20, 190, 406, 2);
  text('Tạm tính', 20, 230, 22, grey);
  text('475.000 đ', 426, 232, 32, '#8ae4ce', true);
  fill('#cbd6dc', 456, 0, 448, 256);
  c.drawImage(sheet, 0, 0, 448, 256, 692, 0, 212, 121);
  text('KHU A', 470, 32, 19, navy);
  for (let i = 0; i < 12; i++) {
    const x = 468 + i % 3 * 72, y = 46 + Math.floor(i / 3) * 50;
    fill(i === 5 ? '#bf5835' : i % 3 ? '#456761' : '#446383', x, y, 65, 44);
    text('B' + String(i + 1).padStart(2, '0'), x + 14, y + 28, 18, paper);
  }
  fill('#f4f6f3', 695, 139, 94, 43);
  fill('#f4f6f3', 798, 139, 94, 43);
  text('In phiếu', 709, 166, 16, navy);
  text('Tách bàn', 810, 166, 16, navy);
  fill('#154443', 695, 198, 197, 46);
  text('Thanh toán', 740, 227, 19, paper);
  fill(navy, 656, 264, 180, 131);
  text('475.000 đ', 688, 307, 24, paper);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(731, 350, 9 + 8 * i, -.75, .75);
    c.strokeStyle = '#a0efe0';
    c.lineWidth = 4;
    c.stroke();
  }
  ['123','456','789','*0#','×←✓'].forEach((row, j) => {
    for (let i = 0; i < 3; i++) {
      const x = 848 + i*58, y = 265 + j*49;
      fill(j === 4 ? ['#c24935','#e7ac44','#318e61'][i] : '#858b94', x, y, 54, 44);
      fill('#ffffff4f', x, y + 2, 54, 3);
      c.font = 'bold 31px Arial, sans-serif';
      c.fillStyle = paper;
      c.textAlign = 'center';
      c.fillText(row[i], x + 27, y + 33);
    }
  });
  fill(paper, 440, 264, 208, 224);
  text('BÀN 06', 513, 294, 17, ink);
  ticket.forEach(([item, count, price], i) => {
    text(count + '   ' + item, 454, 328 + i * 26, 13, ink);
    text(price, 635, 328 + i * 26, 13, ink, true);
  });
  fill(ink, 454, 397, 181, 1);
  text('TẠM TÍNH', 454, 423, 14, ink);
  text('475.000', 635, 423, 14, ink, true);
  // Open menu. Reuse the branch's existing illustrated plate at print scale.
  fill(paper, 0, 264, 428, 248);
  fill('#261c20', 0, 264, 211, 248);
  text('THỊT NƯỚNG', 30, 308, 24, '#f9dbaf');
  c.drawImage(food, 562, 664, 454, 194, 4, 333, 204, 89);
  text('DẺ SƯỜN BÒ', 45, 465, 19, '#ffece4');
  fill(red, 230, 290, 168, 3);
  text('THỰC ĐƠN', 230, 324, 22, red);
  ['Dẻ sườn bò', 'Ba chỉ bò', 'Nạc vai bò', 'Sườn heo'].forEach((s, i) => {
    text(s, 230, 359 + i * 34, 16, ink);
    fill('#ceb899', 230, 368 + i * 34, 168, 1);
  });
  const map = new CanvasTexture(sheet);
  map.name = 'Saigon Centre • L5-11 checkout';
  map.anisotropy = 4;
  return map;
}
