// Crisp, colourful "built" particle pictures.
//
// Every figure is a list of PARTS (a snowman = 3 balls, 2 arms, scarf, hat, face, buttons;
// a gift = each box face, each ribbon strip, each bow loop ...). Each part is drawn on a 2D
// canvas, sampled into coloured particles, and given its own start offset and delay, so the
// figure is assembled piece by piece instead of dots just drifting to their places.

const DIRS = [
  [-3.2, 0.2, 0],
  [3.2, -0.2, 0],
  [0.4, 3.0, 0],
  [-0.4, -3.0, 0],
  [-2.6, 2.2, 0.8],
  [2.6, -2.2, 0.8],
  [2.8, 2.0, -0.6],
  [-2.8, -2.0, -0.6],
];

function makeCtx(cw, ch) {
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  return canvas.getContext('2d', { willReadFrequently: true });
}

export function sampleParts(spec, { count, rand, targetH = 3.9, maxW = 6.2, depth = 0.06 }) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const delays = new Float32Array(count);
  const offsets = new Float32Array(count * 3);
  const result = { positions: pos, colors: col, delays, offsets };
  if (typeof document === 'undefined') return result;

  const { cw = 512, ch = 512, parts } = spec;
  const ctx = makeCtx(cw, ch);
  const owner = new Int16Array(cw * ch).fill(-1);
  const rgb = new Uint8Array(cw * ch * 3);

  // Later parts sit on top of earlier ones, so every pixel belongs to exactly one part.
  parts.forEach((part, pi) => {
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    part.draw(ctx, cw, ch);
    ctx.restore();
    const data = ctx.getImageData(0, 0, cw, ch).data;
    for (let i = 0; i < cw * ch; i++) {
      if (data[i * 4 + 3] > 120) {
        owner[i] = pi;
        rgb[i * 3] = data[i * 4];
        rgb[i * 3 + 1] = data[i * 4 + 1];
        rgb[i * 3 + 2] = data[i * 4 + 2];
      }
    }
  });

  let minX = cw;
  let maxX = 0;
  let minY = ch;
  let maxY = 0;
  const lists = parts.map(() => []);
  for (let i = 0; i < cw * ch; i++) {
    const o = owner[i];
    if (o < 0) continue;
    lists[o].push(i);
    const x = i % cw;
    const y = Math.floor(i / cw);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const total = lists.reduce((a, l) => a + l.length, 0);
  if (total === 0) return result;

  // Auto-fit and centre the whole figure on screen.
  const scale = Math.min(targetH / (maxY - minY + 1), maxW / (maxX - minX + 1));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  // Particles per part, proportional to its area (keeps dot density even).
  const counts = lists.map((l) => Math.floor((l.length / total) * count));
  let rest = count - counts.reduce((a, b) => a + b, 0);
  for (let k = 0; rest > 0; k = (k + 1) % counts.length) {
    if (lists[k].length > 0) {
      counts[k] += 1;
      rest -= 1;
    }
  }

  const step = Math.min(0.42, 3.4 / parts.length);
  let n = 0;
  parts.forEach((part, pi) => {
    const list = lists[pi];
    if (list.length === 0) return;
    const from = part.from || DIRS[pi % DIRS.length];
    const delay = 0.55 + pi * step;
    for (let j = 0; j < counts[pi]; j++) {
      const idx = list[Math.floor(rand() * list.length)];
      const x = idx % cw;
      const y = Math.floor(idx / cw);
      const i3 = n * 3;
      pos[i3] = (x + rand() - 0.5 - cx) * scale;
      pos[i3 + 1] = (cy - (y + rand() - 0.5)) * scale;
      pos[i3 + 2] = (rand() - 0.5) * depth + (part.z || 0);
      col[i3] = rgb[idx * 3] / 255;
      col[i3 + 1] = rgb[idx * 3 + 1] / 255;
      col[i3 + 2] = rgb[idx * 3 + 2] / 255;
      delays[n] = delay + rand() * 0.12;
      offsets[i3] = from[0];
      offsets[i3 + 1] = from[1];
      offsets[i3 + 2] = from[2];
      n += 1;
    }
  });
  return result;
}

/* ---------------------------- drawing helpers ---------------------------- */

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

function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

/* --------------------------------- shapes -------------------------------- */

export function snowmanSpec() {
  const twig = '#8a5a2b';
  return {
    parts: [
      { draw: (c) => sphere(c, 256, 398, 106, '#ffffff', '#9cc9ee'), from: [0, -3.2, 0] },
      { draw: (c) => sphere(c, 256, 272, 80, '#ffffff', '#a8d0f0'), from: [-3.2, -0.6, 0.4] },
      { draw: (c) => sphere(c, 256, 166, 58, '#ffffff', '#b2d7f3'), from: [3.2, 0.6, 0.4] },
      {
        draw: (c) => {
          line(c, 176, 266, 62, 214, twig, 8);
          line(c, 62, 214, 38, 180, twig, 6);
          line(c, 62, 214, 30, 226, twig, 6);
        },
        from: [-3.6, 0.4, 0],
      },
      {
        draw: (c) => {
          line(c, 336, 266, 450, 214, twig, 8);
          line(c, 450, 214, 474, 180, twig, 6);
          line(c, 450, 214, 482, 226, twig, 6);
        },
        from: [3.6, 0.4, 0],
      },
      {
        draw: (c) => {
          roundRect(c, 196, 208, 120, 28, 12, '#d62839');
          c.fillStyle = '#ffffff';
          for (let x = 208; x < 306; x += 28) c.fillRect(x, 208, 8, 28);
          polygon(c, [[290, 230], [322, 236], [330, 300], [298, 296]], '#d62839');
          c.fillStyle = '#ffffff';
          c.fillRect(294, 258, 34, 8);
        },
        from: [0, 2.6, 0.6],
      },
      {
        draw: (c) => {
          roundRect(c, 204, 58, 104, 56, 6, '#1b1b25');
          roundRect(c, 182, 104, 148, 16, 8, '#1b1b25');
          c.fillStyle = '#d62839';
          c.fillRect(204, 92, 104, 12);
        },
        from: [0, 3.6, 0],
      },
      {
        draw: (c) => {
          circle(c, 236, 156, 6.5, '#15151c');
          circle(c, 276, 156, 6.5, '#15151c');
          polygon(c, [[256, 168], [304, 178], [256, 186]], '#ff8a1f');
          for (let i = 0; i < 5; i++) {
            const a = Math.PI * (0.2 + i * 0.15);
            circle(c, 256 + Math.cos(a) * 26, 188 + Math.sin(a) * 12, 3.2, '#15151c');
          }
        },
        from: [0, 0.4, 3.0],
      },
      {
        draw: (c) => {
          circle(c, 256, 252, 7.5, '#15151c');
          circle(c, 256, 288, 7.5, '#15151c');
          circle(c, 256, 324, 7.5, '#15151c');
        },
        from: [0, -1.2, 3.0],
      },
    ],
  };
}

export function treeSpec() {
  const tiers = [
    [[256, 64], [160, 206], [352, 206]],
    [[256, 128], [126, 304], [386, 304]],
    [[256, 212], [92, 430], [420, 430]],
  ];
  const tier = (i) => (c) => {
    const t = tiers[i];
    const g = c.createLinearGradient(0, t[0][1], 0, t[1][1]);
    g.addColorStop(0, '#2bd06a');
    g.addColorStop(1, i === 2 ? '#0c7a3b' : '#12974a');
    polygon(c, t, g);
  };
  const garland = (x1, y1, cx, cy, x2, y2) => (c) => {
    c.strokeStyle = '#ffd54a';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx, cy, x2, y2);
    c.stroke();
  };
  const ornaments = (list) => (c) => list.forEach(([x, y, col]) => sphere(c, x, y, 11, '#ffffff', col));
  return {
    parts: [
      { draw: (c) => roundRect(c, 232, 432, 48, 54, 4, '#7a4a21'), from: [0, -3.2, 0] },
      { draw: tier(2), from: [-3.6, -0.4, 0] },
      { draw: garland(112, 412, 256, 454, 404, 408), from: [3.4, -1.6, 0.6] },
      { draw: ornaments([[128, 410, '#ffd54a'], [210, 404, '#b36bff'], [304, 408, '#4aa8ff'], [388, 410, '#ff3b3b'], [250, 360, '#ff3b3b']]), from: [-2.4, -2.4, 2.4] },
      { draw: tier(1), from: [3.6, 0.2, 0] },
      { draw: garland(146, 286, 256, 322, 372, 280), from: [-3.4, 1.0, 0.6] },
      { draw: ornaments([[172, 340, '#4aa8ff'], [338, 346, '#ffd54a'], [206, 244, '#ffd54a'], [300, 250, '#ff3b3b'], [256, 282, '#b36bff']]), from: [2.4, -1.2, 2.4] },
      { draw: tier(0), from: [-3.4, 1.8, 0] },
      { draw: garland(176, 188, 256, 214, 340, 182), from: [3.4, 2.0, 0.6] },
      { draw: ornaments([[236, 150, '#ff3b3b'], [282, 176, '#4aa8ff']]), from: [0, 1.6, 2.6] },
      { draw: (c) => star(c, 256, 52, 34, 15, '#ffd23f'), from: [0, 4.2, 0] },
    ],
  };
}

export function reindeerSpec() {
  const antler = '#e2c08f';
  const antlers = (s) => (c) => {
    const x = (v) => 256 + s * v;
    line(c, x(70), 170, x(104), 70, antler, 12);
    line(c, x(104), 70, x(88), 22, antler, 10);
    line(c, x(98), 96, x(150), 66, antler, 10);
    line(c, x(150), 66, x(166), 28, antler, 8);
    line(c, x(88), 126, x(142), 128, antler, 9);
    line(c, x(104), 70, x(132), 30, antler, 8);
  };
  const ear = (s) => (c) => {
    c.save();
    c.translate(256 + s * 112, 196);
    c.rotate(s * 0.5);
    ellipse(c, 0, 0, 22, 44, 0, '#8b5a2b');
    ellipse(c, 0, 4, 11, 28, 0, '#e8a88a');
    c.restore();
  };
  return {
    parts: [
      {
        draw: (c) => {
          const neck = c.createLinearGradient(0, 330, 0, 500);
          neck.addColorStop(0, '#8b5a2b');
          neck.addColorStop(1, '#6a4020');
          ellipse(c, 256, 470, 84, 56, 0, neck);
          roundRect(c, 214, 330, 84, 120, 20, '#8b5a2b');
        },
        from: [0, -3.2, 0],
      },
      {
        draw: (c) => {
          roundRect(c, 196, 438, 120, 16, 8, '#d62839');
          circle(c, 256, 462, 11, '#ffd23f');
        },
        from: [0, -2.4, 2.0],
      },
      { draw: ear(-1), from: [-3.4, 1.0, 0] },
      { draw: ear(1), from: [3.4, 1.0, 0] },
      {
        draw: (c) => {
          const head = c.createRadialGradient(236, 230, 20, 256, 260, 118);
          head.addColorStop(0, '#b27a43');
          head.addColorStop(1, '#7d4f27');
          ellipse(c, 256, 262, 96, 108, 0, head);
        },
        from: [0, 3.0, 0],
      },
      { draw: (c) => ellipse(c, 256, 336, 58, 46, 0, '#d8ab78'), from: [0, -1.6, 2.2] },
      {
        draw: (c) => {
          [-1, 1].forEach((s) => {
            circle(c, 256 + s * 40, 244, 17, '#ffffff');
            circle(c, 256 + s * 40, 247, 9, '#15151c');
          });
        },
        from: [0, 1.0, 3.0],
      },
      {
        draw: (c) => {
          circle(c, 256, 352, 34, 'rgba(255,60,60,0.35)');
          sphere(c, 256, 352, 25, '#ff8a8a', '#e01616');
        },
        from: [0, -0.4, 3.4],
      },
      { draw: antlers(-1), from: [-3.4, 2.4, 0] },
      { draw: antlers(1), from: [3.4, 2.4, 0] },
    ],
  };
}

// Gift drawn as a 3D box: front face, right side face and top face are separate pieces,
// plus the ribbon strips on each face, and the bow.
export function giftSpec() {
  const DX = 64;
  const DY = -44;
  const x0 = 112;
  const x1 = 336;
  const y0 = 268;
  const y1 = 462;
  const lx0 = 98;
  const lx1 = 350;
  const ly0 = 222;
  const ly1 = 272;
  const frontRed = (c) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#e22b3b');
    g.addColorStop(1, '#c0182a');
    return g;
  };
  const gold = '#ffc83d';
  const goldSide = '#d99a1a';
  const goldTop = '#ffe27a';
  const midX = (x0 + x1) / 2;
  return {
    parts: [
      { draw: (c) => c.fillRect && (c.fillStyle = frontRed(c), c.fillRect(x0, y0, x1 - x0, y1 - y0)), from: [0, -3.2, 0] },
      {
        draw: (c) => polygon(c, [[x1, y0], [x1 + DX, y0 + DY], [x1 + DX, y1 + DY], [x1, y1]], '#8f0f1d'),
        from: [3.6, -0.4, 0],
      },
      { draw: (c) => (c.fillStyle = '#d01a2c', c.fillRect(lx0, ly0, lx1 - lx0, ly1 - ly0)), from: [-3.6, 1.0, 0] },
      {
        draw: (c) => polygon(c, [[lx1, ly0], [lx1 + DX, ly0 + DY], [lx1 + DX, ly1 + DY], [lx1, ly1]], '#7a0a17'),
        from: [3.6, 1.6, 0],
      },
      {
        draw: (c) => polygon(c, [[lx0, ly0], [lx0 + DX, ly0 + DY], [lx1 + DX, ly0 + DY], [lx1, ly0]], '#f45a69'),
        from: [0, 3.4, 0],
      },
      { draw: (c) => (c.fillStyle = gold, c.fillRect(midX - 26, ly0, 52, y1 - ly0)), from: [-1.6, -3.0, 1.0] },
      { draw: (c) => (c.fillStyle = gold, c.fillRect(x0, 340, x1 - x0, 40)), from: [-3.8, -1.0, 1.0] },
      {
        draw: (c) => polygon(c, [[x1, 340], [x1 + DX, 340 + DY], [x1 + DX, 380 + DY], [x1, 380]], goldSide),
        from: [3.8, -1.4, 1.0],
      },
      {
        draw: (c) =>
          polygon(c, [[midX - 26, ly0], [midX - 26 + DX, ly0 + DY], [midX + 26 + DX, ly0 + DY], [midX + 26, ly0]], goldTop),
        from: [0, 3.8, 1.0],
      },
      {
        draw: (c) => {
          c.strokeStyle = gold;
          c.lineWidth = 20;
          c.save();
          c.translate(214, 150);
          c.rotate(-0.45);
          c.beginPath();
          c.ellipse(0, 0, 54, 34, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        },
        from: [-3.4, 3.0, 0.6],
      },
      {
        draw: (c) => {
          c.strokeStyle = gold;
          c.lineWidth = 20;
          c.save();
          c.translate(310, 150);
          c.rotate(0.45);
          c.beginPath();
          c.ellipse(0, 0, 54, 34, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        },
        from: [3.4, 3.0, 0.6],
      },
      { draw: (c) => sphere(c, 262, 186, 26, '#ffe9a0', '#ffb300'), from: [0, 1.0, 3.4] },
    ],
  };
}

export function snowflakeSpec() {
  const arm = (a) => (c) => {
    c.translate(256, 256);
    c.rotate((a * Math.PI) / 3);
    line(c, 0, 0, 0, -214, '#b8f1ff', 14);
    [[-70, 62], [-120, 48], [-166, 32]].forEach(([y, len]) => {
      line(c, 0, y, -len * 0.8, y - len * 0.7, '#7fdcff', 9);
      line(c, 0, y, len * 0.8, y - len * 0.7, '#7fdcff', 9);
    });
    circle(c, 0, -214, 11, '#ffffff');
  };
  const parts = [];
  for (let a = 0; a < 6; a++) {
    const ang = (a * Math.PI) / 3 - Math.PI / 2;
    parts.push({ draw: arm(a), from: [Math.cos(ang) * 3.4, -Math.sin(ang) * 3.4, 0] });
  }
  parts.push({
    draw: (c) => {
      const g = c.createRadialGradient(256, 256, 4, 256, 256, 50);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#8fe3ff');
      circle(c, 256, 256, 44, g);
    },
    from: [0, 0, 3.6],
  });
  return { parts };
}

export function sleighSpec() {
  const brown = '#a8672e';
  return {
    cw: 1024,
    ch: 512,
    parts: [
      {
        draw: (c) => {
          c.strokeStyle = '#ffd23f';
          c.lineWidth = 9;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(206, 448);
          c.lineTo(600, 448);
          c.quadraticCurveTo(668, 448, 668, 396);
          c.stroke();
          line(c, 300, 412, 300, 448, '#ffd23f', 7);
          line(c, 520, 412, 520, 448, '#ffd23f', 7);
        },
        from: [-3.4, -2.0, 0],
      },
      {
        draw: (c) => {
          const g = c.createLinearGradient(0, 290, 0, 420);
          g.addColorStop(0, '#e2283f');
          g.addColorStop(1, '#a50f24');
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(214, 300);
          c.quadraticCurveTo(226, 410, 318, 412);
          c.lineTo(556, 412);
          c.quadraticCurveTo(628, 400, 640, 318);
          c.quadraticCurveTo(540, 340, 440, 322);
          c.quadraticCurveTo(330, 304, 214, 300);
          c.fill();
          line(c, 232, 372, 628, 372, '#ffd23f', 7);
        },
        from: [-3.8, 0.4, 0],
      },
      {
        draw: (c) => {
          sphere(c, 280, 292, 58, '#c4915a', '#8a5c2d');
          roundRect(c, 252, 224, 56, 46, 6, '#2bb673');
          roundRect(c, 304, 238, 44, 40, 6, '#3d8bff');
        },
        from: [-3.0, 2.4, 1.0],
      },
      {
        draw: (c) => {
          sphere(c, 440, 292, 62, '#f0384e', '#b3122a');
          roundRect(c, 384, 318, 112, 14, 6, '#15151c');
          circle(c, 440, 325, 9, '#ffd23f');
        },
        from: [0, -3.0, 0.8],
      },
      {
        draw: (c) => {
          circle(c, 440, 214, 33, '#f6cba2');
          ellipse(c, 440, 238, 34, 28, 0, '#ffffff');
          circle(c, 428, 210, 4, '#15151c');
          circle(c, 452, 210, 4, '#15151c');
        },
        from: [0, 3.0, 0.8],
      },
      {
        draw: (c) => {
          polygon(c, [[404, 192], [478, 192], [492, 122]], '#e2283f');
          roundRect(c, 400, 184, 82, 16, 8, '#ffffff');
          circle(c, 494, 118, 12, '#ffffff');
        },
        from: [0, 3.8, 0],
      },
      { draw: (c) => line(c, 612, 326, 770, 318, '#ffd23f', 4), from: [0, -1.2, 0] },
      {
        draw: (c) => {
          [[790, 350, 776, 430], [830, 350, 850, 418]].forEach(([x1, y1, x2, y2]) => line(c, x1, y1, x2, y2, brown, 14));
        },
        from: [3.6, -2.4, 0],
      },
      {
        draw: (c) => {
          [[902, 336, 936, 404], [938, 330, 982, 392]].forEach(([x1, y1, x2, y2]) => line(c, x1, y1, x2, y2, brown, 14));
          ellipse(c, 860, 312, 94, 44, -0.08, brown);
          line(c, 772, 300, 740, 330, '#f6e7c9', 10);
        },
        from: [3.8, 0.6, 0],
      },
      {
        draw: (c) => {
          line(c, 930, 288, 980, 232, brown, 30);
          circle(c, 996, 218, 30, brown);
          circle(c, 1020, 226, 12, '#e01616');
          circle(c, 1000, 208, 4, '#15151c');
        },
        from: [3.4, 2.8, 0.6],
      },
      {
        draw: (c) => {
          const a = '#e2c08f';
          line(c, 988, 190, 972, 140, a, 7);
          line(c, 972, 140, 952, 120, a, 6);
          line(c, 972, 140, 998, 118, a, 6);
          line(c, 1004, 192, 1006, 146, a, 7);
          line(c, 1006, 146, 1020, 122, a, 6);
        },
        from: [3.0, 3.6, 0],
      },
      {
        draw: (c) => {
          c.fillStyle = '#ffd98a';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = 'italic 700 104px Georgia, "Times New Roman", serif';
          c.fillText('Merry Christmas', 512, 86);
        },
        from: [0, 3.6, 0],
      },
    ],
  };
}
