import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function copyDir(relativePath, label) {
  const src = path.join(root, 'src', relativePath);
  const dist = path.join(root, 'dist', relativePath);
  if (!existsSync(src)) return;
  mkdirSync(dist, { recursive: true });
  cpSync(src, dist, { recursive: true });
  console.log(`${label} copiados para dist/${relativePath}`);
}

copyDir('assets', 'Assets');
copyDir('docs', 'Docs OpenAPI');
