import { type Atelier, Finish, paint, type RectUV } from './atelier';
import type { Bay } from './geometry';

const launch = paint(0xfffef8, Finish.insert, 0.27, 0.03, 0.72);
const print = paint(0xfaf7f2, Finish.insert, 0.68, 0, 0.13);

// Separate gutter on all four sides of each print. No imported photography:
// the window, trail and court cards are drawn into one resident L3 atlas.
const areas: RectUV[] = [
  [0.002, 0.502, 0.998, 0.998],
  [0.002, 0.252, 0.998, 0.498],
  [0.002, 0.002, 0.998, 0.248],
];
export function trackPrint(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  id: number,
  inside = false,
) {
  a.face(b, u, y, v, w, h, id ? print : launch, areas[id], inside);
}

export function printTrack(c: CanvasRenderingContext2D) {
  type Ink = string | CanvasGradient;
  const tone = (x: number, y: number, x2: number, y2: number, ...colors: string[]) => {
    const g = c.createLinearGradient(x, y, x2, y2);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  };
  const path = (d: number[][], ink: Ink) => {
    c.beginPath();
    for (const [i, p] of d.entries()) {
      if (i === 0) c.moveTo(p[0], p[1]);
      else if (p.length === 2) c.lineTo(p[0], p[1]);
      else if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    }
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  };
  const type = (s: string, x: number, y: number, size: number, color: string) => {
    c.font = 'italic 900 ' + size + 'px Arial, sans-serif';
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  const stroke = (x: number, y: number, xx: number, yy: number, r: number, ink: Ink) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(xx, yy);
    c.lineWidth = r;
    c.strokeStyle = ink;
    c.stroke();
  };
  function shoe(dark: boolean) {
    const sole = tone(0, 96, 16, 199, '#919b9c', '#fffafa', '#c3d0d3', '#738196');
    const shell = dark
      ? tone(170, 0, 226, 162, '#352738', '#13142b', '#504864', '#101d29')
      : tone(0, -9, 2, 169, '#8c98ae', '#eefafa', '#b3d5e3', '#355977');
    const edge = dark ? '#ff692f' : '#b5ec42';
    path(
      [
        [0, 168],
        [23, 130, 66, 133, 107, 121],
        [152, 98, 196, 35, 224, 9],
        [255, -5, 272, 64, 308, 68],
        [335, 83, 374, 53, 396, 20],
        [417, 8, 430, 19, 439, 58],
        [455, 113, 470, 124, 459, 150],
        [290, 135, 143, 227, 0, 168],
      ],
      shell,
    );
    // Heel cup and reflective instep overlay.
    path(
      [
        [333, 117],
        [380, 94, 401, 60, 413, 32],
        [452, 47, 431, 91, 464, 131],
        [358, 148],
      ],
      tone(330, 129, 467, 40, '#162b40', edge, '#263443'),
    );
    path(
      [
        [42, 148],
        [148, 130, 154, 106, 215, 86],
        [204, 115, 125, 146, 121, 157],
      ],
      edge,
    );
    path(
      [
        [174, 151],
        [236, 71],
        [264, 86],
        [244, 107],
        [343, 65],
        [320, 102],
        [228, 156],
      ],
      tone(250, 74, 259, 153, '#32515c', edge, '#f5f8eb'),
    );
    c.lineCap = 'round';
    for (let j = 0; j < 6; j++) {
      const x = 146 + 15 * j,
        y = 84 - 11 * j;
      stroke(x, y, x + 42, y + 19, 9, '#14232d80');
      stroke(x - 2, y - 2, x + 41, y + 16, 6, '#e7eade');
    }
    for (let j = 0; j < 12; j++) stroke(372 + j * 4, 121 - j * 3.2, 389 + j * 4, 110 - j * 3.2, 2, '#192d3880');
    path(
      [
        [-7, 149],
        [65, 169, 102, 151, 187, 137],
        [237, 125, 269, 144, 338, 118],
        [385, 99, 420, 111, 465, 93],
        [483, 101, 476, 157, 463, 169],
        [407, 170, 358, 151, 326, 164],
        [252, 183, 98, 218, 18, 184],
        [-2, 177, -9, 161, -7, 149],
      ],
      sole,
    );
    path(
      [
        [0, 168],
        [126, 219, 305, 143, 357, 157],
        [399, 154, 420, 172, 464, 161],
        [463, 178, 458, 176, 427, 178],
        [360, 166, 342, 161, 269, 183],
        [176, 205, 15, 220, 0, 168],
      ],
      '#192639',
    );
    for (let j = 0; j < 23; j++)
      stroke(23 + j * 11, 180 + 12 * Math.sin(j / 6), 32 + j * 11, 173 + 12 * Math.sin(j / 6), 3, '#748193');
    stroke(365, 130, 446, 122, 14, '#384559');
    stroke(365, 129, 442, 121, 5, edge);
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, 1024, 512);
  c.clip();
  c.fillStyle = tone(42, 504, 697, 0, '#0a2855', '#187796', '#1bc4dc', '#ceeae5');
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9; i++) stroke(-42, 476 + i * 29, 1185, 66 + i * 33, 2, '#f2f7f451');
  c.save();
  c.translate(374, 271);
  c.rotate(-0.375);
  c.scale(1.22, 1.22);
  c.shadowColor = '#11253375';
  c.shadowOffsetX = -10;
  c.shadowOffsetY = 25;
  c.shadowBlur = 24;
  shoe(false);
  c.restore();
  type('SÓNG', 47, 85, 49, '#fff');
  type('TĂNG', 45, 281, 108, '#fcfaff');
  type('TỐC', 35, 380, 117, '#d7ff4e');
  type('01    /    CHẠY BỘ', 50, 455, 20, '#f4f8f8');
  c.restore();
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(0, 512 + i * 256);
    c.beginPath();
    c.rect(0, 0, 1024, 256);
    c.clip();
    c.fillStyle = i
      ? tone(0, 0, 900, 240, '#332330', '#871932', '#e25d2f')
      : tone(0, 0, 990, 180, '#09151e', '#345163', '#516071');
    c.fillRect(0, 0, 1024, 256);
    for (let j = 0; j < 8; j++) stroke(361 + j * 42, -6, 274 + j * 42, 267, 12, '#f5fcff12');
    type(i ? 'TRÊN SÂN' : 'ĐỊA HÌNH', 26, 147, 76, '#fff');
    type(i ? 'SÓNG    /    03' : 'SÓNG    /    02', 32, 199, 28, '#e9e6dd');
    c.translate(461, i ? -16 : 50);
    c.rotate(i ? 0.12 : -0.14);
    c.scale(1.14, 1.14);
    shoe(!!i);
    c.restore();
  }
}
