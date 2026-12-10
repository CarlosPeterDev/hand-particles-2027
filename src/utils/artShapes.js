// Crisp, colourful "particle pictures": each Christmas figure is drawn on an offscreen
// 2D canvas and then sampled pixel-by-pixel into particles (position + colour), so the
// figures read clearly and stay upright instead of being loose procedural blobs.

function makeCanvas(cw, ch) {
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return { canvas, ctx };
}

export function sampleDrawing(draw, { cw = 512, ch = 512, worldH = 4.4, count, rand, depth = 0.06, yOffset = 0 }) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  if (typeof document === 'undefined') return { positions: pos, colors: col };

  const { ctx } = makeCanvas(cw, ch);
  ctx.clearRect(0, 0, cw, ch);
  draw(ctx, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;

  const px = [];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 120) px.push(x, y);
    }
  }
  const n = px.length / 2;
  if (n === 0) return { positions: pos, colors: col };

  for (let i = 0; i < count; i++) {
    const k = Math.floor(rand() * n) * 2;
    const x = px[k];
    const y = px[k + 1];
    const di = (y * cw + x) * 4;
    const i3 = i * 3;
    pos[i3] = ((x + rand() - 0.5 - cw / 2) / ch) * worldH;
    pos[i3 + 1] = ((ch / 2 - (y + rand() - 0.5)) / ch) * worldH + yOffset;
    pos[i3 + 2] = (rand() - 0.5) * depth;
    col[i3] = data[di] / 255;
    col[i3 + 1] = data[di + 1] / 255;
    col[i3 + 2] = data[di + 2] / 255;
  }
  return { positions: pos, colors: col };
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function sphere(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  circle(ctx, x, y, r, g);
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function polygon(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function star(ctx, cx, cy, R, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  polygon(ctx, pts, fill);
}

function roundRect(ctx, x, y, w, h, rad, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.fill();
}

export function drawSnowman(ctx) {
  // twig arms
  line(ctx, 160, 270, 62, 214, '#8a5a2b', 8);
  line(ctx, 62, 214, 38, 180, '#8a5a2b', 6);
  line(ctx, 62, 214, 30, 226, '#8a5a2b', 6);
  line(ctx, 352, 270, 450, 214, '#8a5a2b', 8);
  line(ctx, 450, 214, 474, 180, '#8a5a2b', 6);
  line(ctx, 450, 214, 482, 226, '#8a5a2b', 6);

  sphere(ctx, 256, 398, 106, '#ffffff', '#9cc9ee');
  sphere(ctx, 256, 272, 80, '#ffffff', '#a8d0f0');
  sphere(ctx, 256, 166, 58, '#ffffff', '#b2d7f3');

  // hat
  roundRect(ctx, 204, 58, 104, 56, 6, '#1b1b25');
  roundRect(ctx, 182, 104, 148, 16, 8, '#1b1b25');
  ctx.fillStyle = '#d62839';
  ctx.fillRect(204, 92, 104, 12);

  // scarf
  roundRect(ctx, 196, 208, 120, 28, 12, '#d62839');
  ctx.fillStyle = '#ffffff';
  for (let x = 208; x < 306; x += 28) ctx.fillRect(x, 208, 8, 28);
  polygon(ctx, [[290, 230], [322, 236], [330, 300], [298, 296]], '#d62839');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(294, 258, 34, 8);

  // face
  circle(ctx, 236, 156, 6.5, '#15151c');
  circle(ctx, 276, 156, 6.5, '#15151c');
  polygon(ctx, [[256, 168], [304, 178], [256, 186]], '#ff8a1f');
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.2 + i * 0.15);
    circle(ctx, 256 + Math.cos(a) * 26 - 0, 188 + Math.sin(a) * 12, 3.2, '#15151c');
  }

  // buttons
  circle(ctx, 256, 252, 7.5, '#15151c');
  circle(ctx, 256, 288, 7.5, '#15151c');
  circle(ctx, 256, 324, 7.5, '#15151c');
}

export function drawTree(ctx) {
  roundRect(ctx, 232, 432, 48, 54, 4, '#7a4a21');

  const tiers = [
    [[256, 64], [160, 206], [352, 206]],
    [[256, 128], [126, 304], [386, 304]],
    [[256, 212], [92, 430], [420, 430]],
  ];
  tiers.forEach((t, i) => {
    const g = ctx.createLinearGradient(0, t[0][1], 0, t[1][1]);
    g.addColorStop(0, '#2bd06a');
    g.addColorStop(1, i === 2 ? '#0c7a3b' : '#12974a');
    polygon(ctx, t, g);
  });

  // golden garland
  ctx.strokeStyle = '#ffd54a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  [
    [176, 188, 256, 214, 340, 182],
    [146, 286, 256, 322, 372, 280],
    [112, 412, 256, 454, 404, 408],
  ].forEach(([x1, y1, cx, cy, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  });

  // ornaments
  const orn = [
    [236, 150, '#ff3b3b'], [282, 176, '#4aa8ff'], [206, 244, '#ffd54a'], [300, 250, '#ff3b3b'],
    [256, 282, '#b36bff'], [172, 340, '#4aa8ff'], [338, 346, '#ffd54a'], [250, 360, '#ff3b3b'],
    [128, 410, '#ffd54a'], [210, 404, '#b36bff'], [304, 408, '#4aa8ff'], [388, 410, '#ff3b3b'],
  ];
  orn.forEach(([x, y, c]) => sphere(ctx, x, y, 11, '#ffffff', c));

  star(ctx, 256, 52, 34, 15, '#ffd23f');
}

export function drawReindeer(ctx) {
  const antler = '#e2c08f';
  [-1, 1].forEach((s) => {
    const x = (v) => 256 + s * v;
    line(ctx, x(70), 170, x(104), 70, antler, 12);
    line(ctx, x(104), 70, x(88), 22, antler, 10);
    line(ctx, x(98), 96, x(150), 66, antler, 10);
    line(ctx, x(150), 66, x(166), 28, antler, 8);
    line(ctx, x(88), 126, x(142), 128, antler, 9);
    line(ctx, x(104), 70, x(132), 30, antler, 8);
  });

  // ears
  [-1, 1].forEach((s) => {
    ctx.save();
    ctx.translate(256 + s * 112, 196);
    ctx.rotate(s * 0.5);
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a88a';
    ctx.beginPath();
    ctx.ellipse(0, 4, 11, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // neck + chest
  const neck = ctx.createLinearGradient(0, 330, 0, 500);
  neck.addColorStop(0, '#8b5a2b');
  neck.addColorStop(1, '#6a4020');
  ctx.fillStyle = neck;
  ctx.beginPath();
  ctx.ellipse(256, 470, 84, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 214, 330, 84, 120, 20, '#8b5a2b');
  // collar + bells
  roundRect(ctx, 196, 438, 120, 16, 8, '#d62839');
  circle(ctx, 256, 462, 11, '#ffd23f');

  // head
  const head = ctx.createRadialGradient(236, 230, 20, 256, 260, 118);
  head.addColorStop(0, '#b27a43');
  head.addColorStop(1, '#7d4f27');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.ellipse(256, 262, 96, 108, 0, 0, Math.PI * 2);
  ctx.fill();

  // muzzle
  ctx.fillStyle = '#d8ab78';
  ctx.beginPath();
  ctx.ellipse(256, 336, 58, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  [-1, 1].forEach((s) => {
    circle(ctx, 256 + s * 40, 244, 17, '#ffffff');
    circle(ctx, 256 + s * 40, 247, 9, '#15151c');
  });

  // glowing red nose
  circle(ctx, 256, 352, 34, 'rgba(255,60,60,0.35)');
  sphere(ctx, 256, 352, 25, '#ff8a8a', '#e01616');
}

export function drawGift(ctx) {
  const body = ctx.createLinearGradient(0, 240, 0, 460);
  body.addColorStop(0, '#e22b3b');
  body.addColorStop(1, '#b3121f');
  roundRect(ctx, 104, 236, 304, 224, 8, body);
  roundRect(ctx, 86, 192, 340, 62, 8, '#c4182a');

  // ribbon
  ctx.fillStyle = '#ffc83d';
  ctx.fillRect(230, 192, 52, 268);
  ctx.fillRect(104, 322, 304, 42);
  ctx.fillStyle = '#ffdf7a';
  ctx.fillRect(230, 192, 14, 268);

  // bow
  [-1, 1].forEach((s) => {
    ctx.save();
    ctx.translate(256 + s * 52, 156);
    ctx.rotate(s * 0.45);
    ctx.strokeStyle = '#ffc83d';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
  sphere(ctx, 256, 186, 26, '#ffe9a0', '#ffb300');
}

export function drawSnowflake(ctx) {
  const cx = 256;
  const cy = 256;
  ctx.save();
  ctx.translate(cx, cy);
  for (let a = 0; a < 6; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI) / 3);
    line(ctx, 0, 0, 0, -214, '#b8f1ff', 14);
    [[-70, 62], [-120, 48], [-166, 32]].forEach(([y, len]) => {
      line(ctx, 0, y, -len * 0.8, y - len * 0.7, '#7fdcff', 9);
      line(ctx, 0, y, len * 0.8, y - len * 0.7, '#7fdcff', 9);
    });
    circle(ctx, 0, -214, 11, '#ffffff');
    ctx.restore();
  }
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 50);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#8fe3ff');
  circle(ctx, 0, 0, 44, g);
  ctx.restore();
}

export function drawSleigh(ctx, cw) {
  // greeting
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 700 104px Georgia, "Times New Roman", serif';
  ctx.fillText('Merry Christmas', cw / 2, 86);

  // reindeer harness line
  line(ctx, 612, 326, 770, 318, '#ffd23f', 4);

  // sleigh body
  const g = ctx.createLinearGradient(0, 290, 0, 420);
  g.addColorStop(0, '#e2283f');
  g.addColorStop(1, '#a50f24');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(214, 300);
  ctx.quadraticCurveTo(226, 410, 318, 412);
  ctx.lineTo(556, 412);
  ctx.quadraticCurveTo(628, 400, 640, 318);
  ctx.quadraticCurveTo(540, 340, 440, 322);
  ctx.quadraticCurveTo(330, 304, 214, 300);
  ctx.fill();
  line(ctx, 232, 372, 628, 372, '#ffd23f', 7);

  // runner
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(206, 448);
  ctx.lineTo(600, 448);
  ctx.quadraticCurveTo(668, 448, 668, 396);
  ctx.stroke();
  line(ctx, 300, 412, 300, 448, '#ffd23f', 7);
  line(ctx, 520, 412, 520, 448, '#ffd23f', 7);

  // sack of gifts
  sphere(ctx, 280, 292, 58, '#c4915a', '#8a5c2d');
  roundRect(ctx, 252, 224, 56, 46, 6, '#2bb673');
  roundRect(ctx, 304, 238, 44, 40, 6, '#3d8bff');

  // Santa
  sphere(ctx, 440, 292, 62, '#f0384e', '#b3122a');
  roundRect(ctx, 384, 318, 112, 14, 6, '#15151c');
  circle(ctx, 440, 325, 9, '#ffd23f');
  circle(ctx, 440, 214, 33, '#f6cba2');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(440, 238, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 428, 210, 4, '#15151c');
  circle(ctx, 452, 210, 4, '#15151c');
  polygon(ctx, [[404, 192], [478, 192], [492, 122]], '#e2283f');
  roundRect(ctx, 400, 184, 82, 16, 8, '#ffffff');
  circle(ctx, 494, 118, 12, '#ffffff');

  // reindeer
  const brown = '#a8672e';
  [[790, 350, 776, 430], [830, 350, 850, 418], [902, 336, 936, 404], [938, 330, 982, 392]].forEach(
    ([x1, y1, x2, y2]) => line(ctx, x1, y1, x2, y2, brown, 14)
  );
  ctx.fillStyle = brown;
  ctx.beginPath();
  ctx.ellipse(860, 312, 94, 44, -0.08, 0, Math.PI * 2);
  ctx.fill();
  line(ctx, 930, 288, 980, 232, brown, 30);
  circle(ctx, 996, 218, 30, brown);
  circle(ctx, 1020, 226, 12, '#e01616');
  circle(ctx, 1000, 208, 4, '#15151c');
  line(ctx, 772, 300, 740, 330, '#f6e7c9', 10);
  line(ctx, 988, 190, 972, 140, '#e2c08f', 7);
  line(ctx, 972, 140, 952, 120, '#e2c08f', 6);
  line(ctx, 972, 140, 998, 118, '#e2c08f', 6);
  line(ctx, 1004, 192, 1006, 146, '#e2c08f', 7);
  line(ctx, 1006, 146, 1020, 122, '#e2c08f', 6);
}
