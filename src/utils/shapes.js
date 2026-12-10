// Procedural 3D Particle Formation Generators for Hand Particles 2027
// Every generator fills Float32Array buffers of length (count * 3) for positions and RGB colors (0..1).

import {
  sampleDrawing,
  drawSnowman,
  drawTree,
  drawReindeer,
  drawGift,
  drawSnowflake,
  drawSleigh,
} from './artShapes';

export const SHAPE_CATALOG = [
  {
    id: 'intro2027',
    name: 'Merry Christmas 2027',
    pack: 'holiday',
    gesture: 'Intro Formation',
    badge: '✨',
    description: 'Glowing 3D particle dots spelling Merry Christmas 2027',
  },
  // Core Holiday Pack (Finger-Count & Gesture Mapped)
  {
    id: 'magic',
    name: 'Wizard Magic',
    pack: 'holiday',
    gesture: 'Point with index finger',
    badge: '🪄',
    description: 'Magic dust everywhere; your pointing finger is a wand the dots orbit around',
  },
  {
    id: 'trail',
    name: 'Midnight Trail',
    pack: 'holiday',
    gesture: 'Idle / No Hand',
    badge: '0',
    description: 'Glowing curved stardust ribbon swirling in deep space',
  },
  {
    id: 'snowman',
    name: 'Snowman',
    pack: 'holiday',
    gesture: 'Thumb out (1 finger)',
    badge: '1',
    description: 'Snowman with carrot nose, scarf, buttons, and top hat',
  },
  {
    id: 'tree',
    name: 'Christmas Tree',
    pack: 'holiday',
    gesture: '2 Fingers',
    badge: '2',
    description: 'Pine boughs with golden spiral garland, ornaments, and star',
  },
  {
    id: 'reindeer',
    name: 'Rudolph Reindeer',
    pack: 'holiday',
    gesture: '3 Fingers',
    badge: '3',
    description: 'Sculpted reindeer bust with branching antlers and glowing red nose',
  },
  {
    id: 'gift',
    name: 'Gift Box',
    pack: 'holiday',
    gesture: '4 Fingers',
    badge: '4',
    description: 'Crimson wrapped present with golden satin ribbon and 3D bow',
  },
  {
    id: 'snowflake',
    name: 'Crystal Snowflake',
    pack: 'holiday',
    gesture: '5 Fingers (Open)',
    badge: '5',
    description: '6-pointed geometric snowflake emerging from a frost cloud',
  },
  {
    id: 'sleigh',
    name: 'Santa Sleigh & Merry Christmas',
    pack: 'holiday',
    gesture: 'Fist',
    badge: '✊',
    description: 'Leaping reindeer, sleigh silhouette, stardust trail & Merry Christmas',
  },

  // Extra 2027 & Cosmos Pack
  {
    id: 'year2027',
    name: '2027 Spatial',
    pack: 'extra',
    gesture: 'Pack / Key 6',
    badge: '27',
    description: '3D volumetric 2027 typography with celebratory sparkles',
  },
  {
    id: 'saturn',
    name: 'Saturn Rings',
    pack: 'extra',
    gesture: 'Pack / Key 7',
    badge: '🪐',
    description: 'Golden-amber planet core with tilted icy rings and Cassini gap',
  },
  {
    id: 'galaxy',
    name: 'Spiral Galaxy',
    pack: 'extra',
    gesture: 'Pack / Key 8',
    badge: '🌌',
    description: '4-arm logarithmic spiral galaxy with luminous core',
  },
  {
    id: 'heart',
    name: 'Aurora Heart',
    pack: 'extra',
    gesture: 'Pack / Key 9',
    badge: '♥',
    description: 'Volumetric 3D parametric heart with ruby-gold shimmer',
  },
  {
    id: 'fireworks',
    name: 'Fireworks Burst',
    pack: 'extra',
    gesture: 'Combo / Key F',
    badge: '🎆',
    description: 'Ascending rocket trail and multi-shell chrysanthemum bursts',
  },
  {
    id: 'customText',
    name: 'Custom 3D Text',
    pack: 'extra',
    gesture: 'Custom Input',
    badge: 'Aa',
    description: 'Type any holiday greeting or name in 3D particles',
  },
];

// Deterministic fast PRNG for consistent, crisp shapes
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setPoint(pos, col, idx, x, y, z, r, g, b) {
  const i3 = idx * 3;
  pos[i3] = x;
  pos[i3 + 1] = y;
  pos[i3 + 2] = z;
  col[i3] = r;
  col[i3 + 1] = g;
  col[i3 + 2] = b;
}

function sampleSphereSurface(rand, cx, cy, cz, radius, thickness = 0.08) {
  const u = rand() * 2 - 1;
  const theta = rand() * Math.PI * 2;
  const r = radius * (1 - thickness * rand());
  const s = Math.sqrt(Math.max(0, 1 - u * u));
  return [
    cx + r * s * Math.cos(theta),
    cy + r * u,
    cz + r * s * Math.sin(theta),
  ];
}

// Sample 2D text from an offscreen canvas into 3D extruded particle coordinates
function sampleTextPoints(lines, options = {}) {
  const {
    width = 900,
    height = 360,
    fontSize = 110,
    fontFamily = '700 {SIZE}px "Space Grotesk", "Inter", sans-serif',
    scaleX = 5.4,
    scaleY = 2.2,
    depth = 0.28,
    offsetY = 0,
  } = options;

  if (typeof document === 'undefined') {
    return [];
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fontFamily.replace('{SIZE}', String(fontSize));

  const lineHeight = fontSize * 1.12;
  const startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineHeight);
  });

  const img = ctx.getImageData(0, 0, width, height).data;
  const pts = [];
  const step = 3;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = img[(y * width + x) * 4 + 3];
      if (alpha > 110) {
        const nx = (x / width - 0.5) * scaleX;
        const ny = (0.5 - y / height) * scaleY + offsetY;
        pts.push([nx, ny, depth]);
      }
    }
  }
  return pts;
}

// 0. Midnight Trail (Swirling glowing 3D ribbon)
function generateTrail(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 4.5;
    const spread = 0.14 + 0.18 * Math.sin(t * 1.7);
    const angle = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.6) * spread;

    const cx = Math.sin(t * 0.85) * 2.5 + Math.cos(t * 0.35) * 0.7;
    const cy = Math.sin(t * 1.35) * 1.15 + (t / (Math.PI * 4.5) - 0.5) * 1.1;
    const cz = Math.cos(t * 0.85) * 1.4;

    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    const z = cz + (rand() - 0.5) * spread;

    const mix = (Math.sin(t * 0.7) + 1) * 0.5;
    const r = 0.25 + 0.75 * mix;
    const g = 0.72 + 0.22 * (1 - Math.abs(mix - 0.5));
    const b = 1.0 - 0.45 * mix;
    setPoint(pos, col, i, x, y, z, r, g, b);
  }
  return { positions: pos, colors: col };
}

// 1-6. Crisp "particle pictures" drawn on a 2D canvas and sampled into particles.
function art(draw, count, rand, opts = {}) {
  return sampleDrawing(draw, { count, rand, ...opts });
}
const generateSnowman = (count, rand) => art(drawSnowman, count, rand, { worldH: 3.9, yOffset: -0.3 });
const generateTree = (count, rand) => art(drawTree, count, rand, { worldH: 4.0, yOffset: -0.3 });
const generateReindeer = (count, rand) => art(drawReindeer, count, rand, { worldH: 3.9, yOffset: -0.3 });
const generateGift = (count, rand) => art(drawGift, count, rand, { worldH: 3.7, yOffset: -0.3 });
const generateSnowflake = (count, rand) => art(drawSnowflake, count, rand, { worldH: 3.7, yOffset: -0.25 });
const generateSleigh = (count, rand) =>
  art((ctx, cw) => drawSleigh(ctx, cw), count, rand, { cw: 1024, ch: 512, worldH: 3.1, yOffset: -0.2 });

// Magic dust: glowing motes scattered across the whole screen (the wizard's playground).
function generateMagic(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [
    [1.0, 0.84, 0.4],
    [0.75, 0.55, 1.0],
    [0.45, 0.9, 1.0],
    [1.0, 0.95, 0.85],
  ];
  for (let i = 0; i < count; i++) {
    const c = palette[Math.floor(rand() * palette.length)];
    const k = 0.55 + rand() * 0.45;
    setPoint(
      pos,
      col,
      i,
      (rand() - 0.5) * 13,
      (rand() - 0.5) * 7.2,
      (rand() - 0.5) * 4 - 0.4,
      c[0] * k,
      c[1] * k,
      c[2] * k
    );
  }
  return { positions: pos, colors: col };
}

// 7. 2027 Spatial Typography
function generate2027(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const textPts = sampleTextPoints(['2027'], {
    width: 820,
    height: 300,
    fontSize: 190,
    scaleX: 5.2,
    scaleY: 2.1,
    depth: 0.42,
    offsetY: 0,
  });

  for (let i = 0; i < count; i++) {
    if (i < count * 0.82 && textPts.length > 0) {
      const pt = textPts[Math.floor(rand() * textPts.length)];
      const mix = (pt[0] + 2.6) / 5.2;
      setPoint(
        pos,
        col,
        i,
        pt[0] + (rand() - 0.5) * 0.03,
        pt[1] + (rand() - 0.5) * 0.03,
        (rand() - 0.5) * pt[2],
        0.2 + 0.8 * mix,
        0.82 - 0.2 * Math.abs(mix - 0.5),
        1.0 - 0.55 * mix
      );
    } else {
      // Celebratory orbital sparkles
      const a = rand() * Math.PI * 2;
      const r = 1.8 + rand() * 1.4;
      setPoint(
        pos,
        col,
        i,
        Math.cos(a) * r,
        (rand() - 0.5) * 2.2,
        Math.sin(a) * r * 0.6,
        1.0,
        0.84,
        0.28
      );
    }
  }
  return { positions: pos, colors: col };
}

// 8. Saturn with Tilted Rings
function generateSaturn(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tilt = 0.44;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  for (let i = 0; i < count; i++) {
    let x, y, z, r, g, b;
    if (rand() < 0.45) {
      // Oblate planet core
      const [sx, sy, sz] = sampleSphereSurface(rand, 0, 0, 0, 1.05, 0.18);
      x = sx;
      y = sy * 0.88;
      z = sz;
      const band = Math.sin(y * 10) * 0.15;
      r = 0.96 + band * 0.2;
      g = 0.72 + band * 0.3;
      b = 0.38;
    } else {
      // Rings with Cassini division
      const bandPick = rand();
      const ringR = bandPick < 0.55 ? 1.38 + rand() * 0.52 : 2.04 + rand() * 0.52;
      const a = rand() * Math.PI * 2;
      x = Math.cos(a) * ringR;
      y = (rand() - 0.5) * 0.04;
      z = Math.sin(a) * ringR;
      const icy = (ringR - 1.38) / 1.2;
      r = 0.75 + 0.22 * (1 - icy);
      g = 0.85 + 0.1 * icy;
      b = 0.98;
    }
    // Apply axial tilt
    const ty = y * ct - z * st;
    const tz = y * st + z * ct;
    setPoint(pos, col, i, x, ty, tz, r, g, b);
  }
  return { positions: pos, colors: col };
}

// 9. 4-Arm Spiral Galaxy
function generateGalaxy(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const arms = 4;

  for (let i = 0; i < count; i++) {
    const arm = i % arms;
    const r = Math.pow(rand(), 1.2) * 2.7;
    const spin = r * 2.1 + (arm / arms) * Math.PI * 2;
    const scatter = (0.12 + r * 0.16) * (rand() - 0.5);
    const x = Math.cos(spin) * r + scatter;
    const z = Math.sin(spin) * r + (rand() - 0.5) * (0.12 + r * 0.16);
    const y = (rand() - 0.5) * (0.45 * Math.exp(-r * 0.8) + 0.08);

    const t = r / 2.7;
    const cr = 1.0 - 0.65 * t;
    const cg = 0.82 - 0.35 * t + 0.25 * Math.sin(t * Math.PI);
    const cb = 0.55 + 0.45 * t;
    setPoint(pos, col, i, x, y, z, cr, cg, cb);
  }
  return { positions: pos, colors: col };
}

// 10. Volumetric 3D Heart
function generateHeart(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const t = rand() * Math.PI * 2;
    const fill = Math.pow(rand(), 0.35);
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    const scale = 0.115 * fill;
    const x = hx * scale;
    const y = (hy + 2) * scale;
    const z = (rand() - 0.5) * 0.85 * Math.sqrt(Math.max(0.05, 1 - fill * 0.65));

    const glow = 0.7 + 0.3 * fill;
    setPoint(pos, col, i, x, y, z, 1.0 * glow, 0.18 + 0.28 * (1 - fill), 0.42 + 0.2 * (1 - fill));
  }
  return { positions: pos, colors: col };
}

// 11. Fireworks Burst
function generateFireworks(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const shells = [
    { cx: 0, cy: 0.75, cz: 0, r: 1.45, color: [1.0, 0.84, 0.22] },
    { cx: -1.45, cy: 0.1, cz: -0.4, r: 0.95, color: [0.22, 0.88, 1.0] },
    { cx: 1.45, cy: 0.25, cz: 0.3, r: 1.0, color: [1.0, 0.28, 0.68] },
  ];

  for (let i = 0; i < count; i++) {
    if (rand() < 0.12) {
      // Ascending rocket trail
      const t = rand();
      setPoint(
        pos,
        col,
        i,
        (rand() - 0.5) * 0.1,
        -1.9 + t * 2.6,
        (rand() - 0.5) * 0.1,
        1.0,
        0.65 + 0.35 * t,
        0.25
      );
    } else {
      const shell = shells[i % shells.length];
      const ray = Math.floor(rand() * 36);
      const u = ((ray * 0.6180339887) % 1) * 2 - 1;
      const theta = ray * 2.39996;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const d = Math.pow(rand(), 0.55) * shell.r;
      const x = shell.cx + d * s * Math.cos(theta) + (rand() - 0.5) * 0.04;
      const y = shell.cy + d * u - d * d * 0.12 + (rand() - 0.5) * 0.04;
      const z = shell.cz + d * s * Math.sin(theta) + (rand() - 0.5) * 0.04;
      const fade = 0.6 + 0.4 * (d / shell.r);
      setPoint(pos, col, i, x, y, z, shell.color[0] * fade, shell.color[1] * fade, shell.color[2] * fade);
    }
  }
  return { positions: pos, colors: col };
}

// 12. Custom User Text
function generateCustomText(count, rand, customText = 'HAPPY 2027') {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const clean = (customText || 'HAPPY 2027').trim().slice(0, 24).toUpperCase();
  const words = clean.split(/\s+/);
  const lines =
    words.length >= 2 && clean.length > 9
      ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')]
      : [clean];

  const textPts = sampleTextPoints(lines, {
    width: 920,
    height: 340,
    fontSize: lines.length > 1 ? 105 : 135,
    scaleX: 5.5,
    scaleY: 2.1,
    depth: 0.35,
    offsetY: 0,
  });

  for (let i = 0; i < count; i++) {
    if (textPts.length > 0 && i < count * 0.88) {
      const pt = textPts[Math.floor(rand() * textPts.length)];
      const mix = (pt[0] + 2.75) / 5.5;
      setPoint(
        pos,
        col,
        i,
        pt[0] + (rand() - 0.5) * 0.025,
        pt[1] + (rand() - 0.5) * 0.025,
        (rand() - 0.5) * pt[2],
        0.3 + 0.7 * mix,
        0.85,
        1.0 - 0.5 * mix
      );
    } else {
      const [x, y, z] = sampleSphereSurface(rand, 0, 0, 0, 2.5, 0.5);
      setPoint(pos, col, i, x, y, z * 0.4, 0.95, 0.8, 0.35);
    }
  }
  return { positions: pos, colors: col };
}


function generateIntro2027(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const textPts = sampleTextPoints(['MERRY', 'CHRISTMAS', '2027'], {
    width: 900,
    height: 380,
    fontSize: 96,
    scaleX: 5.5,
    scaleY: 2.4,
    depth: 0.34,
    offsetY: 0.05,
  });

  for (let i = 0; i < count; i++) {
    if (textPts.length > 0 && i < count * 0.86) {
      const pt = textPts[Math.floor(rand() * textPts.length)];
      const is2027 = pt[1] < -0.35;
      const isTop = pt[1] > 0.38;
      setPoint(
        pos,
        col,
        i,
        pt[0] + (rand() - 0.5) * 0.025,
        pt[1] + (rand() - 0.5) * 0.025,
        (rand() - 0.5) * pt[2],
        is2027 ? 0.25 : isTop ? 1.0 : 0.96,
        is2027 ? 0.9 : isTop ? 0.85 : 0.24,
        is2027 ? 1.0 : isTop ? 0.28 : 0.35
      );
    } else {
      const [x, y, z] = sampleSphereSurface(rand, 0, 0, 0, 2.8, 0.55);
      setPoint(pos, col, i, x, y, z * 0.45, 1.0, 0.86, 0.35);
    }
  }
  return { positions: pos, colors: col };
}

export function generateShapeData(shapeId, count, customText = 'HAPPY 2027') {
  const rand = mulberry32(20271225);
  switch (shapeId) {
    case 'intro2027':
      return generateIntro2027(count, rand);
    case 'snowman':
      return generateSnowman(count, rand);
    case 'tree':
      return generateTree(count, rand);
    case 'reindeer':
      return generateReindeer(count, rand);
    case 'gift':
      return generateGift(count, rand);
    case 'snowflake':
      return generateSnowflake(count, rand);
    case 'sleigh':
      return generateSleigh(count, rand);
    case 'year2027':
      return generate2027(count, rand);
    case 'saturn':
      return generateSaturn(count, rand);
    case 'galaxy':
      return generateGalaxy(count, rand);
    case 'heart':
      return generateHeart(count, rand);
    case 'fireworks':
      return generateFireworks(count, rand);
    case 'customText':
      return generateCustomText(count, rand, customText);
    case 'magic':
      return generateMagic(count, rand);
    case 'trail':
    default:
      return generateTrail(count, rand);
  }
}
