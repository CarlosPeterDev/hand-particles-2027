import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Serves (dev) and emits (build) the MediaPipe Hands engine + model files from
// node_modules, so hand tracking works without any third-party CDN.
function mediapipeHandsAssets() {
  const dir = resolve('node_modules/@mediapipe/hands');
  const list = () =>
    existsSync(dir)
      ? readdirSync(dir).filter((f) => !/\.(d\.ts|md|json)$/i.test(f))
      : [];
  const typeOf = (f) =>
    f.endsWith('.wasm')
      ? 'application/wasm'
      : f.endsWith('.js')
      ? 'text/javascript'
      : 'application/octet-stream';

  return {
    name: 'mediapipe-hands-assets',
    configureServer(server) {
      server.middlewares.use('/mediapipe/hands/', (req, res, next) => {
        const name = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
        if (!list().includes(name)) return next();
        res.setHeader('Content-Type', typeOf(name));
        res.end(readFileSync(join(dir, name)));
      });
    },
    generateBundle() {
      for (const f of list()) {
        this.emitFile({
          type: 'asset',
          fileName: `mediapipe/hands/${f}`,
          source: readFileSync(join(dir, f)),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), mediapipeHandsAssets()],
  build: {
    target: 'esnext',
    sourcemap: false,
  },
});
