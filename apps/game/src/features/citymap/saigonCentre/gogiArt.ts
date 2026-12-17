import { Finish, paint, type Atelier, type RectUV } from './atelier';
import { random } from './forms';
import type { Bay } from './geometry';

// Original artwork for the September portrait display, menu tents and cuts
// of short rib. The approved sign is a separate, unmodified printRoom asset.
export function gogiCard(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number,
  screen = false, inside = false) {
  const uv: RectUV = screen ? [.003,.004,.537,.996] : [.547,.104,.995,.563];
  a.face(b, u, y, v, w, h, paint(0xffffff, Finish.gogiArtwork, .48, .01, screen ? 1.19 : .13), uv, inside);
}

// Quiet brown linework above the back bar. Using a mipmapped print avoids
// the disappearing wire outlines seen from the far end of the room.
export function gogiMural(a: Atelier, b: Bay, u: number, y: number, v: number) {
  a.face(b, u, y, v, 3.094, .613, paint(0xefdfc4, Finish.gogiArtwork, .85), [.547,.004,.997,.094]);
}

export function printGogi(c: CanvasRenderingContext2D) {
  const rand = random(55);
  type Ink = string | CanvasGradient;
  function gradient(h: number, ...stops: string[]) {
    const g = c.createLinearGradient(0, 0, 0, h);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }
  function ellipse(x: number, y: number, rx: number, ry: number, fill: Ink, angle = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    c.fill();
  }
  function caption(s: string, x: number, y: number, size: number, width: number, ink: Ink) {
    c.font = '900 ' + size + 'px Arial, sans-serif';
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y, width);
  }
  // Irregular fat seams and two scales of transverse muscle fibres. The
  // full-width swatch supplies a different portion to each modelled slice.
  function rib(w: number, h: number, fresh = false) {
    c.fillStyle = fresh ? gradient(h, '#861028', '#cb4d59', '#a2172c', '#d14d53', '#8e1f33')
      : gradient(h, '#ad2232', '#ec6864', '#b7243e', '#ea5b5c', '#96172c');
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 35; j++) {
      const x = w * rand(), y = h * rand();
      ellipse(x, y, (.016 + rand() * .074) * w, (.03 + rand() * .117) * h,
        j % 2 ? '#99072640' : '#ffbbae28', rand() - .5);
    }
    for (let j = 0; j < 78; j++) {
      let x = w * rand(), y = -h * .21 + rand() * h;
      const drift = (.35 - rand() * .7) * w;
      c.strokeStyle = j % 4 ? '#ffd8c8a7' : '#fff1dfe6';
      c.lineWidth = (.0019 + .009 * rand()) * w;
      c.beginPath();
      c.moveTo(x, y);
      for (let i = 0; i < 5; i++) {
        x += drift / 7 + w * .043 * (rand() - .5);
        y += h * .068;
        c.quadraticCurveTo(x + w * .067 * (rand() - .5), y - h * .035, x, y);
      }
      c.stroke();
    }
    for (let j = 0; j < 6; j++) {
      const x = w * (j + .08 + rand() * .4) / 6;
      const width = rand(), l = rand(), r = rand();
      c.strokeStyle = '#ffdeca';
      c.beginPath();
      if (fresh) {
        // Each cut traverses a different part of the branching fat cap.
        const skew = Math.sin(5 * j + .9) * w;
        c.lineWidth = w * (.005 + width * width * .017);
        c.moveTo(x - .092 * skew, -h * .01);
        c.bezierCurveTo(x - w * l * .098, h * .46, x + w * (r - .54) * .195, h * .54,
          x + .123 * skew, h * 1.02);
      } else {
        c.lineWidth = w * (.014 + width * .023);
        c.moveTo(x, -h * .03);
        c.bezierCurveTo(x - w * l * .13, h * .46, x + w * r * .112, h * .6, x - w * .019, h * 1.06);
      }
      c.stroke();
    }
    for (let j = 0; j < 1700; j++) {
      c.fillStyle = j % 2 ? '#ffffff30' : '#4b071b38';
      c.fillRect(w * rand(), h * rand(), w * .004, h * .008);
    }
  }
  function dish(x: number, y: number, scale: number) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(-.275);
    ellipse(3, 24, 278, 142, '#060c1c98');
    ellipse(0, 12, 270, 127, '#756155');
    ellipse(0, 0, 269, 126, '#fef6de');
    ellipse(0, 0, 243, 109, '#dcc7b2');
    for (let j = 0; j < 48; j++) {
      const t = rand() * Math.PI * 2;
      ellipse(Math.cos(t) * 213, Math.sin(t) * 88, 19 + rand() * 22, 10 + rand() * 16,
        ['#264d1c', '#79972a', '#456e29', '#98bf49'][j % 4], t + rand() * .71);
    }
    c.save();
    c.beginPath();
    c.ellipse(0, -12, 224, 103, 0, 0, Math.PI * 2);
    c.clip();
    c.translate(-224, -117);
    rib(448, 213);
    c.restore();
    for (let j = 0; j < 80; j++)
      ellipse(25 + (rand() - .5) * 155, -13 + (rand() - .5) * 71, 7, 2.7,
        j % 2 ? '#ece0aa' : '#799441', rand() * 3);
    c.restore();
  }
  function poster() {
    c.fillStyle = gradient(1024, '#0c1728', '#182238', '#1a0b0c', '#bcddf1', '#dceef7');
    c.fillRect(0, 0, 554, 1024);
    caption('N E W    /    C O M B O', 277, 101, 29, 364, '#aedbf8');
    caption('DẺ SƯỜN', 277, 200, 92, 437, '#731c33');
    caption('DẺ SƯỜN', 277, 194, 92, 437, '#ff5261');
    caption('N Ư Ớ N G    H À N    Q U Ố C', 277, 278, 28, 434, '#fff3dd');
    c.fillStyle = '#101018';
    c.fillRect(0, 349, 554, 309);
    for (let i = -9; i < 26; i++) {
      c.strokeStyle = '#827874';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(i * 32, 350);
      c.lineTo(i * 32 + 196, 659);
      c.stroke();
    }
    // A diagonal run of caramelised ribs across the grill.
    for (let j = 0; j < 4; j++) {
      c.save();
      c.translate(-23 + 158 * j, 412 + 25 * Math.cos(j * 4));
      c.rotate(-.57);
      c.fillStyle = gradient(240, '#ffa24d', '#9f3d13', '#713015', '#cd6b28');
      c.beginPath();
      c.roundRect(-61, -22, 129, 249, 39);
      c.fill();
      c.clip();
      for (let k = 0; k < 7; k++) {
        c.fillStyle = '#3e150bd6';
        c.fillRect(-62, 13 + k * 35, 130, 9);
      }
      for (let n = 0; n < 1200; n++) {
        c.fillStyle = ['#ffd5839c','#ffa03a81','#18080869','#fff5ce7f'][n % 4];
        c.fillRect(-62 + rand() * 133, rand() * 252 - 25, 2 + rand() * 7, 1 + rand() * 4);
      }
      c.restore();
    }
    c.fillStyle = '#b9def0';
    c.fillRect(0, 656, 554, 368);
    dish(362, 875, .858);
    c.fillStyle = '#b21d36';
    c.beginPath();
    c.roundRect(15, 705, 261, 107, 45);
    c.fill();
    caption('THƯỞNG THỨC', 145, 742, 23, 215, '#ffffff');
    caption('NGAY', 145, 780, 37, 217, '#fff5e8');
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, 554, 1024);
  c.clip();
  poster();
  c.restore();
  c.save();
  c.translate(556, 0);
  c.beginPath();
  c.rect(0, 0, 468, 442);
  c.clip();
  rib(468, 442, true);
  // Secondary branches break up the broad fat seams on the cut surface.
  // Keep the drawing inside this swatch, away from all menu artwork.
  const vein = random(181);
  c.lineCap = 'round';
  for (let i = 0; i < 207; i++) {
    const x = 468 * vein(), y = 442 * vein(), lean = (vein() - .5) * 62;
    c.strokeStyle = i % 3 ? '#ffd7c6bd' : '#8b08297d';
    c.lineWidth = .37 + 2.65 * vein();
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - 9, y + 9, x + lean, y + 13, x + lean, y + vein() * 58);
    c.stroke();
  }
  c.restore();
  c.save();
  c.translate(556, 444);
  c.beginPath();
  c.rect(0, 0, 468, 580);
  c.clip();
  c.fillStyle = gradient(580, '#20232b', '#301c20', '#121116');
  c.fillRect(0, 0, 468, 580);
  caption('T H Ị T    N Ư Ớ N G', 234, 79, 27, 385, '#e6cfac');
  caption('DẺ SƯỜN', 234, 157, 76, 375, '#fff8ed');
  dish(241, 317, .85);
  caption('C O M B O', 234, 429, 30, 342, '#ed6d57');
  c.restore();

  c.clearRect(556, 925, 468, 99);
  c.save();
  c.translate(556, 925);
  c.lineWidth = 1.85;
  c.strokeStyle = '#88755e';
  for (let j = 0; j < 5; j++) {
    const x = 48 + j * 92, r = 31 + 4 * Math.cos(j * 1.47), top = 42 + Math.sin(j * 4) * 4;
    c.beginPath();
    c.ellipse(x, top, r, 8, 0, 0, 2 * Math.PI);
    c.moveTo(x - r, top);
    c.bezierCurveTo(x - r + 3, top + 34, x + r - 3, top + 35, x + r, top);
    c.moveTo(x - r * .36, top + 24);
    c.lineTo(x - r * .36, top + 29);
    c.lineTo(x + r * .36, top + 29);
    c.lineTo(x + r * .36, top + 24);
    if (j % 2) {
      for (const offset of [0, 6]) {
        c.moveTo(x + offset - 11, top - 1);
        c.lineTo(x + offset + 22, top - 27);
      }
    } else {
      for (const offset of [-6, 5]) {
        c.moveTo(x + offset, top - 12);
        c.bezierCurveTo(x + offset - 8, top - 18, x + offset + 9, top - 22, x + offset, top - 29);
      }
    }
    c.stroke();
  }
  c.restore();
}
