// Copies the MediaPipe WASM runtime from node_modules and downloads the hand
// landmarker model into public/mediapipe so the site serves them itself.
// Never fails the build: the app falls back to public CDNs if files are missing.
import { cpSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'mediapipe');
const wasmSrc = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

try {
  mkdirSync(outDir, { recursive: true });
  if (existsSync(wasmSrc)) {
    cpSync(wasmSrc, join(outDir, 'wasm'), { recursive: true });
    console.log('[mediapipe] copied wasm runtime');
  } else {
    console.warn('[mediapipe] wasm folder not found; skipping');
  }

  const modelPath = join(outDir, 'hand_landmarker.task');
  if (existsSync(modelPath) && statSync(modelPath).size > 1_000_000) {
    console.log('[mediapipe] model already present');
  } else {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1_000_000) throw new Error('model download looks incomplete');
    writeFileSync(modelPath, buf);
    console.log(`[mediapipe] downloaded model (${(buf.length / 1e6).toFixed(1)} MB)`);
  }
} catch (err) {
  console.warn(`[mediapipe] could not prepare local files (${err.message}); CDN fallback will be used`);
}
