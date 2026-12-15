import { Finish, paint, type Atelier, type RectUV } from './atelier';
import type { Bay } from './geometry';
import { random } from './forms';
import phucLuoiArt from './art/phuc-luoi-v3.png';

// An original L4 print run. Each physical volume uses a cropped jacket.
// The space below is reserved for the aligned spines on the long shelves.
const jackets = [
  ['Tháng tư', 'trên mái', '#0f3847', '#f7c879', '#f9e9c6'],
  ['MỘT ĐƯỜNG', 'MƯA', '#a23e30', '#f1c265', '#fdefdc'],
  ['Bến cũ', 'chờ tôi', '#f3d999', '#2d7678', '#2b2a2c'],
  ['HƠI THỞ', 'CỦA GIÓ', '#274c39', '#97b857', '#f6f0d3'],
  ['Giữa hai', 'mùa hoa', '#ecb3b2', '#b94c50', '#583951'],
  ['Chợ nhỏ', 'sáng nay', '#f7daac', '#bc411f', '#642721'],
  ['GIỜ', 'TAN CA', '#102a54', '#bc8054', '#b8eeeb'],
  ['TẬP', 'GẤP GIẤY', '#a73a50', '#ffd3bb', '#fff0ca'],
  ['Đường', 'tới biển', '#6cb7d2', '#165f77', '#faf4cd'],
  ['Vị nắng', 'ban mai', '#21403b', '#f4b766', '#f2ebd5'],
  ['MÙA', 'TRĂNG NON', '#452b50', '#f6aa56', '#f8dfae'],
  ['Ở cuối', 'con hẻm', '#eee3cc', '#985b47', '#173236'],
  ['BÌNH', 'YÊN', '#50817b', '#f7d373', '#f9efdc'],
  ['Nhật ký', 'của Gấu', '#f19341', '#89342a', '#4c1f2f'],
  ['Bên ô', 'cửa hẹp', '#171b29', '#8c91c0', '#ccd7ed'],
  ['BẾN SÔNG', 'NGÀY HẠ', '#afd6b6', '#167377', '#183343'],
  ['NGỌN ĐÈN', 'TRONG ĐÊM', '#5c2730', '#d29a6c', '#f5e2c3'],
  ['Nơi mầm', 'xanh lớn', '#f2e5b9', '#61943b', '#1c4642'],
  ['SÁU GIỜ', 'SÁNG', '#63462e', '#ffba56', '#f6f2cf'],
  ['Mây bông', 'chơi trốn', '#8b9dc3', '#f1a7a1', '#182853'],
  ['KHI HẠ', 'VỀ', '#f0ba5d', '#ae352b', '#2b3949'],
  ['Mình cùng', 'ra khơi', '#1c4261', '#54b2ab', '#eaf8ef'],
  ['Thư gửi', 'ngày sau', '#cfddd1', '#267569', '#123638'],
  ['THÀNH PHỐ', 'TRÊN CAO', '#283143', '#cb6c58', '#fef3c8'],
] as const;
const paper = paint(0xfffdf6, Finish.insert, 0.62, 0.01, 0.042);
const menu = paint(0xfffaf1, Finish.insert, 0.38, 0.02, 0.79);
const uv = (x: number, y: number, w: number, h: number): RectUV => [
  (x + 1.5) / 1024,
  1 - (y + h - 1.5) / 1024,
  (x + w - 1.5) / 1024,
  1 - (y + 1.5) / 1024,
];
export const jacket = (n: number) => uv((n % 6) * 128, Math.floor(n / 6) * 188, 128, 188);
export const volumes = (n: number) => uv(0, 752 + n * 68, 752, 68);
// Sixteen runs of three to five adjacent spines per row. The atlas painter
// and the page blocks share both ends of each run, including the head margin.
const groupWidth = 752 / 16;
const margin = (n: number) => 3 + ((7 * n + Math.floor(n / 4)) % 12);
export function bindings(n: number) {
  const head = margin(n);
  const crop = uv((n % 16) * groupWidth, 752 + Math.floor(n / 16) * 68 + head, groupWidth, 68 - head);
  return { crop, height: (68 - head) * 0.0038 };
}
export const botanical = (n: number) => uv(752 + n * 136, 752, 136, 272);
export const drinkCard = (n: number) => uv(768, n * 188, 256, 188);
// The 3D sleeve reuses the first illustrated cup, including its text
// fallback while the approved badge is loading.
const labelX = 152, labelY = 79, labelW = 60, labelH = 39;
export const phucCupBadge = uv(768 + labelX, labelY, labelW, labelH);
export function folio(
  a: Atelier,
  b: Bay,
  u: number,
  h: number,
  v: number,
  w: number,
  d: number,
  crop: RectUV,
  inside = false,
  lit = false,
) {
  a.face(b, u, h, v, w, d, lit ? menu : paper, crop, inside);
}

export function printFolio(c: CanvasRenderingContext2D, invalidate: () => void = () => {}) {
  const r = random(733);
  const rect = (x: number, y: number, w: number, h: number, t: string) => {
    c.fillStyle = t;
    c.fillRect(x, y, w, h);
  };
  const ellipse = (x: number, y: number, w: number, h: number, t: string, turn = 0) => {
    c.beginPath();
    c.ellipse(x, y, w, h, turn, 0, Math.PI * 2);
    c.fillStyle = t;
    c.fill();
  };
  const print = (s: string, x: number, y: number, w: number, size: number, t: string, serif = false) => {
    c.fillStyle = t;
    c.font = (serif ? 'italic 600 ' : '700 ') + size + 'px ' + (serif ? 'Georgia,serif' : 'Arial,sans-serif');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y, w);
  };
  jackets.forEach(([top, bottom, paper, accent, ink], i) => {
    c.save();
    c.translate((i % 6) * 128, Math.floor(i / 6) * 188);
    c.beginPath();
    c.rect(0, 0, 128, 188);
    c.clip();
    const deep = c.createLinearGradient(0, 14, 54, 184);
    deep.addColorStop(0, paper);
    deep.addColorStop(0.74, paper);
    deep.addColorStop(1, accent);
    c.fillStyle = deep;
    c.fillRect(0, 0, 128, 188);
    if (i % 6 === 1 || i % 6 === 4) {
      for (let k = 0; k < 11; k++) {
        const side = k % 2 ? 1 : -1;
        const x = 64 + side * (32 + 22 * r());
        ellipse(x, 78 + 8 * k, 12, 30, k % 3 ? ink + '52' : accent, -side * r());
      }
      if (i === 13 || i === 19) {
        ellipse(40, 92, 12, 14, ink);
        ellipse(88, 92, 12, 14, ink);
        ellipse(64, 116, 37, 36, accent);
        ellipse(64, 128, 23, 17, paper);
        for (const x of [51, 77]) ellipse(x, 112, 4, 5, ink);
        ellipse(64, 123, 7, 5, ink);
      } else {
        for (let k = 0; k < 8; k++)
          ellipse(
            64 + 17 * Math.sin(k * 0.7854),
            112 + 16 * Math.cos(k * 0.7854),
            10,
            21,
            k % 2 ? accent : ink,
            -k * 0.7854,
          );
        ellipse(64, 112, 10, 10, paper);
      }
    } else if (i % 3 === 0) {
      ellipse(86, 91, 26, 26, accent);
      for (let j = 0; j < 4; j++) {
        const x = 15 + 30 * j,
          h = 24 + r() * 45;
        rect(x - 14, 154 - h, 26, h, j % 2 ? ink + 'd1' : accent);
        for (let k = 0; k < 4; k++)
          for (let p = 0; p < 3; p++) {
            rect(x - 10 + 7 * p, 161 - h + 11 * k, 3.9, 6, r() < 0.33 ? ink : paper + 'ac');
          }
      }
      rect(0, 154, 130, 4, ink);
    } else {
      ellipse(63, i % 2 ? 119 : 101, 37, 37, accent);
      for (let j = 0; j < 6; j++) {
        const x = (j % 2) * 83 + 26 * r();
        ellipse(
          x,
          132 + 6 * j,
          102,
          21,
          j % 3 === 0 ? paper : j % 3 === 1 ? ink + 'b2' : accent,
          (j % 2 ? 1 : -1) * 0.248,
        );
      }
      for (let j = 0; j < 5; j++) ellipse(34 + j * 7, 88 - j * 3, 4, 1.4, ink, j % 2 ? 0.52 : -0.46);
    }
    rect(0, 159, 128, 29, paper);
    c.strokeStyle = ink + '77';
    c.lineWidth = 0.75;
    c.strokeRect(7, 8, 114, 171);
    print(top, 64, 29, 106, 19, ink, i % 2 === 0);
    print(bottom, 64, 51, 108, 20, ink, i % 2 === 0);
    print('T R A N G   /   ' + (i + 1).toString().padStart(2, '0'), 64, 169, 101, 8, ink);
    c.restore();
  });
  // Shelf strips are used behind the separate tilted display books.
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(0, 752 + 68 * i);
    rect(0, 0, 752, 68, '#302321');
    for (let g = 0; g < 16; g++) {
      const y = margin(i * 16 + g);
      const n = 3 + Math.floor(r() * 3);
      let x = groupWidth * g;
      let titleId = Math.floor(r() * jackets.length);
      for (let j = 0; j < n; j++) {
        if (j && r() < 0.48) titleId = Math.floor(r() * jackets.length);
        const [title, , base, accent, ink] = jackets[titleId];
        const w = groupWidth * g + Math.round(((j + 1) * groupWidth) / n) - x;
        rect(x, y, w, 68 - y, base);
        rect(x, y, w, 2, accent);
        rect(x, 60, w, 1.6, accent);
        rect(x + 1, y, 1, 68 - y, '#ffffff40');
        rect(x + w - 1, y, 1, 68 - y, '#180d1988');
        c.save();
        c.translate(x + w * 0.5, 36);
        c.rotate(Math.PI / 2);
        print(title, 0, 0, 43, Math.min(w * 0.72, 9), ink);
        c.restore();
        x += w;
      }
    }
    c.restore();
  }
  // Two original botanical prints for the oak-lined lounge. Shared space
  // with the long spine strips avoids a separate texture and material.
  for (const k of [0, 1]) {
    c.save();
    c.translate(752 + 136 * k, 752);
    c.beginPath();
    c.rect(0, 0, 136, 272);
    c.clip();
    rect(0, 0, 136, 272, k === 0 ? '#f1c481' : '#ecdfa8');
    ellipse(k === 0 ? 96 : 41, 57, 47, 47, k === 0 ? '#e47c49' : '#edb255');
    for (let j = 0; j < 6; j++) {
      const hue = ['#25433b', '#677e47', '#a1ae4f', '#b4553c', '#748c70', '#143734'][(j + 2 * k) % 6];
      const x = 12 + 19 * j;
      c.save();
      c.translate(x, 289 - 22 * r());
      c.rotate((k === 0 ? -0.22 : 0.28) + (j % 2 ? -0.29 : 0.18) + r() * 0.25);
      const len = 101 + r() * 131,
        reach = 12 + r() * 29;
      const tilt = 17 + r() * 29;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-reach, -len * 0.34, -reach, -len * 0.83, tilt, -len);
      c.bezierCurveTo(reach + tilt * 0.41, -len * 0.56, reach, -len * 0.41, 0, 0);
      c.fillStyle = hue;
      c.fill();
      c.strokeStyle = '#f9dea097';
      c.lineWidth = 1.25;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-10, -len * 0.56, tilt, -len);
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  const flavours = [
    ['Trà sen', 'HỒNG TRÀ   /   HẠT SEN', '#ecbc76', '#144834', '#ffefd6'],
    ['Trà đào', 'ĐÀO TƯƠI   /   SẢ', '#ea8436', '#9e462a', '#fff0cc'],
    ['Bạc xỉu', 'CÀ PHÊ   /   SỮA', '#81452d', '#512e22', '#f4d3a1'],
    ['Trà xanh', 'TRÀ   /   KEM SỮA', '#82964e', '#273527', '#f1e8ce'],
  ];
  flavours.forEach(([name, note, tone, ink, cream], i) => {
    c.save();
    c.translate(768, 188 * i);
    c.beginPath();
    c.rect(0, 0, 256, 188);
    c.clip();
    rect(0, 0, 256, 188, cream);
    ellipse(231, 130, 114, 124, tone + '61');
    for (let j = 0; j < 8; j++) {
      ellipse(144 + 14 * j, 33 + Math.sin(j * 1.5) * 28, 15, 45, j % 2 ? '#38654c' : '#699458', 0.3 - j * 0.33);
      ellipse(34 + 31 * j, 184, 12, 41, j % 2 ? '#23523c' : '#749850', j * 0.41);
    }
    ellipse(183, 152, 59, 9, '#41241754');
    rect(147, 45, 69, 99, '#fef9ed');
    rect(150, 56, 63, 87, tone);
    ellipse(181.5, 143, 31.5, 7, tone);
    ellipse(181.5, 55, 32, 8, '#fff9ea');
    rect(labelX, labelY, labelW, labelH, '#184436');
    print('PHÚC', 182, 92, 48, 12, '#fff8e7', true);
    print('LƯỜI', 182, 106, 48, 12, '#fff8e7', true);
    print(name, 70, 72, 124, 30, ink, true);
    print(note, 70, 100, 120, 10, ink);
    print('P H Ú C   L Ư Ờ I', 70, 128, 119, 11, ink);
    c.restore();
  });
  // Use the same approved badge as the counter sign. Keep readable text
  // if the asset is not ready yet or if this atlas was retired meanwhile.
  if (typeof Image !== 'undefined') {
    const badge = new Image();
    badge.onload = () => {
      if (c.canvas.width !== 1024 || c.canvas.height !== 1024) return;
      for (let i = 0; i < flavours.length; i++) {
        const x = 768 + labelX, y = 188 * i + labelY;
        const w = labelW - 4, h = w * 632 / 1020;
        rect(x, y, labelW, labelH, '#184436');
        c.drawImage(badge, 66, 132, 1020, 632, x + 2, y + (labelH - h) / 2, w, h);
      }
      invalidate();
    };
    badge.src = phucLuoiArt;
    return () => { badge.onload = null; };
  }
}
