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

    float core = exp(-d * d * 24.0);
    float halo = exp(-d * d * 7.0) * 0.55;
    float intensity = core + halo;
    vec3 finalColor = vColor * (0.85 + core * 0.75);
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
    smoothZ: 0,
    smoothScale: 1,
    smoothRoll: 0,
    trailCursor: 0,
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

    simRef.current.targetPositions = new Float32Array(initial.positions);
    simRef.current.targetColors = new Float32Array(initial.colors);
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

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const sim = simRef.current;
      const hand = handStateRef.current;
      const audio = audioEngine ? audioEngine.getEnergy() : { bass: 0, overall: 0 };

      sim.swirlBoost = Math.max(0, sim.swirlBoost - dt * 1.15);
      sim.burstEnergy = Math.max(0, sim.burstEnergy - dt * 1.4);

      if (hand && hand.burstTriggered) {
        applyBurstShockwave();
      }

      const hasHand = hand && hand.handCount > 0;
      const targetX = hasHand ? hand.offsetX : 0;
      const targetY = hasHand ? hand.offsetY : 0;
      const targetZ = hasHand ? hand.depthZ : 0;
      const targetScale = hasHand ? hand.pinchFactor * (hand.twoHandScale || 1) : 1.0;
      const targetRoll = hasHand ? -hand.roll * 0.55 : 0;
      const handVel = hasHand ? hand.velocity : 0;

      const lerpFactor = 1 - Math.exp(-dt * 8.5);
      sim.smoothX += (targetX - sim.smoothX) * lerpFactor;
      sim.smoothY += (targetY - sim.smoothY) * lerpFactor;
      sim.smoothZ += (targetZ - sim.smoothZ) * lerpFactor;
      sim.smoothScale += (targetScale - sim.smoothScale) * lerpFactor;
      sim.smoothRoll += (targetRoll - sim.smoothRoll) * lerpFactor;

      const posAttr = geometry.attributes.position;
      const colAttr = geometry.attributes.aColor;
      const posArr = posAttr.array;
      const colArr = colAttr.array;
      const tPos = sim.targetPositions;
      const tCol = sim.targetColors;
      const vel = sim.velocities;

      if (hasHand && hand.fingersUp === 1 && hand.velocity > 0.06) {
        const emitCount = Math.min(90, Math.floor(count * 0.015));
        const localTipX = hand.indexTipX - sim.smoothX;
        const localTipY = hand.indexTipY - sim.smoothY;
        for (let e = 0; e < emitCount; e++) {
          const idx = (sim.trailCursor + e) % count;
          const i3 = idx * 3;
          posArr[i3] = localTipX + (Math.random() - 0.5) * 0.16;
          posArr[i3 + 1] = localTipY + (Math.random() - 0.5) * 0.16;
          posArr[i3 + 2] = (Math.random() - 0.5) * 0.22;
          vel[i3] = (Math.random() - 0.5) * 0.6;
          vel[i3 + 1] = (Math.random() - 0.5) * 0.6;
          vel[i3 + 2] = (Math.random() - 0.5) * 0.6;
          colArr[i3] = 1.0;
          colArr[i3 + 1] = 0.88;
          colArr[i3 + 2] = 0.35;
        }
        sim.trailCursor = (sim.trailCursor + emitCount) % count;
      }

      const swirlForce = 2.4 * sim.swirlBoost + handVel * 1.35 + audio.bass * 0.85;
      const springK = 5.4;
      const damping = Math.exp(-dt * 5.2);
      const colorLerp = 1 - Math.exp(-dt * 4.5);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const px = posArr[i3];
        const py = posArr[i3 + 1];
        const pz = posArr[i3 + 2];

        const tx = tPos[i3];
        const ty = tPos[i3 + 1];
        const tz = tPos[i3 + 2];

        const dx = tx - px;
        const dy = ty - py;
        const dz = tz - pz;
        const dist = Math.hypot(dx, dy, dz);

        const swirl = swirlForce + Math.min(2.2, dist * 0.85);
        const sx = -dz * swirl * 0.65;
        const sy = Math.sin(t * 1.8 + i * 0.01) * 0.12;
        const sz = dx * swirl * 0.65;

        vel[i3] = (vel[i3] + (dx * springK + sx) * dt) * damping;
        vel[i3 + 1] = (vel[i3 + 1] + (dy * springK + sy) * dt) * damping;
        vel[i3 + 2] = (vel[i3 + 2] + (dz * springK + sz) * dt) * damping;

        posArr[i3] = px + vel[i3] * dt * 3.1;
        posArr[i3 + 1] = py + vel[i3 + 1] * dt * 3.1;
        posArr[i3 + 2] = pz + vel[i3 + 2] * dt * 3.1;

        colArr[i3] += (tCol[i3] - colArr[i3]) * colorLerp;
        colArr[i3 + 1] += (tCol[i3 + 1] - colArr[i3 + 1]) * colorLerp;
        colArr[i3 + 2] += (tCol[i3 + 2] - colArr[i3 + 2]) * colorLerp;
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      const audioScale = 1 + audio.bass * 0.08;
      points.position.set(sim.smoothX, sim.smoothY, sim.smoothZ);
      points.scale.setScalar(sim.smoothScale * audioScale);
      points.rotation.y = hasHand
        ? sim.smoothX * 0.22 + Math.sin(t * 0.6) * 0.14
        : Math.sin(t * 0.45) * 0.12;
      points.rotation.x = hasHand ? -sim.smoothY * 0.14 : Math.sin(t * 0.35) * 0.06;
      points.rotation.z = sim.smoothRoll;

      material.uniforms.uTime.value = t;
      material.uniforms.uAudio.value = audio.overall;
      material.uniforms.uBurst.value = sim.burstEnergy;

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
