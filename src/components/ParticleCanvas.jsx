import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { generateShapeData } from '../utils/shapes';

export const QUALITY_COUNTS = {
  veryLow: 2500,
  low: 6000,
  normal: 12000,
  high: 24000,
};

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPointScale;
  uniform float uAudio;
  uniform float uBurst;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = mix(aColor, vec3(1.0, 0.92, 0.55), clamp(uBurst * 0.55, 0.0, 0.6));
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.85 + 0.22 * sin(uTime * 3.1 + aSeed * 25.0);
    float audioBoost = 1.0 + uAudio * 0.65;
    float size = (15.5 + aSeed * 11.0) * uPointScale * twinkle * audioBoost;
    gl_PointSize = clamp(size / max(1.2, -mvPosition.z), 1.5, 42.0);
    vAlpha = 0.78 + 0.22 * sin(uTime * 2.2 + aSeed * 18.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 30.0);
    float halo = exp(-d * d * 9.0) * 0.4;
    float intensity = core + halo;
    vec3 finalColor = vColor * (0.72 + core * 0.45);
    gl_FragColor = vec4(finalColor, intensity * vAlpha);
  }
`;

const ParticleCanvas = forwardRef(function ParticleCanvas(
  { shapeId, customText, quality, handStateRef, audioEngine, burstSignal },
  ref
) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);

  const simRef = useRef({
    count: QUALITY_COUNTS[quality] || QUALITY_COUNTS.normal,
    targetPositions: null,
    targetColors: null,
    velocities: null,
    swirlBoost: 0,
    burstEnergy: 0,
    smoothX: 0,
    smoothY: 0,
    trailCursor: 0,
    morphAge: 0,
    morphSpread: 0.6,
    isMagic: false,
    assemble: false,
    targetDelays: null,
    targetOffsets: null,
    hist: [],
    wand: 0,
    wx: 0,
    wy: 0,
    prevWx: 0,
    prevWy: 0,
    spell: 0,
    spellHold: 0,
    cooldown: 0,
    flash: 0,
    path: [],
    seeds: null,
  });

  useImperativeHandle(ref, () => ({
    capturePng: (activeShapeName = 'scene') => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) return;
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `hand-particles-2027-${activeShapeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
    },
  }));

  const applyBurstShockwave = () => {
    simRef.current.burstEnergy = 1.0;
    simRef.current.swirlBoost = 1.25;
    const vel = simRef.current.velocities;
    const geo = sceneRef.current?.getObjectByName('mainParticles')?.geometry;
    if (vel && geo) {
      const pos = geo.attributes.position.array;
      const count = simRef.current.count;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const x = pos[i3];
        const y = pos[i3 + 1];
        const z = pos[i3 + 2];
        const len = Math.max(0.15, Math.hypot(x, y, z));
        const kick = 4.6 + (i % 7) * 0.4;
        vel[i3] += (x / len) * kick;
        vel[i3 + 1] += (y / len) * kick;
        vel[i3 + 2] += (z / len) * kick;
      }
    }
  };

  useEffect(() => {
    if (burstSignal > 0) {
      applyBurstShockwave();
    }
  }, [burstSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const count = QUALITY_COUNTS[quality] || QUALITY_COUNTS.normal;
    simRef.current.count = count;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#05070d');
    sceneRef.current = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);

    const camera = new THREE.PerspectiveCamera(aspect < 1.3 ? 58 : 46, aspect, 0.1, 100);
    camera.position.set(0, 0, aspect < 1.3 ? 8.2 : 7.0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const initial = generateShapeData(shapeId, count, customText);
    const currentPositions = new Float32Array(initial.positions);
    const currentColors = new Float32Array(initial.colors);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) seeds[i] = Math.random();
    simRef.current.seeds = seeds;

    // Per-particle parameters for the wizard-wand ribbon (stable randoms from the seed).
    const frac = (v) => v - Math.floor(v);
    const orb = {
      bound: new Uint8Array(count),
      U: new Float32Array(count),
      J1: new Float32Array(count),
      J2: new Float32Array(count),
      J3: new Float32Array(count),
    };
    for (let i = 0; i < count; i++) {
      const sd = seeds[i];
      orb.bound[i] = frac(sd * 977.13) < 0.42 ? 1 : 0;
      // 0 = at the fingertip, 1 = oldest end of the line; denser near the tip.
      orb.U[i] = Math.pow(frac(sd * 571.7), 1.7);
      orb.J1[i] = frac(sd * 211.1) - 0.5;
      orb.J2[i] = frac(sd * 131.9) - 0.5;
      orb.J3[i] = frac(sd * 43.7) - 0.5;
    }
    simRef.current.orb = orb;

    // Intro: every dot starts scattered across the screen, then gathers into the text.
    if (shapeId === 'intro2027') {
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        currentPositions[i3] = (Math.random() - 0.5) * 13;
        currentPositions[i3 + 1] = (Math.random() - 0.5) * 7.2;
        currentPositions[i3 + 2] = (Math.random() - 0.5) * 4 - 0.4;
        currentColors[i3] = 0.5;
        currentColors[i3 + 1] = 0.55;
        currentColors[i3 + 2] = 0.75;
      }
      simRef.current.morphSpread = 3.0;
    }
    simRef.current.isMagic = shapeId === 'magic';
    simRef.current.morphAge = 0;

    simRef.current.targetPositions = new Float32Array(initial.positions);
    simRef.current.targetColors = new Float32Array(initial.colors);
    simRef.current.targetDelays = new Float32Array(count);
    simRef.current.targetOffsets = new Float32Array(count * 3);
    simRef.current.assemble = false;
    for (let i = 0; i < count; i++) {
      simRef.current.targetDelays[i] = seeds[i] * simRef.current.morphSpread;
    }
    simRef.current.velocities = new Float32Array(count * 3);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(currentColors, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPointScale: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uAudio: { value: 0 },
        uBurst: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geometry, material);
    points.name = 'mainParticles';
    scene.add(points);

    const bgCount = 550;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCol = new Float32Array(bgCount * 3);
    const bgSeeds = new Float32Array(bgCount);
    for (let i = 0; i < bgCount; i++) {
      const i3 = i * 3;
      bgPos[i3] = (Math.random() - 0.5) * 22;
      bgPos[i3 + 1] = (Math.random() - 0.5) * 14;
      bgPos[i3 + 2] = -3 - Math.random() * 14;
      const tint = 0.55 + Math.random() * 0.45;
      bgCol[i3] = tint * 0.72;
      bgCol[i3 + 1] = tint * 0.86;
      bgCol[i3 + 2] = tint;
      bgSeeds[i] = Math.random();
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute('aColor', new THREE.BufferAttribute(bgCol, 3));
    bgGeo.setAttribute('aSeed', new THREE.BufferAttribute(bgSeeds, 1));

    const bgMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPointScale: { value: 0.75 },
        uAudio: { value: 0 },
        uBurst: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bgPoints = new THREE.Points(bgGeo, bgMat);
    scene.add(bgPoints);

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / Math.max(1, h);
      camera.aspect = asp;
      camera.fov = asp < 1.3 ? 58 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    let lastTime = performance.now();

    const smooth01 = (v) => {
      const c = Math.min(1, Math.max(0, v));
      return c * c * (3 - 2 * c);
    };

    const castSpell = (sim) => {
      const posA = geometry.attributes.position.array;
      const vel = sim.velocities;
      for (let i = 0; i < sim.count; i++) {
        const i3 = i * 3;
        const dx = posA[i3] - sim.wx;
        const dy = posA[i3 + 1] - sim.wy;
        const dz = posA[i3 + 2];
        const len = Math.max(0.12, Math.hypot(dx, dy, dz));
        const kick = 2.6 + sim.seeds[i] * 4.2;
        vel[i3] += (dx / len) * kick;
        vel[i3 + 1] += (dy / len) * kick;
        vel[i3 + 2] += (dz / len) * kick;
      }
      sim.flash = 1;
      sim.cooldown = 1.4;
      sim.spellHold = 0;
      sim.spell = 0;
      sim.path.length = 0;
    };

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const sim = simRef.current;
      const hand = handStateRef.current;
      const audio = audioEngine ? audioEngine.getEnergy() : { bass: 0, overall: 0 };
      const seedsArr = sim.seeds;
      const orbit = sim.orb;

      sim.swirlBoost = Math.max(0, sim.swirlBoost - dt * 1.15);
      sim.burstEnergy = Math.max(0, sim.burstEnergy - dt * 1.4);
      sim.flash = Math.max(0, sim.flash - dt * 1.6);
      sim.cooldown = Math.max(0, sim.cooldown - dt);
      sim.morphAge += dt;

      if (hand && hand.burstTriggered) {
        applyBurstShockwave();
      }

      const hasHand = hand && hand.handCount > 0;
      const handVel = hasHand ? hand.velocity : 0;

      // Figures stay upright and the same size; they only drift gently toward the hand.
      const lerpFactor = 1 - Math.exp(-dt * 6);
      sim.smoothX += ((hasHand ? hand.offsetX : 0) - sim.smoothX) * lerpFactor;
      sim.smoothY += ((hasHand ? hand.offsetY : 0) - sim.smoothY) * lerpFactor;

      // ---- Wizard wand: the pointing fingertip in world space ----
      const halfH = camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      const halfW = halfH * camera.aspect;
      const wandOn = sim.isMagic && hasHand && hand.gestureKey === 'wand';
      sim.wand += ((wandOn ? 1 : 0) - sim.wand) * (1 - Math.exp(-dt * (wandOn ? 6 : 2.5)));
      let tipSpeed = 0;
      if (wandOn) {
        const nx = Math.min(1, Math.max(0, 0.5 + (hand.tipNX - 0.5) * 1.5));
        const ny = Math.min(1, Math.max(0, 0.5 + (hand.tipNY - 0.5) * 1.5));
        const targetWx = (nx - 0.5) * 2 * halfW;
        const targetWy = (0.5 - ny) * 2 * halfH;
        if (sim.wand < 0.08 && sim.path.length === 0) {
          sim.wx = targetWx;
          sim.wy = targetWy;
        }
        const k = 1 - Math.exp(-dt * 16);
        const px0 = sim.wx;
        const py0 = sim.wy;
        sim.wx += (targetWx - sim.wx) * k;
        sim.wy += (targetWy - sim.wy) * k;
        tipSpeed = Math.hypot(sim.wx - px0, sim.wy - py0) / Math.max(dt, 0.001);

        // Remember the fingertip path: the glowing line is drawn along it.
        sim.hist.push(sim.wx, sim.wy);
        if (sim.hist.length > 180) sim.hist.splice(0, 2);

        // Detect "around and around": accumulated angle of the fingertip path.
        sim.path.push(sim.wx, sim.wy);
        if (sim.path.length > 120) sim.path.splice(0, 2);
        let spinTarget = 0;
        const n = sim.path.length / 2;
        if (n >= 24) {
          let cx = 0;
          let cy = 0;
          for (let j = 0; j < n; j++) {
            cx += sim.path[j * 2];
            cy += sim.path[j * 2 + 1];
          }
          cx /= n;
          cy /= n;
          let total = 0;
          let meanR = 0;
          let prevA = Math.atan2(sim.path[1] - cy, sim.path[0] - cx);
          for (let j = 0; j < n; j++) {
            const ax = sim.path[j * 2] - cx;
            const ay = sim.path[j * 2 + 1] - cy;
            meanR += Math.hypot(ax, ay);
            const a = Math.atan2(ay, ax);
            let d = a - prevA;
            if (d > Math.PI) d -= Math.PI * 2;
            if (d < -Math.PI) d += Math.PI * 2;
            total += d;
            prevA = a;
          }
          meanR /= n;
          if (meanR > 0.2 && meanR < 2.6) {
            spinTarget = Math.min(1, Math.abs(total) / (Math.PI * 2 * 0.85));
          }
        }
        sim.spell += (spinTarget - sim.spell) * (1 - Math.exp(-dt * 4));
        sim.spellHold = sim.spell > 0.8 ? sim.spellHold + dt : 0;
        if (sim.spellHold > 0.3 && sim.cooldown === 0) castSpell(sim);
      } else {
        sim.path.length = 0;
        if (sim.hist.length > 0) sim.hist.splice(0, 6); // the line retracts when the wand leaves
        sim.spell += (0 - sim.spell) * (1 - Math.exp(-dt * 3));
        sim.spellHold = 0;
      }

      const posAttr = geometry.attributes.position;
      const colAttr = geometry.attributes.aColor;
      const posArr = posAttr.array;
      const colArr = colAttr.array;
      const tPos = sim.targetPositions;
      const tCol = sim.targetColors;
      const vel = sim.velocities;

      // Sparkle trail: dust is thrown off the wand tip while it moves.
      if (wandOn && tipSpeed > 0.5) {
        const emitCount = Math.min(140, 6 + Math.floor(tipSpeed * dt * 90));
        for (let e = 0; e < emitCount; e++) {
          const idx = (sim.trailCursor + e) % count;
          const i3 = idx * 3;
          posArr[i3] = sim.wx + (Math.random() - 0.5) * 0.12;
          posArr[i3 + 1] = sim.wy + (Math.random() - 0.5) * 0.12;
          posArr[i3 + 2] = (Math.random() - 0.5) * 0.3;
          vel[i3] = (Math.random() - 0.5) * 1.4;
          vel[i3 + 1] = (Math.random() - 0.5) * 1.4 - 0.4;
          vel[i3 + 2] = (Math.random() - 0.5) * 1.0;
          colArr[i3] = 1.0;
          colArr[i3 + 1] = 0.9;
          colArr[i3 + 2] = 0.5;
        }
        sim.trailCursor = (sim.trailCursor + emitCount) % count;
      }

      const swirlForce = 2.4 * sim.swirlBoost + handVel * 0.35 + audio.bass * 0.5;
      const springK = 5.4;
      const damping = Math.exp(-dt * 5.2);
      const colorLerp = 1 - Math.exp(-dt * 4.5);
      const isMagic = sim.isMagic;
      const age = sim.morphAge;
      const assemble = sim.assemble;
      const tDelay = sim.targetDelays;
      const tOff = sim.targetOffsets;
      const wandW = sim.wand;
      const hist = sim.hist;
      const histN = hist.length / 2;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const px = posArr[i3];
        const py = posArr[i3 + 1];
        const pz = posArr[i3 + 2];
        const sd = seedsArr[i];

        // Each dot (or each built part) starts moving to its place at its own moment.
        const g = smooth01((age - tDelay[i]) / (assemble ? 0.9 : 0.7));
        const dw = isMagic ? 1 : assemble ? 0.15 * (1 - g) : 1 - g;

        let tx = tPos[i3];
        let ty = tPos[i3 + 1];
        let tz = tPos[i3 + 2];
        if (assemble && g < 1) {
          tx += tOff[i3] * (1 - g);
          ty += tOff[i3 + 1] * (1 - g);
          tz += tOff[i3 + 2] * (1 - g);
        }
        if (dw > 0.001) {
          tx += Math.sin(t * 0.35 + sd * 40) * 0.24 * dw;
          ty += Math.cos(t * 0.3 + sd * 55) * 0.2 * dw;
          tz += Math.sin(t * 0.25 + sd * 23) * 0.22 * dw;
        }

        let cr = tCol[i3];
        let cg = tCol[i3 + 1];
        let cb = tCol[i3 + 2];
        let k = assemble ? springK * (0.55 + 0.45 * g) : springK * (0.05 + 0.95 * g);
        let swirlScale = 1;

        // Wand: a glowing line of dots follows the fingertip along its path.
        if (wandW > 0.01 && orbit.bound[i] === 1 && histN >= 2) {
          const u = orbit.U[i];
          const fi = (histN - 1) * (1 - u);
          const i0 = Math.floor(fi);
          const fr = fi - i0;
          const i1 = Math.min(histN - 1, i0 + 1);
          const hx = hist[i0 * 2] + (hist[i1 * 2] - hist[i0 * 2]) * fr;
          const hy = hist[i0 * 2 + 1] + (hist[i1 * 2 + 1] - hist[i0 * 2 + 1]) * fr;
          const width = 0.03 + 0.11 * (1 - u);
          const shimmer = Math.sin(t * 3 + sd * 30) * 0.015;
          tx += (hx + orbit.J1[i] * 2 * width + shimmer - tx) * wandW;
          ty += (hy + orbit.J2[i] * 2 * width - shimmer - ty) * wandW;
          tz += (orbit.J3[i] * 0.2 - tz) * wandW;
          // white-gold at the tip fading to cool blue at the tail
          const m = Math.pow(u, 0.8);
          const fade = 0.95 - 0.35 * u;
          cr += ((1.0 - 0.65 * m) * fade - cr) * wandW * 0.9;
          cg += ((0.96 - 0.21 * m) * fade - cg) * wandW * 0.9;
          cb += ((0.8 + 0.2 * m) * fade - cb) * wandW * 0.9;
          k *= 1 + 2.6 * wandW;
          swirlScale = 1 - 0.9 * wandW;
        }

        const dx = tx - px;
        const dy = ty - py;
        const dz = tz - pz;
        const dist = Math.hypot(dx, dy, dz);

        const swirl = (swirlForce + Math.min(2.2, dist * 0.85)) * swirlScale;
        const sx = -dz * swirl * 0.65;
        const sy = Math.sin(t * 1.8 + i * 0.01) * 0.08;
        const sz = dx * swirl * 0.65;

        vel[i3] = (vel[i3] + (dx * k + sx) * dt) * damping;
        vel[i3 + 1] = (vel[i3 + 1] + (dy * k + sy) * dt) * damping;
        vel[i3 + 2] = (vel[i3 + 2] + (dz * k + sz) * dt) * damping;

        posArr[i3] = px + vel[i3] * dt * 3.1;
        posArr[i3 + 1] = py + vel[i3 + 1] * dt * 3.1;
        posArr[i3 + 2] = pz + vel[i3 + 2] * dt * 3.1;

        colArr[i3] += (cr - colArr[i3]) * colorLerp;
        colArr[i3 + 1] += (cg - colArr[i3 + 1]) * colorLerp;
        colArr[i3 + 2] += (cb - colArr[i3 + 2]) * colorLerp;
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      // No rotation, no zoom: fixed orientation and scale.
      if (isMagic) {
        points.position.set(0, 0, 0);
      } else {
        points.position.set(sim.smoothX * 0.35, sim.smoothY * 0.35 + Math.sin(t * 0.9) * 0.04, 0);
      }
      points.scale.setScalar(1);
      points.rotation.set(0, 0, 0);

      material.uniforms.uTime.value = t;
      material.uniforms.uAudio.value = audio.overall;
      material.uniforms.uBurst.value = Math.max(sim.burstEnergy, sim.flash * 0.8);

      bgMat.uniforms.uTime.value = t * 0.5;
      bgMat.uniforms.uAudio.value = audio.overall * 0.3;
      bgPoints.rotation.y = t * 0.025;

      renderer.render(scene, camera);
    };


    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      geometry.dispose();
      material.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      renderer.dispose();
    };
  }, [quality]);

  useEffect(() => {
    const sim = simRef.current;
    if (!sim.targetPositions || !sim.targetColors) return;
    const next = generateShapeData(shapeId, sim.count, customText);
    sim.targetPositions.set(next.positions);
    sim.targetColors.set(next.colors);
    sim.swirlBoost = 1.0;
    sim.isMagic = shapeId === 'magic';
    sim.morphAge = 0;
    sim.morphSpread = shapeId === 'intro2027' ? 3.0 : shapeId === 'magic' ? 1.2 : 0.5;
    if (next.delays && next.offsets) {
      // Built figure: every part hovers off to the side, then slides into place one by one.
      sim.assemble = true;
      sim.targetDelays.set(next.delays);
      sim.targetOffsets.set(next.offsets);
    } else {
      sim.assemble = false;
      sim.targetOffsets.fill(0);
      for (let i = 0; i < sim.count; i++) {
        sim.targetDelays[i] = sim.seeds[i] * sim.morphSpread;
      }
    }
  }, [shapeId, customText, quality]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full z-0"
      aria-label="3D Particle Morphing Canvas"
    />
  );
});

export default ParticleCanvas;
