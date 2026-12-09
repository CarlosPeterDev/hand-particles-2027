// Procedural 3D Particle Formation Generators for Hand Particles 2027
// Every generator fills Float32Array buffers of length (count * 3) for positions and RGB colors (0..1).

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
    gesture: '1 Finger (Index)',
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

// 1. Snowman (1 Finger)
function generateSnowman(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.38) {
      // Bottom sphere
      const [x, y, z] = sampleSphereSurface(rand, 0, -1.15, 0, 1.05, 0.14);
      const shade = 0.85 + 0.15 * ((y + 2.2) / 2.1);
      setPoint(pos, col, i, x, y, z, 0.88 * shade, 0.94 * shade, 1.0);
    } else if (p < 0.66) {
      // Middle torso
      const [x, y, z] = sampleSphereSurface(rand, 0, 0.22, 0, 0.76, 0.14);
      setPoint(pos, col, i, x, y, z, 0.92, 0.96, 1.0);
    } else if (p < 0.84) {
      // Head
      const [x, y, z] = sampleSphereSurface(rand, 0, 1.24, 0, 0.52, 0.12);
      setPoint(pos, col, i, x, y, z, 0.95, 0.98, 1.0);
    } else if (p < 0.885) {
      // Carrot nose cone pointing +Z
      const t = rand();
      const nr = (1 - t) * 0.11;
      const a = rand() * Math.PI * 2;
      const x = Math.cos(a) * nr;
      const y = 1.23 + Math.sin(a) * nr;
      const z = 0.48 + t * 0.56;
      setPoint(pos, col, i, x, y, z, 1.0, 0.44 + 0.15 * (1 - t), 0.06);
    } else if (p < 0.935) {
      // Crimson + gold scarf around neck (y ~ 0.76)
      const a = rand() * Math.PI * 2;
      const r = 0.53 + rand() * 0.12;
      const isTail = rand() < 0.25;
      if (isTail) {
        const ty = 0.72 - rand() * 0.65;
        const x = 0.36 + (rand() - 0.5) * 0.18;
        const z = 0.42 + (rand() - 0.5) * 0.1;
        setPoint(pos, col, i, x, ty, z, 0.95, 0.15, 0.22);
      } else {
        const y = 0.76 + (rand() - 0.5) * 0.16;
        const stripe = Math.sin(a * 6) > 0.4;
        setPoint(
          pos,
          col,
          i,
          Math.cos(a) * r,
          y,
          Math.sin(a) * r,
          stripe ? 1.0 : 0.92,
          stripe ? 0.82 : 0.14,
          stripe ? 0.22 : 0.22
        );
      }
    } else if (p < 0.975) {
      // Top hat (brim + crown + gold band)
      const part = rand();
      if (part < 0.45) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 0.72;
        setPoint(pos, col, i, Math.cos(a) * r, 1.66 + (rand() - 0.5) * 0.05, Math.sin(a) * r, 0.16, 0.18, 0.25);
      } else {
        const h = rand();
        const a = rand() * Math.PI * 2;
        const r = 0.42 + (rand() - 0.5) * 0.03;
        const y = 1.68 + h * 0.55;
        const isBand = h < 0.22;
        setPoint(
          pos,
          col,
          i,
          Math.cos(a) * r,
          y,
          Math.sin(a) * r,
          isBand ? 0.98 : 0.18,
          isBand ? 0.76 : 0.2,
          isBand ? 0.18 : 0.28
        );
      }
    } else {
      // Eyes & 3 coal buttons
      const k = Math.floor(rand() * 5);
      if (k === 0) {
        const [x, y, z] = sampleSphereSurface(rand, -0.18, 1.37, 0.46, 0.055, 0.3);
        setPoint(pos, col, i, x, y, z, 0.12, 0.14, 0.22);
      } else if (k === 1) {
        const [x, y, z] = sampleSphereSurface(rand, 0.18, 1.37, 0.46, 0.055, 0.3);
        setPoint(pos, col, i, x, y, z, 0.12, 0.14, 0.22);
      } else {
        const by = [0.46, 0.22, -0.02][k - 2];
        const bz = Math.sqrt(Math.max(0.05, 0.76 * 0.76 - (by - 0.22) * (by - 0.22)));
        const [x, y, z] = sampleSphereSurface(rand, 0, by, bz, 0.065, 0.3);
        setPoint(pos, col, i, x, y, z, 0.15, 0.17, 0.24);
      }
    }
  }
  return { positions: pos, colors: col };
}

// 2. Decorated Christmas Tree (2 Fingers)
function generateTree(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  const ornamentPalette = [
    [1.0, 0.18, 0.28],
    [1.0, 0.84, 0.18],
    [0.18, 0.85, 1.0],
    [0.95, 0.32, 0.9],
  ];

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.68) {
      // Layered conical pine boughs
      const tier = Math.floor(rand() * 4);
      const tierBase = -1.35 + tier * 0.72;
      const tierHeight = 1.15 - tier * 0.12;
      const localH = rand();
      const y = tierBase + localH * tierHeight;
      const maxR = (1.55 - tier * 0.26) * (1 - localH * 0.85);
      const r = maxR * (0.45 + 0.55 * Math.pow(rand(), 0.45));
      const a = rand() * Math.PI * 2;
      const branchWave = 1 + 0.1 * Math.sin(a * 7 + tier);
      const x = Math.cos(a) * r * branchWave;
      const z = Math.sin(a) * r * branchWave;
      const g = 0.42 + 0.45 * (1 - localH * 0.4) + rand() * 0.12;
      setPoint(pos, col, i, x, y, z, 0.06 + rand() * 0.08, g, 0.18 + rand() * 0.12);
    } else if (p < 0.81) {
      // Golden spiral garland
      const t = rand();
      const y = -1.3 + t * 3.05;
      const angle = t * Math.PI * 10;
      const radius = (1 - t) * 1.48 + 0.1;
      const jitter = (rand() - 0.5) * 0.08;
      const x = Math.cos(angle) * radius + jitter;
      const z = Math.sin(angle) * radius + jitter;
      setPoint(pos, col, i, x, y + jitter * 0.5, z, 1.0, 0.82, 0.24);
    } else if (p < 0.90) {
      // Glowing ornaments
      const t = rand() * 0.92;
      const y = -1.25 + t * 2.9;
      const radius = (1 - t) * 1.42 + 0.12;
      const angle = rand() * Math.PI * 2;
      const ox = Math.cos(angle) * radius;
      const oz = Math.sin(angle) * radius;
      const [sx, sy, sz] = sampleSphereSurface(rand, ox, y, oz, 0.075, 0.4);
      const c = ornamentPalette[Math.floor(rand() * ornamentPalette.length)];
      setPoint(pos, col, i, sx, sy, sz, c[0], c[1], c[2]);
    } else if (p < 0.95) {
      // Wooden trunk
      const h = rand();
      const a = rand() * Math.PI * 2;
      const r = 0.24 * Math.sqrt(rand());
      const y = -1.95 + h * 0.65;
      setPoint(pos, col, i, Math.cos(a) * r, y, Math.sin(a) * r, 0.48, 0.26, 0.12);
    } else {
      // 3D Golden Star at apex (y = 2.02)
      const arm = Math.floor(rand() * 5);
      const baseAngle = (arm / 5) * Math.PI * 2 + Math.PI / 2;
      const along = rand();
      const rad = along * 0.38;
      const spread = (1 - along) * 0.09;
      const x = Math.cos(baseAngle) * rad + (rand() - 0.5) * spread;
      const y = 2.02 + Math.sin(baseAngle) * rad + (rand() - 0.5) * spread;
      const z = (rand() - 0.5) * 0.12;
      setPoint(pos, col, i, x, y, z, 1.0, 0.92, 0.32);
    }
  }
  return { positions: pos, colors: col };
}

// 3. Reindeer Bust with Antlers & Glowing Red Nose (3 Fingers)
function generateReindeer(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.34) {
      // Head cranium (ellipsoid)
      const [x, y, z] = sampleSphereSurface(rand, 0, 0.3, 0, 0.65, 0.18);
      setPoint(pos, col, i, x * 0.86, y, z * 1.1, 0.68, 0.42, 0.22);
    } else if (p < 0.52) {
      // Neck / bust
      const h = rand();
      const a = rand() * Math.PI * 2;
      const r = 0.45 + (1 - h) * 0.32;
      const y = -1.25 + h * 1.3;
      const z = -0.25 + h * 0.2;
      setPoint(pos, col, i, Math.cos(a) * r * 0.85, y, z + Math.sin(a) * r * 0.8, 0.62, 0.36, 0.18);
    } else if (p < 0.65) {
      // Muzzle extending forward (+Z)
      const t = rand();
      const a = rand() * Math.PI * 2;
      const r = 0.36 * (1 - t * 0.35);
      const x = Math.cos(a) * r * 0.9;
      const y = 0.08 + Math.sin(a) * r * 0.72 - t * 0.1;
      const z = 0.45 + t * 0.75;
      setPoint(pos, col, i, x, y, z, 0.78, 0.56, 0.36);
    } else if (p < 0.74) {
      // Glowing Rudolph red nose!
      const [x, y, z] = sampleSphereSurface(rand, 0, 0.06, 1.24, 0.2, 0.45);
      setPoint(pos, col, i, x, y, z, 1.0, 0.08, 0.16);
    } else if (p < 0.94) {
      // Branching Antlers (left & right)
      const side = rand() < 0.5 ? -1 : 1;
      const branch = rand();
      const t = rand();
      let x, y, z;
      if (branch < 0.5) {
        // Main sweeping beam
        x = side * (0.3 + t * 1.05 + Math.sin(t * 2.2) * 0.18);
        y = 0.75 + t * 1.25;
        z = -0.05 - Math.sin(t * 2.5) * 0.25;
      } else if (branch < 0.78) {
        // Upper tine
        x = side * (0.68 + t * 0.25);
        y = 1.25 + t * 0.62;
        z = 0.05 + t * 0.25;
      } else {
        // Forward brow tine
        x = side * (0.48 + t * 0.22);
        y = 0.98 + t * 0.42;
        z = 0.05 + t * 0.45;
      }
      const thick = 0.045 * (1 - t * 0.4);
      x += (rand() - 0.5) * thick;
      y += (rand() - 0.5) * thick;
      z += (rand() - 0.5) * thick;
      setPoint(pos, col, i, x, y, z, 0.88, 0.72, 0.46);
    } else if (p < 0.98) {
      // Ears
      const side = rand() < 0.5 ? -1 : 1;
      const t = rand();
      const x = side * (0.52 + t * 0.45);
      const y = 0.58 + Math.sin(t * Math.PI) * 0.14;
      const z = -0.1 + (rand() - 0.5) * 0.12;
      setPoint(pos, col, i, x, y, z, 0.7, 0.44, 0.24);
    } else {
      // Bright eyes
      const side = rand() < 0.5 ? -1 : 1;
      const [x, y, z] = sampleSphereSurface(rand, side * 0.34, 0.44, 0.54, 0.06, 0.3);
      setPoint(pos, col, i, x, y, z, 0.12, 0.12, 0.18);
    }
  }
  return { positions: pos, colors: col };
}

// 4. Wrapped Gift Box with Ribbon & 3D Bow (4 Fingers)
function generateGift(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const half = 1.05;

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.82) {
      // Cube faces
      const face = Math.floor(rand() * 6);
      const u = (rand() * 2 - 1) * half;
      const v = (rand() * 2 - 1) * half;
      const jitter = (rand() - 0.5) * 0.04;
      let x, y, z;
      if (face === 0) { x = half + jitter; y = u; z = v; }
      else if (face === 1) { x = -half + jitter; y = u; z = v; }
      else if (face === 2) { x = u; y = half + jitter; z = v; }
      else if (face === 3) { x = u; y = -half + jitter; z = v; }
      else if (face === 4) { x = u; y = v; z = half + jitter; }
      else { x = u; y = v; z = -half + jitter; }

      // Check if on golden satin ribbon band
      const ribbonW = 0.22;
      const isRibbon =
        (face === 0 || face === 1) ? Math.abs(v) < ribbonW :
        (face === 2 || face === 3) ? (Math.abs(u) < ribbonW || Math.abs(v) < ribbonW) :
        Math.abs(u) < ribbonW;

      if (isRibbon) {
        setPoint(pos, col, i, x * 1.015, y * 1.015, z * 1.015, 1.0, 0.84, 0.24);
      } else {
        setPoint(pos, col, i, x, y, z, 0.92, 0.12, 0.24);
      }
    } else {
      // 3D Ribbon Bow on top (y = half + 0.08)
      const lobe = Math.floor(rand() * 4);
      const angleBase = (lobe * Math.PI) / 2 + Math.PI / 4;
      const t = rand() * Math.PI * 2;
      const loopR = 0.36;
      const lx = Math.cos(angleBase) * (0.28 + Math.cos(t) * loopR * 0.7);
      const lz = Math.sin(angleBase) * (0.28 + Math.cos(t) * loopR * 0.7);
      const ly = half + 0.26 + Math.sin(t) * 0.22 + (rand() - 0.5) * 0.05;
      setPoint(pos, col, i, lx, ly, lz, 1.0, 0.86, 0.28);
    }
  }
  return { positions: pos, colors: col };
}

// 5. 6-Pointed Geometric Snowflake (5 Fingers / Open Hand)
function generateSnowflake(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.82) {
      const arm = Math.floor(rand() * 6);
      const angle = (arm / 6) * Math.PI * 2;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const px = -sa;
      const py = ca;

      const sub = rand();
      let lx = 0, ly = 0;
      if (sub < 0.45) {
        // Main spine
        lx = rand() * 2.15;
        ly = (rand() - 0.5) * 0.07;
      } else if (sub < 0.78) {
        // Dendritic V-branches at 3 radii
        const tier = [0.65, 1.15, 1.62][Math.floor(rand() * 3)];
        const side = rand() < 0.5 ? -1 : 1;
        const bLen = (0.72 - tier * 0.2) * rand();
        const ba = side * (Math.PI / 3);
        lx = tier + Math.cos(ba) * bLen;
        ly = Math.sin(ba) * bLen + (rand() - 0.5) * 0.035;
      } else {
        // Inner hexagon ring
        const r = 0.42;
        const t = rand();
        const a1 = angle;
        const a2 = angle + Math.PI / 3;
        const x1 = Math.cos(a1) * r;
        const y1 = Math.sin(a1) * r;
        const x2 = Math.cos(a2) * r;
        const y2 = Math.sin(a2) * r;
        const x = x1 + (x2 - x1) * t + (rand() - 0.5) * 0.03;
        const y = y1 + (y2 - y1) * t + (rand() - 0.5) * 0.03;
        const z = (rand() - 0.5) * 0.14;
        setPoint(pos, col, i, x, y, z, 0.72, 0.94, 1.0);
        continue;
      }

      const x = ca * lx + px * ly;
      const y = sa * lx + py * ly;
      const z = (rand() - 0.5) * 0.14;
      const distNorm = Math.min(1, Math.hypot(x, y) / 2.2);
      setPoint(pos, col, i, x, y, z, 0.55 + 0.45 * (1 - distNorm), 0.9 + 0.1 * (1 - distNorm), 1.0);
    } else {
      // Glowing frost cloud halo
      const [x, y, z] = sampleSphereSurface(rand, 0, 0, 0, 2.35, 0.45);
      setPoint(pos, col, i, x, y, z * 0.45, 0.45, 0.78, 1.0);
    }
  }
  return { positions: pos, colors: col };
}

// 6. Santa Sleigh + Leaping Reindeer + "MERRY CHRISTMAS" (Fist)
function generateSleigh(count, rand) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const textPts = sampleTextPoints(['MERRY', 'CHRISTMAS'], {
    width: 820,
    height: 300,
    fontSize: 94,
    scaleX: 5.2,
    scaleY: 1.9,
    depth: 0.18,
    offsetY: 1.15,
  });

  for (let i = 0; i < count; i++) {
    const p = rand();
    if (p < 0.42 && textPts.length > 0) {
      const pt = textPts[Math.floor(rand() * textPts.length)];
      const isTop = pt[1] > 1.15;
      setPoint(
        pos,
        col,
        i,
        pt[0] + (rand() - 0.5) * 0.03,
        pt[1] + (rand() - 0.5) * 0.03,
        (rand() - 0.5) * pt[2],
        isTop ? 1.0 : 0.95,
        isTop ? 0.86 : 0.25,
        isTop ? 0.28 : 0.32
      );
    } else if (p < 0.66) {
      // Sleigh body & curved golden runners (left/back: x in [-2.1, -0.4], y ~ -0.75)
      const part = rand();
      if (part < 0.35) {
        // Curved golden runners
        const t = rand();
        const side = rand() < 0.5 ? -0.26 : 0.26;
        const x = -2.0 + t * 1.65;
        const y = -1.2 + Math.pow(Math.max(0, t - 0.7), 2) * 3.8;
        setPoint(pos, col, i, x, y, side + (rand() - 0.5) * 0.04, 1.0, 0.84, 0.24);
      } else {
        // Crimson sleigh hull + Santa silhouette
        const t = rand();
        const x = -1.95 + t * 1.35;
        const hullH = 0.45 + Math.pow(1 - t, 1.5) * 0.42;
        const y = -0.98 + rand() * hullH;
        const z = (rand() - 0.5) * 0.62;
        setPoint(pos, col, i, x, y, z, 0.92, 0.14, 0.22);
      }
    } else if (p < 0.84) {
      // Leaping reindeer silhouette (x in [0.4, 2.0], y ~ -0.35)
      const part = rand();
      let x = 1.1, y = -0.45, z = 0;
      if (part < 0.45) {
        // Torso
        const [sx, sy, sz] = sampleSphereSurface(rand, 1.15, -0.45, 0, 0.42, 0.3);
        x = sx * 1.25 - 0.28;
        y = sy * 0.75 - 0.1;
        z = sz * 0.7;
      } else if (part < 0.7) {
        // Neck & head + red nose
        const isNose = rand() < 0.18;
        if (isNose) {
          const [sx, sy, sz] = sampleSphereSurface(rand, 1.88, -0.02, 0, 0.09, 0.4);
          setPoint(pos, col, i, sx, sy, sz, 1.0, 0.1, 0.18);
          continue;
        }
        const t = rand();
        x = 1.45 + t * 0.36;
        y = -0.35 + t * 0.35 + (rand() - 0.5) * 0.14;
        z = (rand() - 0.5) * 0.2;
      } else {
        // Leaping legs & antlers
        const t = rand();
        if (rand() < 0.5) {
          x = 1.45 + t * 0.45;
          y = -0.55 - t * 0.35;
        } else {
          x = 0.85 - t * 0.45;
          y = -0.6 - t * 0.35;
        }
        z = (rand() < 0.5 ? -0.14 : 0.14) + (rand() - 0.5) * 0.05;
      }
      setPoint(pos, col, i, x, y, z, 0.82, 0.58, 0.34);
    } else {
      // Glowing trailing stardust behind sleigh
      const t = rand();
      const x = -2.4 + t * 4.5 - 0.5;
      const y = -1.15 + Math.sin(t * 5) * 0.25 + (rand() - 0.5) * 0.35;
      const z = (rand() - 0.5) * 0.8;
      setPoint(pos, col, i, x, y, z, 1.0, 0.85 - t * 0.2, 0.35 + t * 0.5);
    }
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
    case 'trail':
    default:
      return generateTrail(count, rand);
  }
}
