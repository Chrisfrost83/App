// Copies the MediaPipe Tasks Vision wasm runtime out of node_modules into
// public/ so the app can load it locally at runtime with no CDN dependency.
// Runs automatically via the npm "postinstall" script.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const src = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const dest = join(root, 'public', 'mediapipe', 'wasm');

if (!existsSync(src)) {
  console.warn('[copy-mediapipe-wasm] source not found, skipping (did npm install run?):', src);
  process.exit(0);
}

mkdirSync(dest, { recursive: true });

const files = [
  'vision_wasm_internal.js',
  'vision_wasm_internal.wasm',
  'vision_wasm_nosimd_internal.js',
  'vision_wasm_nosimd_internal.wasm',
];

for (const file of files) {
  cpSync(join(src, file), join(dest, file));
}

console.log(`[copy-mediapipe-wasm] copied ${files.length} files to ${dest}`);
