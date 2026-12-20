// A 480 x 240 world. All scenery is drawn from primitives on a whole-pixel grid.
import { milestones } from './day.js';
export const WIDTH = 480,
  HEIGHT = 240;
const W = WIDTH,
  H = HEIGHT,
  wall = '#463540',
  dark = '#24364a',
  shadow = '#2b4352',
  cream = '#fff3cd',
  red = '#dc5443',
  gold = '#ffca58';
const round = Math.round,
  floor = Math.floor,
  sin = Math.sin,
  cos = Math.cos,
  min = Math.min,
  max = Math.max;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
function rand(k) {
  k = Math.imul(k ^ 0x9e3779b9, 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
function mix(a, b, p) {
  const c = [1, 3, 5].map((i) =>
    round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p),
  );
  return 'rgb(' + c.join(',') + ')';
}
export function paint(ctx, state) {
  const { minute, level: L, seed = 1, t = 0, working = false } = state;
  const hour = minute / 60;
  const day = clamp(min((hour - 5.3) / 1.65, (20 - hour) / 1.8));
  const twilight = clamp(1 - min(Math.abs(hour - 6.3), Math.abs(hour - 18.6)) / 1.75);
  const night = 1 - day,
    lit = hour < 6.7 || hour > 17.45;
  const palette = seed % 3;
  const roofTones = [
    ['#8c3540', '#d35236', '#ff8852'],
    ['#25445b', '#32768a', '#54a6a2'],
    ['#6f4248', '#ae5b54', '#e68c69'],
  ];
  const lights = [],
    smokes = [];
  const r = (x, y, w, h, c) => {
    if (w > 0 && h > 0) {
      ctx.fillStyle = c;
      ctx.fillRect(round(x), round(y), round(w), round(h));
    }
  };
  const line = (x1, y1, x2, y2, c, n = 1) => {
    const k = max(1, Math.ceil(max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    ctx.fillStyle = c;
    for (let i = 0; i <= k; i++)
      ctx.fillRect(round(x1 + ((x2 - x1) * i) / k), round(y1 + ((y2 - y1) * i) / k), n, n);
  };
  const disk = (x, y, w, h, c) => {
    for (let i = -h; i <= h; i++) {
      const u = round(w * Math.sqrt(max(0, 1 - (i * i) / (h * h + 0.01))));
      r(x - u, y + i, 2 * u + 1, 1, c);
    }
  };
  const glow = (x, y, size, color = '#ffcb65', opacity = 0.4) => {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    ctx.globalAlpha = opacity;
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
    ctx.restore();
  };
  const light = (x, y, w, h, col = '#ffe084') => lights.push([x, y, w, h, col]);
  const skyDay = ['#64c5e9', '#81cfe7', '#69bcde'][palette];
  const skyTop = twilight > 0.1 ? mix('#4b5589', '#a9a4ce', day) : mix('#101e48', skyDay, day);
  const skyBottom = twilight > 0.1 ? mix('#f88670', '#ffda97', day) : mix('#475987', '#fff7cd', day);
  const grad = ctx.createLinearGradient(0, 0, 0, 120);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.94, skyBottom);
  r(0, 0, W, 140, grad);
  if (twilight > 0.1) {
    ctx.globalAlpha = twilight * 0.7;
    r(0, 0, W, 126, '#ff98742b');
    ctx.globalAlpha = 1;
  }
  if (night > 0) {
    for (let i = 0; i < 91; i++) {
      ctx.globalAlpha = night * (0.65 + 0.34 * sin(t * 2 + i));
      let x = rand(i + 92) * W,
        y = rand(i + 375) * 90;
      r(x, y, 1, 1, cream);
      if (i % 14 === 0) {
        r(x - 1, y, 3, 1, cream);
        r(x, y - 1, 1, 3, cream);
      }
    }
    ctx.globalAlpha = 1;
  }
  const sunArc = clamp((hour - 5.8) / 13.7);
  const sx = lit && day < 0.35 ? 370 : 60 + sunArc * 360,
    sy = lit && day < 0.35 ? 32 : 96 - 66 * sin(sunArc * 3.14);
  if (day < 0.35) {
    glow(sx, sy, 32, '#ffe5a7', 0.32);
    disk(sx, sy, 11, 11, '#fff6ce');
    disk(sx - 3, sy + 4, 2, 1, '#f6dcad');
    disk(sx + 4, sy - 5, 1, 1, '#f6dcad');
  } else {
    glow(sx, sy, 45, '#fff6a8', 0.82);
    disk(sx, sy, 14, 14, '#fffbcf');
  }
  function cloud(x, y, s) {
    const bottom = twilight > 0.1 ? mix('#a76491', '#ffba9b', day) : mix('#344e80', '#cfedee', day);
    const top = twilight > 0.1 ? mix('#f19a86', '#fff1c2', day) : mix('#526997', '#fffdf0', day);
    const p = (a, b, w, h, c) => r(x + a * s, y + b * s, w * s, h * s, c);
    p(1, 0, 62, 3, bottom);
    p(8, 3, 40, 2, bottom);
    p(4, -3, 52, 4, top);
    for (const [cx, cy, a, b] of [
      [16, -3, 8, 5],
      [30, -6, 11, 10],
      [42, -4, 8, 7],
      [50, -3, 7, 4],
    ]) {
      disk(x + cx * s, y + cy * s, a * s, round(b * s), top);
    }
    p(8, -1, 25, 2, bottom);
    p(40, 1, 15, 1, bottom);
    p(-6, 4, 8, 1, top);
    p(61, -2, 8, 1, top);
  }
  for (let i = 0; i < 10; i++) {
    const x = ((rand(i + seed) * 580 + t * (1.3 + (i % 3) * 0.42) + i * 95) % 580) - 94;
    cloud(x, [26, 63, 48, 22, 74, 52, 69, 35, 71, 53][i], 0.52 + (i % 4) * 0.26);
  }
  // Distant fjord, snow lines and linked mountain ridges.
  const far = mix('#293964', '#8dbdd1', day),
    snow = mix('#6979a5', '#fffaf0', day),
    facet = mix('#384874', '#bbd8df', day);
  for (let x = 0; x < W; x++) {
    const h = round(78 + 10 * sin(x / 39) + 6 * sin(x / 15) + rand(x) * 3);
    r(x, h, 1, 126 - h, far);
    const dx = x - 237;
    const a = round(43 + max(0, Math.abs(dx) - 8) * 0.53 + sin(x / 4) * 1.6 + rand(x) * 2);
    if (a > 108) continue;
    const edge = round(60 + 4 * sin(x / 4) + 5 * sin(x / 7) + rand(x) * 4);
    r(x, a, 1, 119 - a, dx < 0 ? facet : far);
    r(x, a, 1, edge - a, dx < 0 ? snow : mix('#65779b', '#e0e9e7', day));
    if (dx > 2 && dx % 8 < 3) r(x, a + 7, 1, 3, facet);
  }
  const ridge = mix('#223157', '#6b9da4', day),
    near = mix('#1a304f', '#417f7b', day);
  for (let x = 0; x < W; x += 2) {
    const y = round(95 + 6 * sin(x / 29) + 5 * sin(x / 17) + 4 * rand(x));
    r(x, y, 2, 124 - y, ridge);
    const z = round(109 + 3 * sin(x / 12) + 3 * sin(x / 21) + 3 * rand(x + 72));
    r(x, z, 2, 126 - z, near);
  }
  // Water gets its own night palette, with moving glints at three scales.
  const sea = ctx.createLinearGradient(0, 120, 0, H);
  sea.addColorStop(0, mix('#514e80', '#76d5d5', day));
  sea.addColorStop(0.55, mix('#243964', '#32acc1', day));
  sea.addColorStop(1, mix('#162a50', '#237da2', day));
  r(0, 120, W, 120, sea);
  for (let i = 0; i < 400; i++) {
    const y = 121 + floor(rand(i + 201) * 118),
      x = rand(i * 5 + 47) * 500 + sin(i + t * 1.65) * 3;
    const light = i % 3 !== 0;
    ctx.globalAlpha = 0.22 + 0.17 * sin(i + t * 2.7);
    r(x, y, 1 + rand(i + 115) * 11, 1, light ? '#ecfffa' : '#152c5d');
  }
  ctx.globalAlpha = 1;
  function pine(x, y, s = 1) {
    r(x - s, y - 8 * s, 2 * s, 9 * s, '#624639');
    for (let i = 0; i < 3; i++) {
      const y0 = y - (25 - i * 6) * s;
      for (let j = 0; j < 10; j++) {
        const w = round((j * 0.53 + i * 0.48) * s);
        r(x - w, y0 + j * s, w * 2 + 1, max(1, s), '#225352');
        r(x - w, y0 + j * s, max(1, w), max(1, s), j < 7 ? '#408461' : '#316a54');
      }
    }
  }
  function tree(x, y, k = 0, s = 1) {
    const cols =
      k === 1
        ? ['#a74456', '#e97970', '#ffb593']
        : k === 2
          ? ['#597333', '#b5b83b', '#f7d557']
          : ['#21635a', '#479858', '#a3ce57'];
    r(x - 2 * s, y - 19 * s, 4 * s, 20 * s, '#583f39');
    r(x - 2 * s, y - 15 * s, s, 14 * s, '#a57546');
    for (const [a, b, w, h] of [
      [-7, -14, 7, 6],
      [5, -15, 8, 7],
      [-1, -21, 8, 7],
      [0, -12, 6, 5],
    ]) {
      disk(x + a * s, y + b * s, round(w * s), round(h * s), cols[0]);
      disk(x + (a - 1) * s, y + (b - 2) * s, round((w - 1) * s), round((h - 1) * s), cols[1]);
      disk(x + (a - 3) * s, y + (b - 4) * s, round(w * 0.53 * s), max(1, round(h * 0.37 * s)), cols[2]);
    }
  }
  function blade(x, y, R, a, c) {
    const u = cos(a),
      v = sin(a);
    line(x, y, x + u * R, y + v * R, wall, 2);
    for (let i = 4; i < R; i++) {
      const d = i > R - 3 ? 3 : 2;
      line(x + u * i, y + v * i, x + u * i + v * d, y + v * i - u * d, c);
    }
  }
  function mill(x, y) {
    for (let j = 0; j < 29; j++) {
      const w = floor(6 + j / 6);
      r(x - w, y - 29 + j, 2 * w, 1, '#f9dba3');
      r(x + w - 5, y - 29 + j, 5, 1, '#c9875e');
    }
    r(x - 4, y - 10, 7, 10, wall);
    r(x - 1, y - 18, 3, 5, shadow);
    for (let j = 0; j < 10; j++) r(x - j, y - 39 + j, 2 * j, 1, '#ae3b36');
    for (let i = 0; i < 4; i++) blade(x, y - 28, 24, t * 0.63 + (i * Math.PI) / 2, cream);
    disk(x, y - 28, 3, 3, wall);
    r(x - 1, y - 29, 2, 2, gold);
  }
  // Hills behind the viaduct.
  for (let x = 0; x < W; x += 2) {
    const y = round(
      83 + 9 * sin(x / 60) + 6 * sin(x / 27) + 18 * Math.exp(-(((x - 320) / 62) ** 2)) + rand(x + 38) * 3,
    );
    r(x, y, 2, 130 - y, '#4f8e5c');
    r(x, y, 2, 6, '#8abb58');
  }
  for (let i = 0; i < 32; i++) {
    const x = rand(103 + i) * W;
    pine(x, round(99 + 10 * sin(x / 53) + rand(i + 90) * 9), 0.6 + rand(i + 3) * 0.5);
  }
  function windowAt(x, y, w, h) {
    r(x - 1, y - 1, w + 2, h + 2, wall);
    r(x, y, w, h, '#325371');
    r(x, y, w, 1, '#90babb');
    r(x, y, 1, h, '#6c929a');
    light(x, y, w, h);
    r(x - 2, y + h + 1, w + 4, 1, '#a5704d');
  }
  function house(x, y, w, h, color = 0, mode = 0) {
    const [a, b, c] = roofTones[color],
      side = round(w * 0.25),
      row = y - h;
    const plaster = ['#f8daa2', '#ffedc5', '#f5bc86'][mode % 3];
    r(x - 1, row - 1, w + 2, h + 2, wall);
    r(x, row, w, h, plaster);
    r(x + w - side, row, side, h, '#b97856');
    r(x, row, w - side, 3, '#dba16b');
    r(x, y - 3, w, 3, '#a96248');
    r(x + w - side, row, 2, h, wall);
    for (let i = 2; i < h - 2; i += 5) r(x + w - side + 3, row + i, side - 4, 1, '#9e654e');
    const roofH = round(w * 0.28);
    r(x + 5, row - roofH - 5, 5, 8, wall);
    r(x + 6, row - roofH - 4, 3, 6, '#ba694a');
    r(x + 4, row - roofH - 6, 7, 2, wall);
    smokes.push([x + 7, row - roofH - 7]);
    for (let j = 0; j < roofH; j++) {
      const dx = round((roofH - j) * 0.73);
      r(x - 3 + dx, row - roofH + j, w + 6 - 2 * dx, 1, a);
      r(x - 2 + dx, row - roofH + j, w + 3 - side - dx, 1, j % 4 === 0 ? c : b);
      for (let u = 0; u < 2; u++)
        r(x + dx + rand(x + j * 11 + u) * max(1, w - side - dx - 3), row - roofH + j, 2, 1, c);
    }
    r(x - 4, row - 1, w + 8, 2, wall);
    r(x + roofH * 0.6 - 2, row - roofH - 1, w - roofH * 1.2 + 4, 2, c);
    if (h > 19) for (let i = 4; i < w - side - 5; i += 10) windowAt(x + i, row + 5, 5, 6);
    const door = x + round((w - side) / 2) - 3;
    r(door - 1, y - 11, 8, 11, wall);
    r(door, y - 10, 6, 10, '#744339');
    r(door + 4, y - 5, 1, 1, gold);
    if (w >= 26) windowAt(x + 3, y - 10, 5, 5);
    if (w >= 35) windowAt(x + w - side - 9, y - 10, 6, 5);
    if (mode >= 3) {
      for (let i = 0; i < w - side; i += 4) {
        r(x + i, y - 15, 4, 5, (i / 4) % 2 ? cream : b);
        r(x + i, y - 10, 4, 1, (i / 4) % 2 ? '#e5b685' : a);
      }
      r(x - 2, y - 11, 2, 11, wall);
      r(x + w - side, y - 11, 2, 11, wall);
    }
  }
  if (L >= 5) mill(35, 103);
  if (L >= 8) {
    house(74, 113, 35, 21, 2);
    house(107, 115, 26, 17, 0, 1);
    house(150, 117, 32, 29, 1, 1);
    house(245, 114, 30, 20, 0);
    house(276, 115, 23, 17, 1);
  }
  for (let i = 0; i < 19; i++)
    tree(i * 26, 121, rand(14 + i) < 0.12 ? (palette % 2) + 1 : 0, 0.6 + rand(33 + i) * 0.32);
  if (L >= 11) {
    const x = 209;
    r(x - 10, 68, 21, 51, wall);
    r(x - 9, 69, 15, 49, '#ffe3ad');
    r(x + 6, 69, 5, 49, '#be7953');
    for (let j = 0; j < 19; j++)
      r(x - round(j * 0.66), 50 + j, 1 + round(j * 0.66) * 2, 1, j % 4 ? '#25475b' : '#346479');
    r(x, 43, 1, 9, wall);
    r(x + 1, 44, 6, 4, red);
    disk(x, 80, 8, 8, wall);
    disk(x, 80, 7, 7, cream);
    line(x, 80, x + 4 * sin((minute / 60) * 6.28), 80 - 4 * cos((minute / 60) * 6.28), wall);
    line(x, 80, x + 3 * sin((minute / 720) * 6.28), 80 - 3 * cos((minute / 720) * 6.28), wall);
    windowAt(x - 6, 93, 4, 9);
    windowAt(x + 1, 93, 4, 9);
  }
  // The coastal line.
  for (let x = 0; x < 480; x += 46) {
    r(x, 126, 9, 25, '#354655');
    r(x, 126, 4, 24, '#7c8583');
    r(x - 2, 146, 13, 4, shadow);
    for (let j = 0; j < 8; j++) {
      r(x - 8 + j, 129 + j, 25 - j * 2, 1, '#536162');
    }
  }
  r(0, 124, 480, 6, dark);
  r(0, 126, 480, 2, '#9b7960');
  r(0, 123, 480, 1, '#ecc683');
  for (let i = 0; i < 480; i += 7) r(i, 122, 2, 2, wall);
  if (L >= 3) {
    const x = round((t * 27 + (seed % 120) + 181) % 780) - 168;
    for (let i = 0; i < 3; i++) {
      const a = x + i * 47;
      r(a, 118, 49, 3, wall);
      r(a, 109, 45, 11, '#963832');
      r(a + 1, 108, 43, 8, '#fff1c8');
      r(a + 2, 106, 40, 2, shadow);
      r(a + 10, 104, 11, 2, '#485054');
      r(a + 1, 116, 43, 4, '#e64e31');
      for (let j = 0; j < 6; j++) {
        r(a + 3 + j * 7, 110, 5, 5, dark);
        r(a + 3 + j * 7, 110, 5, 2, '#6398aa');
        light(a + 3 + j * 7, 110, 5, 5);
      }
      for (const u of [4, 34]) r(a + u, 120, 7, 3, dark);
      if (i === 2) {
        r(a + 44, 115, 2, 3, gold);
        if (lit) glow(a + 45, 116, 13);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 80 + 16;
    r(x, 96, 2, 29, dark);
    r(x - 4, 98, 12, 2, dark);
    for (let u = 0; u < 80; u += 2) r(x + u, 96 + 3 * sin((u / 80) * 3.1416), 2, 1, '#3b4854');
  }
  // Stone breakwater and lighthouse.
  for (let i = 0; i < 17; i++) {
    const x = 382 + i * 7;
    r(x, 145 + rand(i + 2) * 6, 9, 25, '#417961');
    const y = round(163 + rand(i + 2) * 8);
    disk(x, y, 10, 7, shadow);
    disk(x - 2, y - 2, 7, 5, '#716c68');
    r(x - 5, y - 7, 8, 2, '#cab78b');
  }
  r(392, 149, 88, 12, '#92b651');
  tree(468, 150, 0, 1.4);
  if (L >= 9) {
    const x = 425;
    for (let i = 0; i < 50; i++) {
      const w = 6 + floor(i / 11),
        color = floor(i / 10) % 2 ? '#de4638' : '#fff2c8';
      r(x - w, 101 + i, 2 * w + 1, 1, color);
      r(x + w - 4, 101 + i, 5, 1, floor(i / 10) % 2 ? '#ab3838' : '#ca9577');
    }
    r(421, 141, 7, 10, wall);
    r(x - 2, 123, 3, 5, dark);
    r(x - 12, 100, 25, 3, wall);
    r(x - 7, 88, 15, 12, dark);
    r(x - 5, 90, 10, 8, lit ? '#ffdf71' : '#9ed0d6');
    r(x, 90, 1, 8, wall);
    for (let j = 0; j < 8; j++) r(x - j - 1, 81 + j, 3 + 2 * j, 1, j % 3 ? '#c03d31' : '#eb5c41');
    r(x, 75, 1, 7, wall);
    r(x - 2, 80, 5, 2, wall);
    r(x - 13, 95, 27, 1, wall);
    for (let j = -12; j <= 12; j += 4) r(x + j, 95, 1, 5, wall);
  } else {
    pine(417, 154, 1.3);
    pine(435, 150, 0.92);
  }
  if (L >= 7) house(442, 155, 28, 19, 1);
  // The street, quay and foreground workshops.
  for (let x = 0; x < 303; x += 4) {
    const y = round(139 + 3 * sin(x / 26) + 2 * rand(x));
    r(x, y, 5, 184 - y, '#799e49');
    r(x, y, 5, 8, '#adca58');
  }
  for (let i = 0; i < 15; i++) tree(i * 20 + 4, 157, i % 4 === 1 ? 2 : 0, 1.1);
  r(0, 173, 308, 14, '#dba16e');
  r(0, 176, 308, 5, '#f0c389');
  for (let i = 0; i < 72; i++)
    r(rand(i * 2) * 305, 175 + rand(i + 88) * 8, rand(i + 17) * 4 + 1, 1, i % 2 ? '#ffe3a2' : '#bc855d');
  r(0, 184, 310, 12, '#473f46');
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 28; i++) r(12 * i - 6 * j, 185 + j * 5, 11, 4, i % 3 ? '#987668' : '#795c59');
  r(0, 183, 310, 3, '#ffdf9b');
  r(0, 186, 310, 1, '#bc895c');
  // Always keep a fisherman's hut, even when the new day is just beginning.
  house(9, 173, 38, 27, (palette + 1) % 3, 2);
  if (L >= 4) house(48, 173, 33, 32, 0, 4);
  if (L >= 1) house(86, 173, 44, 30, palette, 3);
  if (L >= 2) {
    house(149, 172, 52, 25, 1, 1);
    r(141, 153, 66, 4, dark);
    r(142, 151, 63, 2, '#469498');
    r(145, 157, 2, 17, wall);
    r(202, 157, 2, 17, wall);
    r(158, 142, 29, 8, wall);
    r(159, 143, 27, 6, cream);
    for (let i = 0; i < 5; i++) r(162 + i * 5, 144, 3, 4, shadow);
    disk(170, 127, 7, 7, dark);
    disk(170, 127, 5, 5, cream);
    r(170, 123, 1, 5, dark);
    r(170, 127, 4, 1, dark);
  }
  if (L >= 7) house(220, 173, 38, 34, 1, 4);
  if (L >= 6) {
    r(263, 164, 34, 8, '#ad6440');
    r(265, 165, 30, 3, '#f4ba62');
    for (let i = 0; i < 7; i++) {
      const x = 261 + i * 5;
      r(x, 151, 5, 7, i % 2 ? '#fff0bd' : '#ec6443');
      r(x, 157, 5, 2, i % 2 ? '#d7ac7f' : '#b14442');
      r(x + 1, 162, 4, 3, i % 2 ? '#8fb145' : '#e65328');
    }
    r(262, 157, 2, 17, wall);
    r(293, 157, 2, 17, wall);
  }
  if (L < 2) {
    for (let j = 0; j < 16; j++) {
      r(179 - j, 157 + j, 30, 1, '#fa8940');
      r(179 - j, 157 + j, 2 * j, 1, '#ffca63');
    }
    for (let j = 0; j < 11; j++) r(179 - round(j / 1.5), 162 + j, round(j / 1.5) * 2, 1, wall);
  }
  tree(4, 177, palette, 1.42);
  tree(135, 175, 0, 0.87);
  tree(213, 173, 1, 0.93);
  if (L < 6) tree(287, 171, palette, 1.3);
  const projects = [
    [104, 172],
    [173, 172],
    [217, 122],
    [61, 173],
    [35, 101],
    [272, 168],
    [236, 172],
    [112, 109],
    [426, 146],
    [340, 186],
    [210, 105],
    [269, 169],
  ];
  if (L < 12) {
    const [x, y] = projects[L];
    const base = L ? milestones[L - 1][0] : 0;
    const progress = clamp(((state.seconds || 0) - base) / (milestones[L][0] - base));
    const courses = floor(progress * 6);
    for (let i = 0; i < courses; i++) {
      for (let j = 0; j < 3; j++) {
        const bx = x - 11 + j * 7 + (i % 2) * 2;
        r(bx, y - 11 - i * 3, 7, 3, wall);
        r(bx, y - 11 - i * 3, 6, 2, (i + j) % 2 ? '#f7b167' : '#dd7244');
      }
    }
    r(x - 10, y - 7, 20, 7, '#956246');
    r(x - 11, y - 8, 22, 2, gold);
    for (let i = -7; i < 12; i += 6) r(x + i, y - 6, 2, 6, '#614542');
    r(x + 9, y - 31, 3, 27, '#eeac38');
    r(x - 15, y - 31, 34, 3, '#c67924');
    r(x - 15, y - 31, 34, 1, gold);
    line(x - 13, y - 31, x + 10, y - 39, '#694e37');
    line(x + 10, y - 39, x + 18, y - 31, '#694e37');
    r(x + 10, y - 39, 2, 9, '#eab64c');
    const dy = working ? round(6 + sin(t * 4) * 4) : 5;
    r(x - 7, y - 28, 1, dy, dark);
    r(x - 11, y - 28 + dy, 9, 4, working ? gold : '#af7256');
  }
  function person(x, y, i) {
    x = round(x);
    const a = round(sin(t * 5 + i));
    r(x - 2, y - 3, 2, 3, wall);
    r(x + 1 + a, y - 3, 2, 3, wall);
    r(x - 2, y - 7, 5, 5, [red, gold, '#50a890', '#5887c9'][i % 4]);
    r(x - 2, y - 11, 5, 5, '#ffc38a');
    r(x + 2, y - 9, 1, 1, wall);
    r(x - 3, y - 12, 6, 3, wall);
    r(x - 2, y - 13, 4, 2, wall);
    r(x - 3, y - 10, 2, 3, wall);
  }
  for (let i = 0; i < min(6, 2 + floor(L / 2)); i++)
    person(158 + 147 * sin(t * (0.14 + i * 0.012) + i * 2.1), 179 + (i % 3), i);
  // Timber fishing pier.
  for (let x = 288; x < 373; x += 14) {
    r(x, 191, 5, 17, wall);
    r(x, 190, 2, 14, '#b37b53');
  }
  r(284, 188, 89, 8, wall);
  r(284, 189, 89, 4, '#bd7648');
  for (let i = 0; i < 12; i++) r(285 + i * 7, 188, 6, 3, '#f2b567');
  person(358, 188, 1);
  line(360, 181, 378, 171, wall);
  const hook = state.bite ? 207 : 201 + sin(t * 2);
  line(378, 171, 385, hook, '#f2ebc8');
  r(384, hook, 4, 2, red);
  if (state.bite) {
    for (let j = 0; j < 3; j++) {
      r(381 - j * 3, 202 + j, 3, 1, cream);
      r(388 + j * 3, 202 + j, 3, 1, cream);
    }
  }
  // Orange tabby at the dock, tail swishing.
  r(329, 182, 9, 6, '#f49132');
  r(334, 178, 6, 6, '#ffac4d');
  r(334, 176, 2, 3, '#e77835');
  r(338, 176, 2, 3, '#e77835');
  r(339, 180, 1, 1, wall);
  r(334, 185, 4, 3, cream);
  line(328, 186, 325, 181 + sin(t * 3) * 2, '#f49a34', 2);
  for (let i = 0; i < 6; i++) {
    const x = 35 + i * 53;
    r(x, 164, 2, 19, dark);
    r(x - 2, 160, 6, 7, dark);
    r(x - 1, 161, 4, 5, cream);
    light(x - 1, 161, 4, 5);
  }
  function boat(x, y, big) {
    const w = big ? 51 : 28;
    for (let i = 0; i < 7; i++) r(x + i, y + i, w - i * 2, 1, i < 2 ? cream : i < 5 ? red : wall);
    r(x + 10, y - 13, 2, 13, wall);
    if (big) {
      r(x + 7, y - 12, 34, 12, '#fff1c1');
      r(x + 15, y - 18, 17, 7, '#ffb341');
      r(x + 21, y - 23, 5, 6, shadow);
      r(x + 4, y - 13, 39, 2, red);
      for (let i = 0; i < 5; i++) {
        r(x + 9 + i * 6, y - 9, 4, 5, dark);
        light(x + 9 + i * 6, y - 9, 4, 5);
      }
      for (let i = 0; i < 6; i++) r(x - 5 - i * 5, y + 5 + sin(i + t * 4), 4, 1, '#c3f7ec');
    } else {
      for (let i = 0; i < 18; i++) r(x + 12, y - 21 + i, 1 + round(i * 0.7), 1, cream);
      r(x + 10, y - 23, 1, 15, wall);
      r(x + 4, y - 23, 6, 3, red);
    }
    r(x + 3, y + 8, w, 1, '#c3f7ec');
  }
  boat(404 + 17 * sin(t * 0.17), 199 + 2 * sin(t * 1.7), false);
  if (L >= 10) boat(((t * 13 + (seed % 50) + 117) % 630) - 60, 218 + 2 * sin(t * 1.6), true);
  for (let i = 0; i < 12; i++) {
    const x = i * 27 + 6;
    r(x, 196, 3, 4, shadow);
    r(x + 3, 200, 4, 1, shadow);
  }
  // Atmospheric tint is below light sources so townspeople can see the way home.
  if (twilight || night) {
    const shade = ctx.createLinearGradient(0, 42, 0, 116);
    shade.addColorStop(0, '#111b4c00');
    shade.addColorStop(1, '#111b4c');
    ctx.globalAlpha = 0.6 * night;
    r(0, 42, W, 198, shade);
    const warm = ctx.createLinearGradient(0, 44, 0, 108);
    warm.addColorStop(0, '#ff835b00');
    warm.addColorStop(1, '#ff835b');
    ctx.globalAlpha = 0.19 * twilight;
    r(0, 44, W, 196, warm);
    ctx.globalAlpha = 1;
  }
  for (const [x, y] of smokes) {
    for (let i = 0; i < 3; i++) {
      const a = (t * 0.66 + i / 3 + x) % 1;
      ctx.globalAlpha = 0.52 * (1 - a);
      disk(x + round(8 * a), y - 18 * a, 2 + floor(a * 3), 2, '#fff7dc');
    }
  }
  ctx.globalAlpha = 1;
  if (lit) {
    for (const [x, y, w, h, col] of lights) {
      r(x, y, w, h, col);
      r(x, y, w, 1, '#fffbd4');
      if (w > 3) glow(x + w / 2, y + h / 2, 11, '#ffb93f', 0.44);
      if (w > 3 && x < 310 && y > 129) {
        for (let j = 0; j < 4; j++) r(x + sin(t + j) * 4, 199 + j * 3, 2 + j, 1, '#ffcf7b93');
      }
    }
    if (L >= 9) {
      const u = sin(t * 0.78);
      ctx.save();
      ctx.fillStyle = '#fff5ac42';
      ctx.beginPath();
      ctx.moveTo(425, 94);
      ctx.lineTo(425 + u * 180, 54);
      ctx.lineTo(425 + u * 180, 98);
      ctx.fill();
      ctx.restore();
      glow(425, 94, 33, '#ffce5c', 0.7);
      r(420, 91, 11, 5, cream);
      for (let j = 0; j < 10; j++) r(423 + 7 * sin(j + t), 178 + j * 6, 3 + j / 2, 1, '#ffde83bc');
    }
  }
  if (L >= 12) {
    for (let i = 0; i < 33; i++) {
      const x = i * 9 + 23,
        y = 149 + round(7 * Math.abs(sin(i * 0.43)));
      r(x, y, 4, 5, i % 2 ? '#ff663e' : '#ffe98b');
      if (lit) glow(x + 2, y, 8, '#ff9d39', 0.75);
    }
    if (lit)
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.39 + i / 3) % 1;
        const x = [66, 312, 188][i],
          y = [44, 35, 28][i];
        const col = ['#ff9787', '#fff3ab', '#a3ffe6'][i];
        for (let j = 0; j < 15; j++) {
          const a = (j * 6.283) / 15;
          ctx.globalAlpha = 1 - q * q;
          r(x + sin(a) * q * 32, y + cos(a) * q * 27 + q * q * 8, 2, 2, col);
          r(x + sin(a) * q * 26, y + cos(a) * q * 22 + q * q * 7, 1, 1, cream);
        }
      }
  }
  ctx.globalAlpha = 1;
  if (working && L < 12) {
    const [x, y] = projects[L];
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.95 + i / 3) % 1;
      const px = x - 18 + 13 * i,
        py = y - 31 - q * 21;
      ctx.globalAlpha = sin(q * Math.PI);
      glow(px, py, 8, '#ffdf59', 0.38);
      r(px - 2, py, 5, 1, cream);
      r(px, py - 2, 1, 5, gold);
    }
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 5; i++) {
    const x = ((t * 12 + i * 23 + (seed % 430)) % 600) - 40,
      y = 34 + 10 * sin(t * 0.92 + i * 0.53) + 6 * (i % 2);
    const f = round(2 * sin(t * 5 + i));
    line(x - 4, y - f, x, y, lit ? '#9ca9b4' : dark);
    line(x, y, x + 4, y - f, lit ? '#9ca9b4' : dark);
  }
}
